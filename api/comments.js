import { getRedis } from "../lib/redis.js";
import {
  getClientIp,
  philosopherFor,
  isAdmin,
  newId,
  sanitizeText,
  pageKey,
  applyCors
} from "../lib/util.js";

const RATE_LIMIT_PER_HOUR = 20;

function toPublic(c) {
  if (c.deleted) return null;
  return {
    id: c.id,
    author: c.author,
    text: c.text,
    createdAt: c.createdAt
  };
}

function toAdmin(c) {
  return {
    id: c.id,
    author: c.author,
    text: c.text,
    createdAt: c.createdAt,
    deleted: !!c.deleted,
    ipHash: c.ipHash
  };
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  const redis = await getRedis();
  const pageId = (req.query.pageId || "").toString();
  if (!pageId || pageId.length > 200) {
    res.status(400).json({ error: "invalid pageId" });
    return;
  }
  const key = pageKey(pageId);
  const admin = isAdmin(req);

  if (req.method === "GET") {
    const raw = await redis.lRange(key, 0, -1);
    const items = raw.map((s) => (typeof s === "string" ? JSON.parse(s) : s));
    const out = admin
      ? items.map(toAdmin)
      : items.map(toPublic).filter(Boolean);
    res.status(200).json({ comments: out, admin });
    return;
  }

  if (req.method === "POST") {
    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    const text = sanitizeText(body?.text, 1000);
    if (!text) {
      res.status(400).json({ error: "empty text" });
      return;
    }

    const ip = getClientIp(req);
    const rateKey = `rl:${ip}:${new Date().toISOString().slice(0, 13)}`;
    const count = await redis.incr(rateKey);
    if (count === 1) await redis.expire(rateKey, 3700);
    if (count > RATE_LIMIT_PER_HOUR) {
      res.status(429).json({ error: "rate limit exceeded" });
      return;
    }

    const author = philosopherFor(ip);
    const ipHashShort = philosopherFor(ip + "|debug").slice(0, 0) || "";

    const comment = {
      id: newId(),
      pageId,
      author,
      text,
      createdAt: new Date().toISOString(),
      deleted: false,
      ipHash: ipHashShort
    };
    await redis.rPush(key, JSON.stringify(comment));
    res.status(201).json({ comment: toPublic(comment) });
    return;
  }

  res.setHeader("Allow", "GET, POST, OPTIONS");
  res.status(405).json({ error: "method not allowed" });
}
