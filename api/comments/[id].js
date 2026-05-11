import { getRedis } from "../../lib/redis.js";
import { isAdmin, pageKey, applyCors } from "../../lib/util.js";

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (!isAdmin(req)) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }

  const id = (req.query.id || "").toString();
  const pageId = (req.query.pageId || "").toString();
  if (!id || !pageId) {
    res.status(400).json({ error: "need id and pageId" });
    return;
  }

  const redis = await getRedis();
  const key = pageKey(pageId);
  const raw = await redis.lRange(key, 0, -1);

  let hitIndex = -1;
  let hitItem = null;
  for (let i = 0; i < raw.length; i++) {
    const item = typeof raw[i] === "string" ? JSON.parse(raw[i]) : raw[i];
    if (item.id === id) {
      hitIndex = i;
      hitItem = item;
      break;
    }
  }

  if (!hitItem) {
    res.status(404).json({ error: "not found" });
    return;
  }

  if (req.method === "DELETE") {
    const hard = (req.query.hard || "").toString() === "1";
    if (hard) {
      const rawAtIndex = await redis.lIndex(key, hitIndex);
      await redis.lRem(key, 1, rawAtIndex);
      res.status(200).json({ ok: true, hardDeleted: true, comment: hitItem });
      return;
    }
    hitItem.deleted = true;
    hitItem.deletedAt = new Date().toISOString();
    await redis.lSet(key, hitIndex, JSON.stringify(hitItem));
    res.status(200).json({ ok: true, comment: hitItem });
    return;
  }

  if (req.method === "POST") {
    const action = (req.query.action || "").toString();
    if (action === "restore") {
      hitItem.deleted = false;
      delete hitItem.deletedAt;
      await redis.lSet(key, hitIndex, JSON.stringify(hitItem));
      res.status(200).json({ ok: true, comment: hitItem });
      return;
    }
    res.status(400).json({ error: "unknown action" });
    return;
  }

  res.setHeader("Allow", "DELETE, POST, OPTIONS");
  res.status(405).json({ error: "method not allowed" });
}
