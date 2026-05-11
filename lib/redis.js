import { createClient } from "redis";

let client = null;
let connecting = null;

export async function getRedis() {
  if (client && client.isOpen) return client;
  if (connecting) return connecting;
  connecting = (async () => {
    const c = createClient({ url: process.env.REDIS_URL });
    c.on("error", (err) => console.error("Redis error:", err));
    await c.connect();
    client = c;
    connecting = null;
    return c;
  })();
  return connecting;
}
