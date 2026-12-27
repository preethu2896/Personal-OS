import { z } from "zod";
import type { D1Database } from "@cloudflare/workers-types";
export const connectivityPath = "/api/muse/connectivity";
export const connectivityProtocol = "life-os-connectivity/1";
export const connectivityTokenPattern = /^los_probe_[A-Za-z0-9_-]{64}$/;
const configSchema = z.strictObject({
  version: z.literal(1),
  credentialId: z.uuid(),
  tokenSha256: z.string().regex(/^[a-f0-9]{64}$/),
  enabled: z.boolean(),
  issuedAt: z.int().nonnegative(),
  expiresAt: z.int().positive(),
});
const requestSchema = z.strictObject({
  operation: z.literal("connectivity.check"),
  protocol: z.literal(connectivityProtocol),
  requestId: z.uuid(),
});
const minute = 60000,
  bodyLimit = 512,
  maximumLifetime = 86400000;
// Memory-only, bounded pre-auth abuse protection. Not a global/distributed IP limit.
export class ConnectivityAttemptLimit {
  private windows = new Map<string, { start: number; count: number }>();
  allow(ip: string, now: number) {
    let x = this.windows.get(ip);
    if (x && now - x.start < minute) {
      if (x.count >= 60) return false;
      x.count++;
      return true;
    }
    for (const [key, value] of this.windows)
      if (now - value.start >= minute) this.windows.delete(key);
    if (this.windows.size >= 256) return false;
    this.windows.set(ip, { start: now, count: 1 });
    return true;
  }
}
const attempts = new ConnectivityAttemptLimit();
export function hasConnectivityCredential(req: Request) {
  return (
    /los_probe_/i.test(req.headers.get("authorization") ?? "") ||
    /los_probe_/i.test(req.headers.get("x-api-key") ?? "")
  );
}
export function connectivityReply(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...(status === 401
        ? { "WWW-Authenticate": 'Bearer realm="life-os-connectivity"' }
        : {}),
      ...(status === 429 ? { "Retry-After": "60" } : {}),
    },
  });
}
export const connectivityForbidden = () =>
  connectivityReply({ error: "connectivity_scope_only" }, 403);
async function digest(token: string) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
function equalDigest(a: string, b: string) {
  let difference = 0;
  for (let i = 0; i < 64; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}
// Only non-personal audit metadata is accessed. No owner/session/client grants or personal records.
export async function connectivityRequest(
  req: Request,
  db: D1Database,
  configuration?: string,
  now = Date.now(),
  limiter = attempts,
) {
  try {
    if (new URL(req.url).protocol !== "https:")
      return connectivityReply({ error: "https_required" }, 426);
    if (
      !limiter.allow(
        req.headers.get("CF-Connecting-IP") ?? "local-unidentified",
        now,
      )
    )
      return connectivityReply({ error: "rate_limited" }, 429);
    const header = req.headers.get("Authorization"),
      token = header?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token || !connectivityTokenPattern.test(token))
      return connectivityReply({ error: "unauthorized" }, 401);
    let raw;
    try {
      raw = JSON.parse(configuration ?? "null");
    } catch {
      return connectivityReply({ error: "unauthorized" }, 401);
    }
    const parsed = configSchema.safeParse(raw);
    if (!parsed.success)
      return connectivityReply({ error: "unauthorized" }, 401);
    const c = parsed.data;
    if (
      !c.enabled ||
      c.issuedAt > now + 30000 ||
      c.expiresAt <= now ||
      c.expiresAt <= c.issuedAt ||
      c.expiresAt - c.issuedAt > maximumLifetime ||
      !equalDigest(await digest(token), c.tokenSha256)
    )
      return connectivityReply({ error: "unauthorized" }, 401);
    const url = new URL(req.url);
    if (url.pathname !== connectivityPath) return connectivityForbidden();
    if (url.search) return connectivityReply({ error: "invalid_request" }, 400);
    if (req.method !== "POST")
      return connectivityReply({ error: "method_not_allowed" }, 405);
    if (
      req.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase() !==
      "application/json"
    )
      return connectivityReply({ error: "json_required" }, 415);
    const length = req.headers.get("Content-Length");
    if (
      length !== null &&
      (!/^\d+$/.test(length) || Number(length) > bodyLimit)
    )
      return connectivityReply({ error: "request_too_large" }, 413);
    const reader = req.body?.getReader();
    let size = 0,
      text = "";
    const decoder = new TextDecoder("utf-8", { fatal: true });
    if (reader)
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > bodyLimit) {
            await reader.cancel();
            return connectivityReply({ error: "request_too_large" }, 413);
          }
          text += decoder.decode(value, { stream: true });
        }
        text += decoder.decode();
      } catch {
        return connectivityReply({ error: "invalid_request" }, 400);
      } finally {
        reader.releaseLock();
      }
    let body;
    try {
      body = requestSchema.safeParse(JSON.parse(text));
    } catch {
      return connectivityReply({ error: "invalid_request" }, 400);
    }
    if (!body.success)
      return connectivityReply({ error: "invalid_request" }, 400);
    const client = "connectivity:" + c.credentialId,
      id = body.data.requestId;
    // SQLite serializes the conditional insert: concurrent callers cannot exceed ten NEW probes/minute.
    // Replay metadata is bounded to ten minutes; this is not a personal-data command/receipt.
    const result = await db
      .prepare(
        `INSERT INTO training_assistant_audit(client,resource,action,status,at_ms,request_id)
 SELECT ?,'connectivity','check',200,?,?
 WHERE (SELECT count(*) FROM training_assistant_audit WHERE client=? AND resource='connectivity' AND at_ms>?)<10
 AND NOT EXISTS(SELECT 1 FROM training_assistant_audit WHERE client=? AND resource='connectivity' AND request_id=? AND at_ms>=?)`,
      )
      .bind(
        client,
        now,
        id,
        client,
        now - minute,
        client,
        id,
        now - 10 * minute,
      )
      .run();
    const timestamp = result.meta.changes
      ? now
      : await db
          .prepare(
            "SELECT at_ms FROM training_assistant_audit WHERE client=? AND resource='connectivity' AND request_id=? AND at_ms>=? ORDER BY at_ms DESC LIMIT 1",
          )
          .bind(client, id, now - 10 * minute)
          .first<number>("at_ms");
    if (timestamp === null)
      return connectivityReply({ error: "rate_limited" }, 429);
    return connectivityReply({
      status: "connected",
      protocol: connectivityProtocol,
      capabilities: ["connectivity.check"],
      requestId: id,
      serverTime: new Date(timestamp).toISOString(),
    });
  } catch {
    return connectivityReply({ error: "unavailable" }, 503);
  }
}
