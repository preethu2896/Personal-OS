import type { D1Database } from "@cloudflare/workers-types";
import { z } from "zod";
import {
  planNutritionOperation,
  planNutritionImport,
  authorizeNutritionRead,
  type NutritionAccess,
  nutritionSummary,
  nutritionDay,
  nutritionRows,
  nutritionOperation,
} from "./nutrition-domain.ts";
import { sync } from "./hosted.ts";
export async function readNutritionRows(db: D1Database) {
  const r = await db
    .prepare(
      "SELECT id,day,created,revision,payload FROM health_entry WHERE type IN('meal','nutrition-total','nutrition-target','nutrition-source','nutrition-sync','meal-template') ORDER BY created,id",
    )
    .all<{
      id: string;
      day: string;
      created: number;
      revision: number;
      payload: string;
    }>();
  return r.results.map(({ payload, ...x }) => ({
    ...x,
    kind: "health",
    entry: JSON.parse(payload),
  }));
}
export type NutritionIdentity = NutritionAccess & {
  client: string;
  ownerApprovedDigests?: readonly string[];
};
type Authorizer = (req: Request) => Promise<NutritionIdentity | null>;
const json = (v: unknown, status = 200) =>
  Response.json(v, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const digest = async (v: string) =>
  [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
// Phase 5.6 supplies a verified key/grant adapter. There is no implicit reuse of Training permissions.
export async function nutritionRequest(
  req: Request,
  db: D1Database,
  authorize: Authorizer = async () => null,
) {
  const who = await authorize(req);
  if (
    !who ||
    !(await db
      .prepare(
        "SELECT enabled FROM muse_client WHERE id=? AND revoked_ms IS NULL",
      )
      .bind(who.client)
      .first<number>("enabled"))
  )
    return json({ error: "nutrition_not_authorized" }, 401);
  const url = new URL(req.url),
    id = req.headers.get("Idempotency-Key");
  let resource = "nutrition",
    action = req.method === "GET" ? "read" : "write";
  const audit = (status: number) =>
    db
      .prepare(
        "INSERT INTO training_assistant_audit(client,resource,action,status,at_ms,request_id) VALUES(?,?,?,?,?,?)",
      )
      .bind(who.client, resource, action, status, Date.now(), id);
  const reject = async (message: string, status = 400) => {
    await audit(status).run();
    return json({ error: message }, status);
  };
  const rate = await db
    .prepare(
      "SELECT count(*) n FROM training_assistant_audit WHERE client=? AND at_ms>?",
    )
    .bind(who.client, Date.now() - 60000)
    .first<number>("n");
  if ((rate ?? 0) >= 60) return reject("rate_limit", 429);
  try {
    if (req.method === "GET") {
      authorizeNutritionRead(who);
      const day = url.searchParams.get("day") ?? undefined;
      if (day && !z.iso.date().safeParse(day).success)
        return reject("invalid_day");
      const rows = await readNutritionRows(db);
      await audit(200).run();
      return json({
        summary: nutritionSummary(rows, day),
        history: nutritionRows(rows).filter(
          (r) => r.entry.type === "meal" || r.entry.type === "nutrition-total",
        ),
      });
    }
    if (req.method !== "POST") return reject("method", 405);
    if (req.headers.get("Content-Type") !== "application/json")
      return reject("content_type", 415);
    if (!z.uuid().safeParse(id).success)
      return reject("idempotency_key_required");
    const body = await req.text();
    if (new TextEncoder().encode(body).length > 32768)
      return reject("size", 413);
    let raw;
    try {
      raw = JSON.parse(body);
    } catch {
      return reject("invalid_json");
    }
    const ingestion = raw?.action === "nutrition.ingest";
    if (ingestion) {
      resource = "nutrition.import";
      if (!who.permissions.includes("nutrition.import.write"))
        return reject("nutrition_import_denied", 403);
      z.strictObject({
        action: z.literal("nutrition.ingest"),
        record: z.unknown(),
      }).parse(raw);
    } else {
      const revision = raw?.expectedRevision;
      if (
        revision !== undefined &&
        !z.int().nonnegative().safeParse(revision).success
      )
        return reject("invalid_revision");
      const { expectedRevision, ...operation } = raw;
      raw = {
        ...nutritionOperation.parse(operation),
        ...(revision !== undefined ? { expectedRevision: revision } : {}),
      };
      resource =
        raw.action === "targets.set" ? "nutrition.targets" : "nutrition";
      if (
        !who.permissions.includes(
          raw.action === "targets.set"
            ? "nutrition.targets.write"
            : "nutrition.write",
        )
      )
        return reject("nutrition_permission_denied", 403);
    }
    action = raw.action;
    const fingerprint = await digest("nutrition-v1:" + JSON.stringify(raw));
    const old = await db
      .prepare(
        "SELECT digest,result FROM training_assistant_receipt WHERE client=? AND request_id=?",
      )
      .bind(who.client, id)
      .first<{ digest: string; result: string }>();
    if (old) {
      await audit(old.digest === fingerprint ? 200 : 409).run();
      return old.digest === fingerprint
        ? json(JSON.parse(old.result))
        : json({ error: "key_reuse" }, 409);
    }
    if (
      !ingestion &&
      [
        "targets.set",
        "source.select",
        "meal.delete",
        "template.delete",
      ].includes(raw.action) &&
      who.actor !== "owner" &&
      !who.ownerApprovedDigests?.includes(id + ":" + fingerprint)
    )
      return reject("owner_confirmation_required", 403);
    const rows = await readNutritionRows(db);
    const op =
      !ingestion &&
      ["meal.save", "template.save"].includes(raw.action) &&
      !raw.id
        ? { ...raw, id }
        : raw;
    if (!ingestion) {
      const recordId =
          raw.id ??
          (raw.action === "targets.set"
            ? "health-nutrition-target"
            : raw.action === "source.select"
              ? "health-nutrition-source"
              : null),
        existing = rows.find((r) => r.id === recordId);
      if (
        existing &&
        (raw.expectedRevision === undefined ||
          raw.expectedRevision !== existing.revision)
      )
        return reject("revision_conflict", 409);
      delete op.expectedRevision;
    }
    const edits = ingestion
      ? await planNutritionImport(rows, raw.record, who)
      : planNutritionOperation(rows, op, who);
    if (ingestion && edits.length) {
      const lane = raw.record.provider + ":" + raw.record.connectionId,
        syncId = "nutrition-sync-" + (await digest(lane)).slice(0, 24),
        previous = rows.find((r) => r.id === syncId);
      edits.push({
        id: syncId,
        kind: "health",
        day: nutritionDay(),
        created: previous?.created ?? Date.now(),
        revision: previous?.revision ?? 0,
        entry: {
          type: "nutrition-sync",
          lane,
          status: "success",
          lastSuccessfulAt: Date.now(),
          error: "",
        },
      });
    }
    const items = edits.map((r) => ({ ...r, revision: r.revision + 1 })),
      result = {
        id,
        records: items.map((r) => ({ id: r.id, revision: r.revision })),
        unchanged: !items.length,
      };
    const receipt = db
      .prepare("INSERT INTO training_assistant_receipt VALUES(?,?,?,?)")
      .bind(who.client, id, fingerprint, JSON.stringify(result));
    if (!items.length) {
      await db.batch([receipt, audit(200)]);
      return json(result);
    }
    const internal = new Request(new URL("/api/today", url), {
      method: "POST",
      headers: { Origin: url.origin, "Content-Type": "application/json" },
      body: JSON.stringify({ id, items }),
    });
    const r = await sync(
      internal,
      db,
      new URL(internal.url),
      [receipt, audit(201)],
      "nutrition:" + who.client,
      ingestion,
    );
    if (!r.ok) {
      await audit(r.status).run();
      return r;
    }
    return json(result, r.status);
  } catch (e) {
    return reject(
      String((e as Error).message),
      /permission|authorized/i.test(String((e as Error).message)) ? 403 : 400,
    );
  }
}
