import { z } from "zod";
import type {
  D1Database,
  D1PreparedStatement,
} from "@cloudflare/workers-types";
import {
  museRecords,
  sync,
  sharedRecordSchema,
  sharedMuseRead,
} from "./hosted.ts";
import { ConnectivityAttemptLimit } from "./muse-connectivity.ts";
const client = "muse-permanent",
  protocol = "life-os-assistant/1";
const resources = ["water", "tasks", "notes"] as const;
const action = z.enum(["read", "write"]);
const resource = z.enum(resources);
export const museManifest = [
  { resource: "water", pages: ["Today", "Health"], implemented: true },
  {
    resource: "tasks",
    pages: ["Today", "Planner", "Projects"],
    implemented: true,
  },
  {
    resource: "notes",
    pages: ["Today", "Planner", "Projects"],
    implemented: true,
  },
  ...[
    "sleep",
    "steps",
    "weight",
    "nutrition",
    "training",
    "self-care",
    "schedule",
    "milestones",
    "payments",
    "preferences",
    "apple-health",
    "gmail-personal",
    "gmail-korvio",
    "google-calendar",
  ].map((resource) => ({
    resource,
    pages:
      resource === "payments"
        ? ["Money", "Projects"]
        : resource === "preferences"
          ? ["Settings"]
          : [],
    implemented: false,
  })),
];
const keyPattern = /^los_muse_[A-Za-z0-9_-]{64}$/;
const attempts = new ConnectivityAttemptLimit();
export const hasPermanentCredential = (r: Request) =>
  /los_muse_/i.test(
    (r.headers.get("Authorization") ?? "") +
      " " +
      (r.headers.get("x-api-key") ?? ""),
  );
const reply = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...(status === 429 ? { "Retry-After": "60" } : {}),
    },
  });
const stable = (v: any): string =>
  JSON.stringify(
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, JSON.parse(stable(v[k]))]),
        )
      : Array.isArray(v)
        ? v.map((x) => JSON.parse(stable(x)))
        : v,
  );
export async function museDigest(v: string) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
async function body(r: Request) {
  if (
    r.headers.get("Content-Type")?.split(";")[0]?.trim() !== "application/json"
  )
    throw Error("json_required");
  const reader = r.body?.getReader();
  let s = "",
    size = 0;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  if (reader)
    try {
      for (;;) {
        const x = await reader.read();
        if (x.done) break;
        size += x.value.length;
        if (size > 24576) {
          await reader.cancel();
          throw Error("request_too_large");
        }
        s += decoder.decode(x.value, { stream: true });
      }
      s += decoder.decode();
    } finally {
      reader.releaseLock();
    }
  return JSON.parse(s);
}
function failure(e: unknown) {
  const m = (e as Error).message;
  return reply(
    {
      error:
        m === "request_too_large"
          ? m
          : m === "json_required"
            ? m
            : "invalid_request",
    },
    m === "request_too_large" ? 413 : m === "json_required" ? 415 : 400,
  );
}
async function audit(
  db: D1Database,
  rs: string,
  act: string,
  status: number,
  id: string | null,
) {
  await db
    .prepare(
      "INSERT INTO training_assistant_audit(client,resource,action,status,at_ms,request_id) VALUES(?,?,?,?,?,?)",
    )
    .bind(client, rs, act, status, Date.now(), id)
    .run();
}
async function state(db: D1Database) {
  const c = await db
    .prepare("SELECT enabled,revoked_ms FROM muse_client WHERE id=?")
    .bind(client)
    .first<any>();
  const keys = await db
    .prepare(
      "SELECT id,enabled,expires_ms,revoked_ms FROM training_api_key WHERE client=? ORDER BY rowid DESC LIMIT 1",
    )
    .bind(client)
    .first<any>();
  const v = await db
    .prepare(
      "SELECT coalesce(max(seq),0) v FROM training_assistant_audit WHERE client=? AND resource='authorization'",
    )
    .bind(client)
    .first<number>("v");
  const since = await db
    .prepare(
      "SELECT coalesce(max(at_ms),0) t FROM training_assistant_audit WHERE client=? AND resource='authorization' AND action IN ('enroll','rotate')",
    )
    .bind(client)
    .first<number>("t");
  const last = await db
    .prepare(
      "SELECT max(at_ms) t FROM training_assistant_audit WHERE client=? AND resource!='authorization' AND status BETWEEN 200 AND 299 AND at_ms>=?",
    )
    .bind(client, since ?? 0)
    .first<number>("t");
  const grants = (
    await db
      .prepare(
        "SELECT resource,action FROM muse_grant WHERE client=? ORDER BY resource,action",
      )
      .bind(client)
      .all()
  ).results;
  const activity = (
    await db
      .prepare(
        "SELECT resource,action,status,at_ms,request_id FROM training_assistant_audit WHERE client=? ORDER BY seq DESC LIMIT 20",
      )
      .bind(client)
      .all()
  ).results;
  const valid =
    keys &&
    keys.enabled &&
    !keys.revoked_ms &&
    (!keys.expires_ms || keys.expires_ms > Date.now());
  return {
    revision: v ?? 0,
    status: !valid
      ? "Disconnected"
      : !c?.enabled || c.revoked_ms
        ? "Disabled"
        : last
          ? "Connected"
          : "Configured · Awaiting verification",
    enabled: !!(c?.enabled && !c.revoked_ms && valid),
    hasCredential: !!valid,
    revoked: !!c?.revoked_ms,
    expiresAt: keys?.expires_ms ?? null,
    lastSuccessfulConnection: last ?? null,
    grants,
    capabilities: museManifest,
    activity,
  };
}
const ownerCommand = z.strictObject({
  requestId: z.uuid(),
  expectedRevision: z.int().nonnegative(),
  operation: z.enum([
    "enroll",
    "rotate",
    "permissions",
    "enable",
    "disable",
    "revoke",
  ]),
  verifier: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  credentialId: z.uuid().optional(),
  grants: z.array(z.strictObject({ resource, action })).max(6).optional(),
  confirm: z.literal(true),
});
export async function ownerMuseSettings(req: Request, db: D1Database) {
  const url = new URL(req.url);
  if (url.protocol !== "https:") return reply({ error: "https_required" }, 426);
  if (url.search) return reply({ error: "invalid_request" }, 400);
  if (req.method === "GET") return reply(await state(db));
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  if (req.headers.get("Origin") !== url.origin)
    return reply({ error: "origin_required" }, 403);
  let x: z.infer<typeof ownerCommand>;
  try {
    x = ownerCommand.parse(await body(req));
  } catch (e) {
    return failure(e);
  }
  const newKey = ["enroll", "rotate"].includes(x.operation);
  if (
    newKey !== !!(x.verifier && x.credentialId) ||
    (!newKey && (x.verifier || x.credentialId)) ||
    (x.operation === "permissions") !== !!x.grants
  )
    return reply({ error: "invalid_request" }, 400);
  const digest = await museDigest(stable(x));
  const previous = await db
    .prepare(
      "SELECT digest FROM training_assistant_receipt WHERE client=? AND request_id=?",
    )
    .bind(client, x.requestId)
    .first<string>("digest");
  if (previous)
    return previous === digest
      ? reply(await state(db))
      : reply({ error: "idempotency_conflict" }, 409);
  const current = await state(db);
  if (x.operation === "enroll" && current.hasCredential)
    return reply({ error: "rotate_existing_credential" }, 409);
  if (
    ["permissions", "enable", "rotate"].includes(x.operation) &&
    !current.hasCredential
  )
    return reply({ error: "credential_required" }, 409);
  const claim = crypto.randomUUID(),
    now = Date.now();
  const guard =
    "EXISTS(SELECT 1 FROM training_assistant_receipt WHERE client=? AND request_id=? AND json_extract(result,'$.claim')=?)";
  const args = [client, x.requestId, claim];
  const sql = (s: string, ...p: any[]) => db.prepare(s).bind(...p);
  const list: D1PreparedStatement[] = [
    sql("INSERT OR IGNORE INTO muse_client(id,enabled) VALUES(?,0)", client),
    sql(
      "INSERT INTO training_assistant_receipt(client,request_id,digest,result) SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM training_assistant_receipt WHERE client=? AND request_id=?) AND (SELECT coalesce(max(seq),0) FROM training_assistant_audit WHERE client=? AND resource='authorization')=?",
      client,
      x.requestId,
      digest,
      JSON.stringify({ claim }),
      client,
      x.requestId,
      client,
      x.expectedRevision,
    ),
  ];
  if (newKey) {
    list.push(
      sql(
        "UPDATE training_api_key SET enabled=0,revoked_ms=? WHERE client=? AND " +
          guard,
        now,
        client,
        ...args,
      ),
    );
    list.push(
      sql(
        "INSERT INTO training_api_key(id,client,token_hash,enabled,expires_ms,revoked_ms) SELECT ?,?,?,1,NULL,NULL WHERE " +
          guard,
        x.credentialId!,
        client,
        x.verifier!,
        ...args,
      ),
    );
    list.push(
      sql(
        "UPDATE muse_client SET enabled=1,revoked_ms=NULL WHERE id=? AND " +
          guard,
        client,
        ...args,
      ),
    );
  }
  if (x.operation === "permissions") {
    list.push(
      sql(
        "DELETE FROM muse_grant WHERE client=? AND " + guard,
        client,
        ...args,
      ),
    );
    for (const g of new Map(
      x.grants!.map((g) => [g.resource + ":" + g.action, g]),
    ).values())
      list.push(
        sql(
          "INSERT INTO muse_grant(client,resource,action) SELECT ?,?,? WHERE " +
            guard,
          client,
          g.resource,
          g.action,
          ...args,
        ),
      );
  }
  if (["enable", "disable", "revoke"].includes(x.operation))
    list.push(
      sql(
        "UPDATE muse_client SET enabled=?,revoked_ms=? WHERE id=? AND " + guard,
        x.operation === "enable" ? 1 : 0,
        x.operation === "revoke" ? now : null,
        client,
        ...args,
      ),
    );
  if (x.operation === "revoke") {
    list.push(
      sql(
        "UPDATE training_api_key SET enabled=0,revoked_ms=? WHERE client=? AND " +
          guard,
        now,
        client,
        ...args,
      ),
    );
    list.push(
      sql(
        "DELETE FROM muse_grant WHERE client=? AND " + guard,
        client,
        ...args,
      ),
    );
  }
  list.push(
    sql(
      "INSERT INTO training_assistant_audit(client,resource,action,status,at_ms,request_id) SELECT ?,'authorization',?,200,?,? WHERE " +
        guard,
      client,
      x.operation,
      now,
      x.requestId,
      ...args,
    ),
  );
  try {
    await db.batch(list);
  } catch {
    return reply({ error: "configuration_conflict" }, 409);
  }
  const receipt = await db
    .prepare(
      "SELECT digest FROM training_assistant_receipt WHERE client=? AND request_id=?",
    )
    .bind(client, x.requestId)
    .first<string>("digest");
  if (!receipt) return reply({ error: "configuration_conflict" }, 409);
  return receipt === digest
    ? reply(await state(db))
    : reply({ error: "idempotency_conflict" }, 409);
}
const operation = z.discriminatedUnion("action", [
  z.strictObject({
    requestId: z.uuid(),
    resource,
    action: z.literal("read"),
    day: z.iso.date(),
    limit: z.int().min(1).max(50).default(20),
  }),
  z.strictObject({
    requestId: z.uuid(),
    resource,
    action: z.literal("write"),
    record: z.unknown(),
  }),
]);
// Derive discovery from the same strict validation schemas as the write path.
function contracts(grants: Record<string, unknown>[]) {
  return resources.flatMap((r) =>
    operation.options.flatMap((schema) => {
      const a = schema.shape.action.value;
      if (!grants.some((g) => g.resource === r && g.action === a)) return [];
      const fields =
        a === "read"
          ? operation.options[0].extend({ resource: z.literal(r) })
          : operation.options[1].extend({
              resource: z.literal(r),
              record:
                r === "water"
                  ? museRecords.water.omit({ deleted: true })
                  : museRecords[r],
            });
      return [
        {
          resource: r,
          action: a,
          requestSchema: z.toJSONSchema(fields, { io: "input" }),
          rules:
            a === "read"
              ? "Filter by record day, limit 1–50. Water includes totalMl and targetMl."
              : "Full record. New UUID and revision 1 for creates. Preserve ID and created, increment revision for task/note edits. Water is append-only. Text must be nonblank. No deletes.",
        },
      ];
    }),
  );
}
// A transaction-local NOT NULL assertion uses the existing empty precondition facility.
// Failure rolls back all shared record writes, receipts and audit in that transaction.
function atomicGuard(
  db: D1Database,
  hash: string,
  rs: string | null,
  act: string,
  id: string,
) {
  const grant = rs
    ? " AND EXISTS(SELECT 1 FROM muse_grant WHERE client=? AND resource=? AND action=?)"
    : "";
  const q = `INSERT INTO training_precondition(request_id,expected) SELECT CASE WHEN EXISTS(SELECT 1 FROM training_api_key k JOIN muse_client c ON c.id=k.client WHERE k.client=? AND k.token_hash=? AND k.enabled=1 AND k.revoked_ms IS NULL AND (k.expires_ms IS NULL OR k.expires_ms>?) AND c.enabled=1 AND c.revoked_ms IS NULL)${grant} AND (SELECT count(*) FROM training_assistant_audit WHERE client=? AND resource!='authorization' AND at_ms>?)<60 THEN ? ELSE NULL END,'[]'`;
  const now = Date.now();
  return db
    .prepare(q)
    .bind(
      client,
      hash,
      now,
      ...(rs ? [client, rs, act] : []),
      client,
      now - 60000,
      "museguard:" + id,
    );
}
export async function permanentMuse(req: Request, db: D1Database) {
  const url = new URL(req.url);
  if (url.protocol !== "https:") return reply({ error: "https_required" }, 426);
  if (
    !attempts.allow(
      req.headers.get("CF-Connecting-IP") ?? "unidentified",
      Date.now(),
    )
  )
    return reply({ error: "rate_limited" }, 429);
  const token = req.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token || !keyPattern.test(token))
    return reply({ error: "unauthorized" }, 401);
  const hash = await museDigest(token);
  const valid = await db
    .prepare(
      "SELECT k.id FROM training_api_key k JOIN muse_client c ON c.id=k.client WHERE k.client=? AND k.token_hash=? AND k.enabled=1 AND k.revoked_ms IS NULL AND (k.expires_ms IS NULL OR k.expires_ms>?) AND c.enabled=1 AND c.revoked_ms IS NULL",
    )
    .bind(client, hash, Date.now())
    .first();
  if (!valid) return reply({ error: "unauthorized" }, 401);
  if (url.search) return reply({ error: "invalid_request" }, 400);
  const count = await db
    .prepare(
      "SELECT count(*) n FROM training_assistant_audit WHERE client=? AND resource!='authorization' AND at_ms>?",
    )
    .bind(client, Date.now() - 60000)
    .first<number>("n");
  if ((count ?? 0) >= 60) return reply({ error: "rate_limited" }, 429);
  const discover = url.pathname === "/api/muse/v1/capabilities";
  const status = ["/api/muse/v1/status", "/api/muse/v1/capabilities"].includes(
    url.pathname,
  );
  if (status) {
    if (req.method !== "GET")
      return reply({ error: "method_not_allowed" }, 405);
    const id = crypto.randomUUID();
    try {
      await db.batch([
        atomicGuard(db, hash, null, "read", id),
        db
          .prepare(
            "INSERT INTO training_assistant_audit(client,resource,action,status,at_ms,request_id) VALUES(?,?,?,?,?,?)",
          )
          .bind(
            client,
            discover ? "capabilities" : "status",
            "read",
            200,
            Date.now(),
            id,
          ),
        db
          .prepare("DELETE FROM training_precondition WHERE request_id=?")
          .bind("museguard:" + id),
      ]);
    } catch {
      return reply({ error: "authorization_changed" }, 403);
    }
    const s = await state(db);
    return reply({
      status: "connected",
      protocol,
      grants: s.grants,
      ...(discover
        ? {
            operations: {
              path: "/api/muse/v1/operations",
              method: "POST",
              contentType: "application/json",
              timeZone: "Asia/Kolkata",
              createdUnit: "unix_ms",
              retry: "Reuse requestId with identical payload only",
              contracts: contracts(s.grants),
            },
          }
        : {}),
      capabilities: museManifest.map((m) => ({
        ...m,
        enabled:
          m.implemented && s.grants.some((g: any) => g.resource === m.resource),
      })),
      serverTime: new Date().toISOString(),
    });
  }
  if (url.pathname !== "/api/muse/v1/operations")
    return reply({ error: "not_found" }, 404);
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  let x: z.infer<typeof operation>;
  try {
    x = operation.parse(await body(req));
  } catch (e) {
    return failure(e);
  }
  const granted = await db
    .prepare(
      "SELECT 1 FROM muse_grant WHERE client=? AND resource=? AND action=?",
    )
    .bind(client, x.resource, x.action)
    .first();
  if (!granted) {
    await audit(db, x.resource, x.action, 403, x.requestId);
    return reply({ error: "permission_denied" }, 403);
  }
  const id = x.requestId,
    guard = atomicGuard(db, hash, x.resource, x.action, id),
    clear = db
      .prepare("DELETE FROM training_precondition WHERE request_id=?")
      .bind("museguard:" + id);
  if (x.action === "read") {
    const water =
      x.resource === "water"
        ? await db
            .prepare(
              "SELECT (SELECT water_target_ml FROM owner WHERE id=1) targetMl, sum(w.ml) totalMl FROM today_version v JOIN water w ON w.id=v.id WHERE v.kind='water' AND v.day=? AND v.deleted=0",
            )
            .bind(x.day)
            .first()
        : null;
    const result = await sharedMuseRead(db, x.resource, x.day, x.limit);
    try {
      await db.batch([
        guard,
        db
          .prepare(
            "INSERT INTO training_assistant_audit(client,resource,action,status,at_ms,request_id) VALUES(?,?,?,?,?,?)",
          )
          .bind(client, x.resource, x.action, 200, Date.now(), id),
        clear,
      ]);
    } catch {
      return reply({ error: "authorization_changed" }, 403);
    }
    return reply({ requestId: id, items: result, ...water });
  }
  let record: z.infer<typeof sharedRecordSchema>;
  try {
    record = sharedRecordSchema.parse(x.record);
  } catch {
    return reply({ error: "invalid_record" }, 400);
  }
  if (
    record.kind !==
      { water: "water", tasks: "task", notes: "note" }[x.resource] ||
    /los_(muse|probe)_/i.test(JSON.stringify(record))
  )
    return reply({ error: "invalid_record" }, 400);
  if ("deleted" in record && record.deleted)
    return reply(
      { error: "owner_confirmation_required", available: false },
      403,
    );
  const digest = await museDigest(stable(x));
  const old = await db
    .prepare(
      "SELECT digest FROM training_assistant_receipt WHERE client=? AND request_id=?",
    )
    .bind(client, id)
    .first<string>("digest");
  if (old)
    return old === digest
      ? reply({ requestId: id, replayed: true })
      : reply({ error: "idempotency_conflict" }, 409);
  const extras = [
    guard,
    db
      .prepare(
        "INSERT INTO training_assistant_receipt(client,request_id,digest,result) VALUES(?,?,?,?)",
      )
      .bind(client, id, digest, JSON.stringify({ requestId: id })),
    db
      .prepare(
        "INSERT INTO training_assistant_audit(client,resource,action,status,at_ms,request_id) VALUES(?,?,?,?,?,?)",
      )
      .bind(client, x.resource, x.action, 201, Date.now(), id),
    clear,
  ];
  // Namespace transport receipts while preserving the owner's record IDs/revisions.
  const transportHash = await museDigest(client + ":" + id);
  const transportId =
    transportHash.slice(0, 8) +
    "-" +
    transportHash.slice(8, 12) +
    "-4" +
    transportHash.slice(13, 16) +
    "-a" +
    transportHash.slice(17, 20) +
    "-" +
    transportHash.slice(20, 32);
  const r = await sync(
    new Request(url.origin + "/api/today", {
      method: "POST",
      headers: { Origin: url.origin, "Content-Type": "application/json" },
      body: JSON.stringify({ id: transportId, items: [record] }),
    }),
    db,
    new URL(url.origin + "/api/today"),
    extras,
    "muse:" + client,
  );
  if (r.status === 409) {
    const used = await db
      .prepare(
        "SELECT count(*) n FROM training_assistant_audit WHERE client=? AND resource!='authorization' AND at_ms>?",
      )
      .bind(client, Date.now() - 60000)
      .first<number>("n");
    if ((used ?? 0) >= 60) return reply({ error: "rate_limited" }, 429);
    const still = await db
      .prepare(
        "SELECT 1 FROM muse_grant g JOIN muse_client c ON c.id=g.client JOIN training_api_key k ON k.client=c.id WHERE g.client=? AND g.resource=? AND g.action=? AND k.token_hash=? AND k.enabled=1 AND k.revoked_ms IS NULL AND c.enabled=1 AND c.revoked_ms IS NULL",
      )
      .bind(client, x.resource, x.action, hash)
      .first();
    if (!still) return reply({ error: "authorization_changed" }, 403);
  }
  if (!r.ok) {
    await audit(db, x.resource, x.action, r.status, id);
    // A write grant must never disclose current records through conflict details.
    return reply(
      { error: r.status === 409 ? "revision_conflict" : "operation_rejected" },
      r.status,
    );
  }
  return reply({ requestId: id, replayed: r.status === 200 }, r.status);
}
