import type { D1Database } from "@cloudflare/workers-types";
import { z } from "zod";
import { trainingRows } from "./training-db.ts";
import {
  trainingOperation,
  planTrainingOperation,
  operationResource,
  trainingState,
  trainingAnalytics,
} from "./training-domain.ts";
import { sync } from "./hosted.ts";
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function tokenHash(token: string) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
    ),
  ]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}
export async function trainingAssistant(req: Request, db: D1Database) {
  const token = req.headers.get("x-api-key");
  if (!token || token.length < 32 || token.length > 256)
    return reply({ error: "unauthorized" }, 401);
  const key = await db
    .prepare(
      `SELECT k.client FROM training_api_key k JOIN muse_client c ON c.id=k.client WHERE k.token_hash=? AND k.enabled=1 AND k.revoked_ms IS NULL AND (k.expires_ms IS NULL OR k.expires_ms>?) AND c.enabled=1 AND c.revoked_ms IS NULL`,
    )
    .bind(await tokenHash(token), Date.now())
    .first<{ client: string }>();
  if (!key) return reply({ error: "unauthorized" }, 401);
  const client = key.client,
    url = new URL(req.url),
    requestId = req.headers.get("Idempotency-Key");
  let resource = url.searchParams.get("resource") ?? "",
    action = req.method === "GET" ? "read" : "write";
  const audit = (status: number) =>
    db
      .prepare(
        "INSERT INTO training_assistant_audit(client,resource,action,status,at_ms,request_id) VALUES(?,?,?,?,?,?)",
      )
      .bind(client, resource, action, status, Date.now(), requestId);
  const reject = async (error: string, status: number) => {
    await audit(status).run();
    return reply({ error }, status);
  };
  const n = await db
    .prepare(
      "SELECT COUNT(*) n FROM training_assistant_audit WHERE client=? AND at_ms>?",
    )
    .bind(client, Date.now() - 60000)
    .first<number>("n");
  if ((n ?? 0) >= 60) return reject("rate_limit", 429);
  let op;
  if (req.method === "POST") {
    if (req.headers.get("Content-Type") !== "application/json")
      return reject("content_type", 415);
    const body = await req.text();
    if (new TextEncoder().encode(body).length > 131072)
      return reject("size", 413);
    const p = trainingOperation.safeParse(
      (() => {
        try {
          return JSON.parse(body);
        } catch {
          return null;
        }
      })(),
    );
    if (!p.success) return reject("invalid_operation", 400);
    op = p.data;
    resource = operationResource(op.action);
  } else if (req.method !== "GET") return reject("method", 405);
  if (
    ![
      "exercise",
      "routine",
      "schedule",
      "session",
      "rest",
      "control",
      "analytics",
    ].includes(resource)
  )
    return reject("resource_denied", 403);
  if (
    !(await db
      .prepare(
        "SELECT 1 FROM training_grant WHERE client=? AND resource=? AND action=?",
      )
      .bind(client, resource, action)
      .first())
  )
    return reject("permission_denied", 403);
  const rows = await trainingRows(
    db,
    req.method === "GET"
      ? undefined
      : [
          {
            id:
              op && "id" in op
                ? (op.id ?? "training-control")
                : op && "repeatId" in op
                  ? (op.repeatId ?? "training-control")
                  : "training-control",
          },
        ],
  );
  if (req.method === "GET") {
    await audit(200).run();
    const state = trainingState(rows);
    const types =
      resource === "schedule"
        ? ["schedule", "plan"]
        : resource === "session"
          ? ["session", "set"]
          : [resource];
    const exerciseId = url.searchParams.get("exerciseId");
    if (exerciseId && !state.library.some((e) => e.id === exerciseId))
      return reject("exercise_not_found", 404);
    if (resource === "analytics") {
      const analytics = trainingAnalytics(rows),
        history = analytics.history.filter(
          (h) =>
            !exerciseId ||
            h.record.entry.exercises.some((e) => e.exerciseId === exerciseId),
        );
      return reply({
        resource,
        data: {
          ...analytics,
          prs: exerciseId
            ? { [exerciseId]: analytics.prs[exerciseId] ?? null }
            : analytics.prs,
          history: history.map((h) => ({
            id: h.record.id,
            name: h.record.entry.name,
            date: h.date,
            volume: h.volume,
            sets: h.sets,
            duration: h.duration,
          })),
        },
      });
    }
    const sessions = exerciseId
      ? state
          .of("session")
          .filter((r) =>
            r.entry.exercises.some((e) => e.exerciseId === exerciseId),
          )
      : [];
    return reply({
      resource,
      data:
        resource === "exercise"
          ? state.library.filter((e) => !exerciseId || e.id === exerciseId)
          : rows.filter((r) => {
              const e = r.entry;
              if (!types.includes(e.type)) return false;
              if (!exerciseId) return true;
              if (e.type === "session")
                return sessions.some((s) => s.id === r.id);
              if (e.type === "set")
                return sessions.some(
                  (s) =>
                    s.id === e.sessionId &&
                    s.entry.exercises.some(
                      (x) =>
                        x.slotId === e.slotId && x.exerciseId === exerciseId,
                    ),
                );
              return false;
            }),
    });
  }
  if (!z.uuid().safeParse(requestId).success)
    return reject("idempotency_key_required", 400);
  const digest = await tokenHash(JSON.stringify(op));
  const previous = await db
    .prepare(
      "SELECT digest,result FROM training_assistant_receipt WHERE client=? AND request_id=?",
    )
    .bind(client, requestId)
    .first<{ digest: string; result: string }>();
  if (previous) {
    await audit(previous.digest === digest ? 200 : 409).run();
    return previous.digest === digest
      ? reply(JSON.parse(previous.result))
      : reply({ error: "key_reuse" }, 409);
  }
  if (op && "confirm" in op && op.confirm) {
    const pending = await db
      .prepare(
        "SELECT * FROM training_confirmation WHERE client=? AND request_id=?",
      )
      .bind(client, requestId)
      .first<{
        id: string;
        digest: string;
        expires_ms: number;
        approved_ms: number | null;
        denied_ms: number | null;
      }>();
    if (pending && pending.digest !== digest) return reject("key_reuse", 409);
    if (pending?.denied_ms || (pending && pending.expires_ms < Date.now()))
      return reject("confirmation_expired_or_denied", 403);
    if (!pending?.approved_ms) {
      const id = pending?.id ?? crypto.randomUUID();
      if (!pending)
        await db
          .prepare(
            "INSERT INTO training_confirmation(id,client,request_id,digest,action,proposal,expires_ms) VALUES(?,?,?,?,?,?,?)",
          )
          .bind(
            id,
            client,
            requestId,
            digest,
            op.action,
            JSON.stringify(op),
            Date.now() + 900000,
          )
          .run();
      await audit(202).run();
      return reply(
        { status: "awaiting_owner_confirmation", id, expiresInSeconds: 900 },
        202,
      );
    }
  }
  try {
    const items = planTrainingOperation(rows, op).map((r) => ({
        ...r,
        revision: r.revision + 1,
      })),
      result = {
        id: requestId,
        records: items.map((r) => ({ id: r.id, revision: r.revision })),
      };
    const internal = new Request(new URL("/api/today", url), {
      method: "POST",
      headers: { Origin: url.origin, "Content-Type": "application/json" },
      body: JSON.stringify({ id: requestId, items }),
    });
    const res = await sync(
      internal,
      db,
      new URL(internal.url),
      [
        db
          .prepare("INSERT INTO training_assistant_receipt VALUES(?,?,?,?)")
          .bind(client, requestId, digest, JSON.stringify(result)),
        audit(201),
      ],
      "muse:" + client,
    );
    if (!res.ok) {
      const cached = await db
        .prepare(
          "SELECT digest,result FROM training_assistant_receipt WHERE client=? AND request_id=?",
        )
        .bind(client, requestId)
        .first<{ digest: string; result: string }>();
      if (cached?.digest === digest) {
        await audit(200).run();
        return reply(JSON.parse(cached.result));
      }
      await audit(res.status).run();
    }
    return res.ok ? reply(result, res.status) : res;
  } catch (e) {
    return reject((e as Error).message, 400);
  }
}

export async function ownerTrainingConfirmations(req: Request, db: D1Database) {
  if (req.method === "GET") {
    const r = await db
      .prepare(
        "SELECT id,action,proposal,expires_ms FROM training_confirmation WHERE approved_ms IS NULL AND denied_ms IS NULL AND expires_ms>? ORDER BY expires_ms",
      )
      .bind(Date.now())
      .all();
    return reply({ items: r.results });
  }
  const url = new URL(req.url);
  if (
    req.method !== "POST" ||
    req.headers.get("Origin") !== url.origin ||
    req.headers.get("Content-Type") !== "application/json"
  )
    return reply({ error: "origin" }, 403);
  const p = z
    .strictObject({ id: z.uuid(), approve: z.boolean() })
    .safeParse(await req.json().catch(() => null));
  if (!p.success) return reply({ error: "invalid" }, 400);
  const result = await db
    .prepare(
      `UPDATE training_confirmation SET ${p.data.approve ? "approved_ms" : "denied_ms"}=? WHERE id=? AND approved_ms IS NULL AND denied_ms IS NULL AND expires_ms>?`,
    )
    .bind(Date.now(), p.data.id, Date.now())
    .run();
  return reply({ changed: result.meta.changes === 1 });
}
