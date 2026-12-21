import { createHmac } from "node:crypto";

/**
 * Constant-time string comparison to prevent timing attacks.
 * Used for comparing secrets like AVATAR_INGEST_SECRET and CRON_SECRET.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const IP_HASH_KEY = (process.env.IP_HASH_KEY ?? process.env.AUTH_SECRET ?? "ip-hash-default-change-in-production").trim();

/** Keyed hash of an IP address. Never store the raw IP. */
export function hashIp(ip: string): string {
  return createHmac("sha256", IP_HASH_KEY).update(ip ?? "unknown").digest("hex");
}