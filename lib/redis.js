import { Redis } from "@upstash/redis";

let client = null;

export function getRedis() {
  if (client) return client;
  client = Redis.fromEnv();
  return client;
}
