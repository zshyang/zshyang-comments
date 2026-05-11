import { createHash, randomBytes } from "node:crypto";
import { PHILOSOPHERS } from "./philosophers.js";

export function getClientIp(req) {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.length > 0) {
    return xff.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

export function philosopherFor(ip) {
  const salt = process.env.IP_HASH_SALT || "";
  const h = createHash("sha256").update(ip + "|" + salt).digest();
  const idx = h.readUInt32BE(0) % PHILOSOPHERS.length;
  return PHILOSOPHERS[idx];
}

export function isAdmin(req) {
  const token = req.headers["x-admin-token"];
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || !token) return false;
  if (token.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) {
    diff |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export function newId() {
  return randomBytes(8).toString("hex");
}

export function sanitizeText(s, max = 1000) {
  if (typeof s !== "string") return "";
  const trimmed = s.trim();
  if (trimmed.length === 0) return "";
  return trimmed.slice(0, max);
}

export function pageKey(pageId) {
  return `page:${pageId}:comments`;
}

const ALLOWED_ORIGINS = new Set([
  "https://zshyang.github.io",
  "http://localhost:4000",
  "http://127.0.0.1:4000"
]);

export function applyCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Token");
  res.setHeader("Access-Control-Max-Age", "86400");
}
