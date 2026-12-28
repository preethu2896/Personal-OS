import {
  ownerMuseSettings,
  permanentMuse,
  hasPermanentCredential,
} from "./muse-authorization.ts";
import {
  connectivityPath,
  connectivityRequest,
  hasConnectivityCredential,
  connectivityForbidden,
} from "./muse-connectivity.ts";
import { isNutrition, validateNutritionWrites } from "./nutrition-domain.ts";
import { readNutritionRows, nutritionRequest } from "./nutrition-service.ts";
import { exerciseAssets } from "./exercise-assets.ts";
import { trainingRecord } from "./training-domain.ts";
import {
  trainingRows,
  trainingWrites,
  trainingRead,
  validateTrainingBatch,
} from "./training-db.ts";
import {
  trainingAssistant,
  ownerTrainingConfirmations,
} from "./training-assistant.ts";
import type { D1PreparedStatement } from "@cloudflare/workers-types";
import {
  finance,
  financeWrites,
  financeRead,
  financePair,
  verifiedRevenueRead,
} from "./money.ts";
import {
  projectRecord,
  projectWrites,
  projectRead,
  activityRead,
} from "./projects.ts";
import { health, healthWrites, healthRead } from "./health.ts";
import { signedIn, auth } from "./devices.ts";
import type { D1Database } from "@cloudflare/workers-types";
import type { ExecutionContext } from "@cloudflare/workers-types";
import { z } from "zod";
export interface Env {
  MUSE_CONNECTIVITY_CONFIG?: string;
  DB: D1Database;
  ASSETS: { fetch: (r: Request) => Promise<Response> };
}
const json = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const common = {
  id: z.uuid(),
  created: z.int().nonnegative().max(8640000000000000),
  revision: z.int().positive(),
  day: z.iso.date(),
};
const project = z.enum([
  "",
  "Korvio",
  "Zipora",
  "SubmitFarm",
  "CareerRadar",
  "InkLayer",
  "Jobs",
]);
const text = (n: number) =>
  z
    .string()
    .max(n)
    .refine((s) => !!s.trim());
export const museRecords = {
  tasks: z.strictObject({
    ...common,
    kind: z.literal("task"),
    title: text(150),
    urgent: z.boolean(),
    completed: z.boolean(),
    due: z.iso.date().optional(),
    project,
  }),
  notes: z.strictObject({
    ...common,
    kind: z.literal("note"),
    type: z.enum(["Thoughts & ideas", "Daily reflection"]),
    body: text(4000),
    project,
  }),
  water: z.strictObject({
    ...common,
    kind: z.literal("water"),
    ml: z.int().min(1).max(5000),
    deleted: z.literal(true).optional(),
  }),
};
const record = z.discriminatedUnion("kind", [
  trainingRecord,
  health,
  finance,
  projectRecord,
  z
    .strictObject({
      ...common,
      id: z.string().regex(/^focus-[1-9][0-9]{0,8}$/),
      kind: z.literal("focus"),
      task: z.uuid().nullable(),
      duration: z.int().min(1).max(240),
      phase: z.enum(["running", "paused", "finished"]),
      end: z.int().nonnegative().max(8640000000000000),
      remaining: z.int().nonnegative(),
    })
    .refine(
      (x) =>
        x.remaining <= x.duration * 60000 &&
        (x.phase === "running" ? x.end > 0 && x.remaining === 0 : x.end === 0),
    ),
  museRecords.tasks,
  museRecords.notes,
  museRecords.water,
  z
    .strictObject({
      ...common,
      kind: z.literal("block"),
      name: text(80),
      start: z.int().min(0),
      finish: z.int().max(1439),
    })
    .refine((x) => x.finish > x.start),
  z
    .strictObject({
      ...common,
      id: z.string(),
      kind: z.literal("priorities"),
      slots: z.array(z.uuid().nullable()).length(3),
    })
    .refine((x) => x.id === "priorities-" + x.day),
]);
export { record as sharedRecordSchema };
const command = z
  .strictObject({ id: z.uuid(), items: z.array(record).min(1).max(256) })
  .refine(
    (c) =>
      c.items.every((x) => x.kind === "training") ||
      (c.items.length <= 16 && c.items.every(isNutrition)) ||
      c.items.length === 1 ||
      financePair(c.items[0], c.items[1]) ||
      (c.items[0]?.kind === "task" &&
        (c.items[1]?.kind === "priorities" ||
          (c.items[1]?.kind === "project" &&
            c.items[1].entry.type === "meta" &&
            c.items[1].entry.task === c.items[0].id &&
            c.items[1].project === c.items[0].project))),
  );
function write(db: D1Database, x: z.infer<typeof record>) {
  const s = (sql: string, ...values: unknown[]) =>
    db.prepare(sql).bind(...values);
  if (x.kind === "training") return [];
  if (x.kind === "finance") return financeWrites(db, x);
  if (x.kind === "project") return projectWrites(db, x);
  if (x.kind === "health") return healthWrites(db, x);
  if (x.kind === "focus") {
    const { id, day, created, revision, kind, ...payload } = x;
    return [
      s(
        `INSERT INTO focus_session(id,day,created,revision,payload)
    VALUES(?,?,?,CASE WHEN ?=1 OR EXISTS(SELECT 1 FROM focus_session WHERE id=?) THEN ? ELSE 0 END,?)
    ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,
    revision=CASE WHEN excluded.revision=focus_session.revision+1 THEN excluded.revision ELSE 0 END`,
        id,
        day,
        created,
        revision,
        id,
        revision,
        JSON.stringify(payload),
      ),
      s(
        "INSERT INTO changes(resource,record_id,revision,deleted) VALUES(?,?,?,0)",
        kind,
        id,
        revision,
      ),
    ];
  }
  const deleted = Number(x.kind === "water" && x.deleted === true);
  const statements = [
    s(
      "INSERT INTO today_version VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind,day=CASE WHEN excluded.kind='block' THEN today_version.day ELSE excluded.day END,created=excluded.created,revision=excluded.revision,deleted=excluded.deleted",
      x.id,
      x.kind,
      x.day,
      x.created,
      x.revision,
      deleted,
    ),
    s(
      "INSERT INTO changes(resource,record_id,revision,deleted) VALUES(?,?,?,?)",
      x.kind,
      x.id,
      x.revision,
      deleted,
    ),
  ];
  switch (x.kind) {
    case "task":
      statements.push(
        s(
          "INSERT INTO tasks(id,title,project,urgent,completed,revision,due) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,project=excluded.project,urgent=excluded.urgent,completed=excluded.completed,revision=excluded.revision,due=excluded.due",
          x.id,
          x.title,
          x.project.toLowerCase() || null,
          +x.urgent,
          +x.completed,
          x.revision,
          x.due ?? null,
        ),
      );
      break;
    case "water":
      statements.push(
        deleted
          ? s("DELETE FROM water WHERE id=?", x.id)
          : s("INSERT INTO water VALUES(?,?,?)", x.id, x.ml, x.created),
      );
      break;
    case "note":
      statements.push(
        s(
          "INSERT INTO notes(id,body,project,day,category) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,project=excluded.project,category=excluded.category",
          x.id,
          x.body,
          x.project.toLowerCase() || null,
          x.day,
          x.type,
        ),
      );
      break;
    case "block": {
      const midnight = Date.parse(x.day + "T00:00:00+05:30");
      statements.push(
        s(
          "INSERT INTO schedule(id,title,start_ms,end_ms) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,start_ms=excluded.start_ms,end_ms=excluded.end_ms",
          x.id,
          x.name,
          midnight + x.start * 60000,
          midnight + x.finish * 60000,
        ),
      );
      break;
    }
    case "priorities":
      statements.push(s("DELETE FROM priority WHERE day=?", x.day));
      x.slots.forEach((task, i) => {
        if (task)
          statements.push(
            s("INSERT INTO priority VALUES(?,?,?)", x.day, i + 1, task),
          );
      });
  }
  if ((x.kind === "task" || x.kind === "note") && x.project)
    statements.push(
      s(
        "INSERT INTO project_activity VALUES(?,?,?,?,?)",
        x.id,
        x.revision,
        x.project.toLowerCase(),
        Date.now(),
        (x.revision === 1 ? "Added " : "Updated ") + x.kind,
      ),
      s(
        "INSERT INTO changes(resource,record_id,revision,deleted) VALUES('activity',?,1,0)",
        x.id + ":" + x.revision,
      ),
    );
  return statements;
}
const latest = `SELECT * FROM (SELECT * FROM (SELECT c.seq,v.id,v.kind,CASE WHEN v.kind='block' THEN (SELECT date(start_ms/1000,'unixepoch','+330 minutes') FROM schedule WHERE id=v.id) ELSE v.day END day,v.created,v.revision,v.deleted,
 CASE WHEN v.kind='task' THEN (SELECT due FROM tasks WHERE id=v.id) END due, CASE WHEN v.kind='priorities' THEN
 (SELECT json_object('slots',json_array(MAX(CASE WHEN slot=1 THEN task END),MAX(CASE WHEN slot=2 THEN task END),MAX(CASE WHEN slot=3 THEN task END))) FROM priority WHERE day=v.day)
 ELSE (SELECT data FROM today_payload WHERE id=v.id) END AS data
 FROM changes c JOIN today_version v ON v.id=c.record_id AND v.kind=c.resource AND v.revision=c.revision
 UNION ALL SELECT c.seq,f.id,'focus',f.day,f.created,f.revision,0,NULL,f.payload FROM changes c JOIN focus_session f ON c.resource='focus' AND c.record_id=f.id AND c.revision=f.revision UNION ALL ${healthRead} UNION ALL ${projectRead} UNION ALL ${activityRead}) UNION ALL ${financeRead} UNION ALL SELECT * FROM (${verifiedRevenueRead}) UNION ALL ${trainingRead}) AS synced`;
async function read(db: D1Database, after: number, ids?: string[]) {
  const q = ids
    ? db
        .prepare(latest + " WHERE id IN (SELECT value FROM json_each(?))")
        .bind(JSON.stringify(ids))
    : db.prepare(latest + " WHERE seq>? ORDER BY seq LIMIT 64").bind(after);
  const { results } = await q.all<{
    seq: number;
    due: string | null;
    data: string;
    deleted: number;
    kind: string;
  }>();
  const items = results.map(({ data, deleted, seq, due, ...v }) => {
    const value = JSON.parse(data ?? "{}");
    const fields = v.kind === "health" ? { entry: value } : value;
    if (v.kind === "task") {
      fields.urgent = !!fields.urgent;
      fields.completed = !!fields.completed;
    }
    return {
      ...v,
      ...fields,
      ...(due ? { due } : {}),
      ...(deleted ? { deleted: true } : {}),
    };
  });
  return {
    items,
    cursor: results.at(-1)?.seq ?? after,
    more: results.length === 64,
  };
}
export async function sharedMuseRead(
  db: D1Database,
  resource: "water" | "tasks" | "notes",
  day: string,
  limit: number,
) {
  const kind = { water: "water", tasks: "task", notes: "note" }[resource];
  const ids = (
    await db
      .prepare(
        "SELECT id FROM today_version WHERE kind=? AND day=? AND deleted=0 ORDER BY created,id LIMIT ?",
      )
      .bind(kind, day, limit)
      .all<{ id: string }>()
  ).results.map((x) => x.id);
  return ids.length
    ? (await read(db, 0, ids)).items.filter(
        (x) => x.kind === kind && x.day === day && !x.deleted,
      )
    : [];
}
export async function sync(
  req: Request,
  db: D1Database,
  url: URL,
  extras: D1PreparedStatement[] = [],
  actor = "owner",
  allowNutritionImports = false,
) {
  if (req.method === "GET") {
    const after = Number(url.searchParams.get("after") ?? 0);
    if (!Number.isSafeInteger(after) || after < 0)
      return json({ error: "cursor" }, 400);
    return json(await read(db, after));
  }
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (
    req.headers.get("Origin") !== url.origin ||
    req.headers.get("Content-Type") !== "application/json"
  )
    return json({ error: "origin" }, 403);
  if (+(req.headers.get("Content-Length") ?? 0) > 131072)
    return json({ error: "size" }, 413);
  const body = await req.text();
  if (new TextEncoder().encode(body).length > 131072)
    return json({ error: "size" }, 413);
  const input = command.safeParse(
    (() => {
      try {
        return JSON.parse(body);
      } catch {
        return null;
      }
    })(),
  );
  if (!input.success) return json({ error: "invalid" }, 400);
  const { id, items } = input.data;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(items)),
  );
  const nutrition = items.filter(isNutrition);
  if (nutrition.length) {
    const existing = await readNutritionRows(db);
    try {
      validateNutritionWrites(
        existing,
        nutrition,
        Date.now(),
        allowNutritionImports,
      );
    } catch (e) {
      return json(
        { error: "invalid_nutrition", message: (e as Error).message },
        400,
      );
    }
  }
  let trainingExpected: { id: string; revision: number }[] = [];
  const training = items.filter((x) => x.kind === "training");
  if (training.length) {
    const rows = await trainingRows(db, training);
    trainingExpected = [
      ...rows.map((r) => ({ id: r.id, revision: r.revision })),
      ...training
        .filter((x) => !rows.some((r) => r.id === x.id))
        .map((r) => ({ id: r.id, revision: 0 })),
    ];
    const stale = training.some(
      (x) =>
        (rows.find((r) => r.id === x.id)?.revision ?? 0) + 1 !== x.revision,
    );
    if (!stale)
      try {
        validateTrainingBatch(rows, training);
      } catch (e) {
        return json(
          {
            error: "training_review",
            message: String((e as Error).message),
            current: (
              await read(
                db,
                0,
                trainingExpected.map((r) => r.id),
              )
            ).items,
          },
          409,
        );
      }
  }
  try {
    await db.batch([
      db
        .prepare("INSERT INTO today_receipt VALUES(?,?,?)")
        .bind(id, new Uint8Array(digest).join("."), Date.now()),
      ...items.flatMap((x) => write(db, x)),
      ...(training.length
        ? [
            db
              .prepare("INSERT INTO training_precondition VALUES(?,?)")
              .bind(id, JSON.stringify(trainingExpected)),
            ...trainingWrites(db, training, id, actor),
            db
              .prepare("DELETE FROM training_precondition WHERE request_id=?")
              .bind(id),
          ]
        : []),
      ...extras,
    ]);
    return json({ id }, 201);
  } catch (error) {
    const receipt = await db
      .prepare("SELECT digest FROM today_receipt WHERE id=?")
      .bind(id)
      .first("digest");
    if (receipt)
      return receipt === new Uint8Array(digest).join(".")
        ? json({ id })
        : json({ error: "key_reuse" }, 409);
    if (/revision conflict|constraint failed/i.test(String(error)))
      return json(
        {
          error: "conflict",
          current: (
            await read(db, 0, [
              ...items.map((x) => x.id),
              ...(training.length ? trainingExpected.map((r) => r.id) : []),
              ...items.flatMap((x) =>
                x.kind === "finance" && x.entry.type === "settlement"
                  ? [x.entry.payment]
                  : [],
              ),
            ])
          ).items,
        },
        409,
      );
    throw error;
  }
}
export async function serve(
  req: Request,
  env: Env,
  verify: () => Promise<boolean> = async () => false,
) {
  try {
    if (!(await verify())) return json({ error: "owner_required" }, 401);
    const url = new URL(req.url);
    if (url.pathname === "/api/muse/settings")
      return ownerMuseSettings(req, env.DB);
    if (url.pathname === "/api/training/confirmations")
      return ownerTrainingConfirmations(req, env.DB);
    if (url.pathname === "/api/training/usage" && req.method === "GET") {
      const r = await env.DB.prepare(
        "SELECT COUNT(*) records,COUNT(DISTINCT session_id) sessions FROM training_record",
      ).all();
      return json({
        data: r.results,
        query: r.meta,
        limitations:
          "Query metadata only; account quota and Worker CPU require Cloudflare dashboard.",
      });
    }
    if (url.pathname === "/api/today") return await sync(req, env.DB, url);
    if (
      !exerciseAssets.has(url.pathname) &&
      ![
        "/",
        "/index.html",
        "/sw.js",
        "/today.js",
        "/store.js",
        "/local.css",
        "/sheets.js",
        "/device.js",
        "/app.webmanifest",
        "/sheets.css",
        "/studio/0.webp",
        "/studio/5.webp",
        "/studio/1.webp",
        "/studio/11.webp",
        "/studio/10.webp",
        "/studio/6.webp",
        "/studio/motion.bin",
        "/studio/3.webp",
        "/studio/7.webp",
        "/studio/engine.js",
        "/studio/9.webp",
        "/studio/12.webp",
        "/studio/15.webp",
        "/studio/8.webp",
        "/studio/14.webp",
        "/studio/2.webp",
        "/studio/form.bin",
        "/0.svg",
        "/land.svg",
        "/2.svg",
        "/1.svg",
        "/3.svg",
        "/wide.svg",
        "/coast.svg",
        "/narrow.svg",
        "/pages.js",
        "/muse-settings.js",
        "/health.js",
        "/nutrition.js",
        "/nutrition.css",
        "/nutrition-core.js",
        "/nutrition-data.js",
        "/training.js",
        "/training-core.js",
        "/training.css",
        "/projects.js",
        "/money.js",
        "/money.css",
        "/projects.css",
        "/health.css",
        "/planner.css",
        "/routes.css",
      ].includes(url.pathname)
    )
      return json({ error: "not_found" }, 404);
    const asset = await env.ASSETS.fetch(req);
    const headers = new Headers(asset.headers);
    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Frame-Options", "DENY");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
    );
    return new Response(asset.body, { status: asset.status, headers });
  } catch {
    return json({ error: "temporarily_unavailable" }, 503);
  }
}
export async function handle(req: Request, env: Env, ctx: ExecutionContext) {
  const url = new URL(req.url);
  if (url.pathname === connectivityPath)
    return connectivityRequest(req, env.DB, env.MUSE_CONNECTIVITY_CONFIG);
  if (hasConnectivityCredential(req)) return connectivityForbidden();
  if (url.pathname.startsWith("/api/muse/v1/")) {
    try {
      return await permanentMuse(req, env.DB);
    } catch {
      return json({ error: "unavailable" }, 503);
    }
  }
  if (hasPermanentCredential(req)) return connectivityForbidden();
  try {
    // Guarded tombstone: never serve the shell or retired credential setup code.
    if (url.pathname === "/settings/muse-credential-generator") {
      const retired = (error: string, status: number) =>
        Response.json(
          { error },
          {
            status,
            headers: {
              "Cache-Control": "private, no-store, max-age=0",
              "CDN-Cache-Control": "no-store",
              "Referrer-Policy": "no-referrer",
              "X-Content-Type-Options": "nosniff",
              "X-Frame-Options": "DENY",
              "Content-Security-Policy":
                "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'",
              ...(status === 405 ? { Allow: "GET" } : {}),
            },
          },
        );
      if (url.protocol !== "https:") return retired("https_required", 426);
      if (!(await signedIn(req, env.DB))) return retired("owner_required", 401);
      if (url.search) return retired("invalid_request", 400);
      if (req.method !== "GET") return retired("method_not_allowed", 405);
      return retired("setup_retired", 410);
    }
    if (url.pathname === "/api/muse/nutrition")
      return nutritionRequest(req, env.DB);
    if (url.pathname === "/api/muse/training")
      return await trainingAssistant(req, env.DB);
    if (url.pathname.startsWith("/auth/")) return await auth(req, env.DB);
    const script = url.pathname === "/device.js";
    const page = [
      "/",
      "/index.html",
      "/today",
      "/health",
      "/planner",
      "/projects",
      "/money",
      "/settings",
    ].includes(url.pathname);
    if (!script && (await signedIn(req, env.DB))) {
      const asset = page ? new Request(new URL("/index.html", url), req) : req;
      return serve(asset, env, async () => true);
    }
    if ((page || script) && req.method === "GET") {
      const asset = await env.ASSETS.fetch(
        new Request(new URL(script ? url.pathname : "/private.html", url)),
      );
      const headers = new Headers(asset.headers);
      headers.set("Cache-Control", "private, no-store");
      headers.set(
        "Content-Security-Policy",
        "default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; object-src 'none'",
      );
      return new Response(asset.body, { status: asset.status, headers });
    }
    return json({ error: "owner_required" }, 401);
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
export default { fetch: handle };
