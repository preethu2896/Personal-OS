import {
  mealEntry,
  nutritionOtherEntries,
  nutritionDay,
} from "./nutrition-domain.ts";
import { z } from "zod";
import type { D1Database } from "@cloudflare/workers-types";
const name = z.string().trim().min(1).max(100),
  number = (max: number) => z.number().min(0).max(max),
  int = (max: number) => z.int().positive().max(max);
const cm = z.number().positive().max(400).optional();
const entry = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("sleep"),
    bed: z.int().positive(),
    wake: z.int().positive(),
  }),
  z.strictObject({
    type: z.literal("steps"),
    total: z.int().min(0).max(999999),
  }),
  z.strictObject({ type: z.literal("target"), ml: int(20000) }),
  z.strictObject({
    type: z.literal("body"),
    Weight: z.number().positive().max(700).optional(),
    Height: cm,
    Chest: cm,
    Waist: cm,
    Hips: cm,
    "Upper arm": cm,
    Thigh: cm,
  }),
  mealEntry,
  ...nutritionOtherEntries,
  z.strictObject({ type: z.literal("training"), paused: z.boolean() }),
  z.strictObject({
    type: z.literal("workout"),
    name,
    group: int(19),
    sets: int(500),
    reps: int(10000),
    load: number(2000),
  }),
  z.strictObject({ type: z.enum(["plan", "exercise"]), name }),
  z.strictObject({
    type: z.literal("routine"),
    name,
    period: z.enum(["AM", "PM"]),
    active: z.boolean(),
  }),
  z.strictObject({
    type: z.literal("check"),
    routine: z.uuid(),
    done: z.boolean(),
    name,
    period: z.enum(["AM", "PM"]),
  }),
  z.strictObject({
    type: z.literal("product"),
    name,
    list: z.enum(["Owned", "To buy"]),
  }),
  z.strictObject({ type: z.literal("wash"), next: z.iso.date() }),
  z.strictObject({
    type: z.literal("hair"),
    items: z
      .array(z.int().min(0).max(3))
      .min(1)
      .max(4)
      .refine((a) => new Set(a).size === a.length),
  }),
]);
const localDay = (ms: number) =>
  new Date(ms + 19800000).toISOString().slice(0, 10);
export const health = z
  .strictObject({
    id: z.string().max(100),
    kind: z.literal("health"),
    created: z.int().nonnegative(),
    revision: z.int().positive(),
    day: z.iso.date(),
    entry,
    confirmed: z.literal(true).optional(),
  })
  .refine(({ id, day, entry: e }) => {
    if (
      day >
      nutritionDay(
        Date.now(),
        "timeZone" in e ? (e.timeZone ?? "Asia/Kolkata") : "Asia/Kolkata",
      )
    )
      return false;
    if (
      e.type === "sleep" &&
      (!(e.bed < e.wake) ||
        e.wake > Date.now() + 60000 ||
        localDay(e.wake) !== day ||
        e.bed % 60000 ||
        e.wake % 60000)
    )
      return false;
    if (e.type === "body" && Object.keys(e).length === 1) return false;
    switch (e.type) {
      case "nutrition-target":
      case "nutrition-source":
        return id === "health-" + e.type;
      case "nutrition-sync":
        return id.startsWith("nutrition-sync-");
      case "steps":
      case "body":
      case "hair":
        return id === e.type + "-" + day;
      case "target":
      case "training":
      case "wash":
        return id === "health-" + e.type;
      case "check":
        return id === "check-" + day + "-" + e.routine;
      default:
        return z.uuid().safeParse(id).success;
    }
  });
export function healthWrites(db: D1Database, x: z.infer<typeof health>) {
  const { id, day, revision, created, entry: e } = x;
  const payload = ["steps", "sleep", "target"].includes(e.type) ? {} : e;
  const statements = [
    db
      .prepare(
        `INSERT INTO health_entry(id,day,created,revision,type,payload)
 VALUES(?,?,?,CASE WHEN ?=1 OR EXISTS(SELECT 1 FROM health_entry WHERE id=?) THEN ? ELSE 0 END,?,?)
 ON CONFLICT(id) DO UPDATE SET day=excluded.day,payload=excluded.payload,
 revision=CASE WHEN excluded.revision=health_entry.revision+1 AND excluded.type=health_entry.type AND excluded.created=health_entry.created THEN excluded.revision ELSE 0 END`,
      )
      .bind(
        id,
        day,
        created,
        revision,
        id,
        revision,
        e.type,
        JSON.stringify(payload),
      ),
  ];
  if (e.type === "steps")
    statements.push(
      db
        .prepare(
          `INSERT INTO steps VALUES(?,'Asia/Kolkata','manual',?,?,NULL)
 ON CONFLICT(day,zone,source) DO UPDATE SET total=excluded.total,measured_ms=excluded.measured_ms`,
        )
        .bind(day, e.total, Date.now()),
    );
  if (e.type === "sleep")
    statements.push(
      db
        .prepare(
          "INSERT INTO sleep VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET start_ms=excluded.start_ms,end_ms=excluded.end_ms",
        )
        .bind(id, e.bed, e.wake),
    );
  if (e.type === "target")
    statements.push(
      db.prepare("UPDATE owner SET water_target_ml=? WHERE id=1").bind(e.ml),
    );
  statements.push(
    db
      .prepare(
        "INSERT INTO changes(resource,record_id,revision,deleted) VALUES('health',?,?,0)",
      )
      .bind(id, revision),
  );
  return statements;
}
export const healthRead = `SELECT c.seq,h.id,'health',h.day,h.created,h.revision,0,NULL,
 CASE h.type WHEN 'sleep' THEN (SELECT json_object('type','sleep','bed',start_ms,'wake',end_ms) FROM sleep WHERE id=h.id)
 WHEN 'steps' THEN (SELECT json_object('type','steps','total',total) FROM steps WHERE day=h.day AND zone='Asia/Kolkata' AND source='manual')
 WHEN 'target' THEN (SELECT json_object('type','target','ml',water_target_ml) FROM owner WHERE id=1)
 ELSE h.payload END FROM changes c JOIN health_entry h ON c.resource='health' AND c.record_id=h.id AND c.revision=h.revision`;
