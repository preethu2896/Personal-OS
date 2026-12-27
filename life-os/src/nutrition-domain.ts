import { z } from "zod";
import {
  nutritionDay,
  nutritionRows,
  sourceLane,
  type NutritionRow,
  nutrientKeys,
} from "./nutrition-summary.ts";
export * from "./nutrition-summary.ts";
const nullable = (max: number) =>
    z.number().finite().min(0).max(max).nullable(),
  values = {
    cal: nullable(50000),
    protein: nullable(5000),
    carbs: nullable(10000),
    fat: nullable(5000),
  },
  notes = z.string().max(1000),
  name = z.string().trim().min(1).max(100),
  zone = z
    .string()
    .max(80)
    .refine((s) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: s });
        return true;
      } catch {
        return false;
      }
    }),
  stamp = z.int().nonnegative();
export const nutritionSource = z
  .strictObject({
    kind: z.enum([
      "manual",
      "muse",
      "myfitnesspal",
      "apple-health",
      "shortcut",
      "csv",
    ]),
    quality: z.enum(["recorded", "imported", "ai-estimate"]),
    connectionId: z
      .string()
      .regex(/^[a-zA-Z0-9_-]{1,80}$/)
      .nullable(),
    externalId: z.string().min(1).max(300).nullable(),
    receivedAt: stamp.nullable(),
    upstreamUpdatedAt: z.iso.datetime({ offset: true }).nullable(),
    sourceBundleId: z.string().max(150).nullable(),
  })
  .refine((s) =>
    ["manual", "muse"].includes(s.kind)
      ? s.connectionId === null &&
        s.externalId === null &&
        s.quality !== "imported"
      : !!s.connectionId &&
        !!s.externalId &&
        s.receivedAt !== null &&
        s.quality === "imported",
  );
export const mealEntry = z.strictObject({
  type: z.literal("meal"),
  name,
  cal: nullable(50000).optional(),
  protein: nullable(5000).optional(),
  carbs: nullable(10000).optional(),
  fat: nullable(5000).optional(),
  notes,
  quantity: z.number().positive().max(100000).nullable().optional(),
  serving: z.string().max(120).optional(),
  category: z
    .enum(["Breakfast", "Lunch", "Dinner", "Snacks", "Uncategorised"])
    .optional(),
  occurredAt: z.iso.datetime({ offset: true }).nullable().optional(),
  timeZone: zone.optional(),
  source: nutritionSource.optional(),
  deleted: z.boolean().optional(),
});
const targetEntry = z.strictObject({
    type: z.literal("nutrition-target"),
    ...values,
  }),
  sourceEntry = z.strictObject({
    type: z.literal("nutrition-source"),
    lane: z.string().max(180),
    format: z.enum(["meals", "daily-total"]),
  }),
  totalEntry = z.strictObject({
    type: z.literal("nutrition-total"),
    ...values,
    source: nutritionSource,
    timeZone: zone,
    deleted: z.boolean(),
  }),
  templateEntry = z.strictObject({
    type: z.literal("meal-template"),
    estimated: z.boolean().optional(),
    name,
    ...values,
    quantity: z.number().positive().max(100000).nullable(),
    serving: z.string().max(120),
    notes,
    deleted: z.boolean(),
  }),
  syncEntry = z.strictObject({
    type: z.literal("nutrition-sync"),
    lane: z.string().max(180),
    status: z.enum(["success", "error", "awaiting-review", "not-configured"]),
    lastSuccessfulAt: stamp.nullable(),
    error: z.string().max(200),
  });
export const nutritionOtherEntries = [
  targetEntry,
  sourceEntry,
  totalEntry,
  templateEntry,
  syncEntry,
] as const;
export const isNutrition = (r: any) =>
  r.kind === "health" &&
  [
    "meal",
    "nutrition-total",
    "nutrition-target",
    "nutrition-source",
    "nutrition-sync",
    "meal-template",
  ].includes(r.entry?.type);
const manual = {
  kind: "manual" as const,
  quality: "recorded" as const,
  connectionId: null,
  externalId: null,
  receivedAt: null,
  upstreamUpdatedAt: null,
  sourceBundleId: null,
};
export const nutritionOperation = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("meal.save"),
    id: z.uuid().optional(),
    day: z.iso.date(),
    meal: mealEntry.omit({ type: true, source: true, deleted: true }),
    estimate: z.boolean().optional(),
  }),
  z.strictObject({
    action: z.literal("meal.delete"),
    id: z.uuid(),
    confirm: z.literal(true),
  }),
  z.strictObject({
    action: z.literal("targets.set"),
    ...values,
    confirm: z.literal(true),
  }),
  z.strictObject({
    action: z.literal("source.select"),
    lane: z.string().max(180),
    format: z.enum(["meals", "daily-total"]),
    confirm: z.literal(true),
  }),
  z.strictObject({
    action: z.literal("template.save"),
    id: z.uuid().optional(),
    template: templateEntry.omit({ type: true, deleted: true }),
  }),
  z.strictObject({
    action: z.literal("template.delete"),
    id: z.uuid(),
    confirm: z.literal(true),
  }),
]);
export type NutritionAccess = {
  actor: "owner" | "muse" | "importer";
  permissions: readonly string[];
  authorizedSources?: readonly string[];
};
const demand = (access: NutritionAccess | undefined, permission: string) => {
  if (!access?.permissions.includes(permission))
    throw Error("Nutrition permission denied.");
};
export function planNutritionOperation(
  input: readonly unknown[],
  raw: unknown,
  access: NutritionAccess,
  now = Date.now(),
): NutritionRow[] {
  const op = nutritionOperation.parse(raw);
  demand(
    access,
    op.action === "targets.set" ? "nutrition.targets.write" : "nutrition.write",
  );
  if (
    access.actor === "muse" &&
    op.action === "meal.save" &&
    op.estimate === undefined
  )
    throw Error(
      "Muse must explicitly identify recorded or estimated nutrient values.",
    );
  const rows = nutritionRows(input),
    get = (id: string) => {
      const r = rows.find((x) => x.id === id);
      if (!r) throw Error("Nutrition record not found.");
      return r;
    },
    make = (id: string, entry: any, day = nutritionDay(now)) => {
      const old = rows.find((r) => r.id === id);
      return {
        id,
        kind: "health",
        day,
        created: old?.created ?? now,
        revision: old?.revision ?? 0,
        entry,
        confirmed: true,
      };
    };
  let result: ReturnType<typeof make>[] = [];
  if (op.action === "meal.save") {
    const old = op.id ? rows.find((r) => r.id === op.id) : null;
    if (old && old.entry.type !== "meal")
      throw Error("Record type cannot change.");
    if (old && sourceLane(old.entry) !== "manual")
      throw Error(
        "Imported values cannot be overwritten manually. Choose manual totals and log a reviewed correction.",
      );
    result = [
      make(
        op.id ?? crypto.randomUUID(),
        {
          type: "meal",
          cal: null,
          protein: null,
          carbs: null,
          fat: null,
          ...(old?.entry ?? {}),
          ...op.meal,
          source: {
            ...manual,
            kind: access.actor === "muse" ? "muse" : "manual",
            quality:
              op.estimate === undefined
                ? (old?.entry.source?.quality ?? "recorded")
                : op.estimate
                  ? "ai-estimate"
                  : "recorded",
          },
          deleted: false,
        },
        op.day,
      ),
    ];
  }
  if (op.action === "meal.delete") {
    const r = get(op.id);
    if (r.entry.type !== "meal") throw Error("Meal not found.");
    result = [make(r.id, { ...r.entry, deleted: true }, r.day)];
  }
  if (op.action === "targets.set")
    result = [
      make("health-nutrition-target", {
        type: "nutrition-target",
        ...Object.fromEntries(nutrientKeys.map((k) => [k, op[k]])),
      }),
    ];
  if (op.action === "source.select") {
    if (
      op.lane !== "manual" &&
      !rows.some((r) => sourceLane(r.entry) === op.lane)
    )
      throw Error("No records are available from this source.");
    result = [
      make("health-nutrition-source", {
        type: "nutrition-source",
        lane: op.lane,
        format: op.format,
      }),
    ];
  }
  if (op.action === "template.save") {
    if (
      op.id &&
      rows.some((r) => r.id === op.id) &&
      get(op.id).entry.type !== "meal-template"
    )
      throw Error("Template not found.");
    result = [
      make(op.id ?? crypto.randomUUID(), {
        type: "meal-template",
        ...op.template,
        deleted: false,
      }),
    ];
  }
  if (op.action === "template.delete") {
    const r = get(op.id);
    if (r.entry.type !== "meal-template") throw Error("Template not found.");
    result = [make(r.id, { ...r.entry, deleted: true })];
  }
  validateNutritionWrites(input, result, now);
  return result;
}
export function validateNutritionWrites(
  input: readonly unknown[],
  items: any[],
  now = Date.now(),
  allowImports = false,
) {
  const rows = nutritionRows(input);
  for (const r of items) {
    if (!isNutrition(r)) continue;
    const e = r.entry,
      old = rows.find((x) => x.id === r.id),
      s = e.source;
    if (old && old.entry.type !== e.type)
      throw Error("Nutrition record type cannot change.");
    if (r.day > nutritionDay(now, e.timeZone ?? "Asia/Kolkata"))
      throw Error("Nutrition date cannot be in the future.");
    if (
      e.occurredAt &&
      (Date.parse(e.occurredAt) > now + 60000 ||
        nutritionDay(Date.parse(e.occurredAt), e.timeZone ?? "Asia/Kolkata") !==
          r.day)
    )
      throw Error("Meal date and time zone do not match.");
    if (
      ["nutrition-target", "nutrition-source"].includes(e.type) ||
      (e.deleted && !old?.entry.deleted)
    ) {
      if (!r.confirmed) throw Error("Confirm this nutrition change.");
    }
    if (
      ((s && !["manual", "muse"].includes(s.kind)) ||
        (old?.entry.source && sourceLane(old.entry) !== "manual")) &&
      !allowImports
    ) {
      if (
        !old ||
        JSON.stringify({ ...e, deleted: false }) !==
          JSON.stringify({ ...old.entry, deleted: false })
      )
        throw Error("An authorized source adapter is required for imports.");
    }
    if (e.type === "nutrition-sync" && !allowImports)
      throw Error(
        "Sync status is written only by an authorized source adapter.",
      );
    if (old?.entry.deleted && !e.deleted)
      throw Error(
        "A removed record cannot be restored by an automatic update.",
      );
  }
}
const importInput = z
  .strictObject({
    provider: z.enum(["myfitnesspal", "apple-health", "shortcut", "csv"]),
    connectionId: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
    format: z.enum(["meal", "daily-total"]),
    externalId: z.string().min(1).max(300),
    day: z.iso.date(),
    timeZone: zone,
    occurredAt: z.iso.datetime({ offset: true }).nullable(),
    upstreamUpdatedAt: z.iso.datetime({ offset: true }).nullable(),
    sourceBundleId: z.string().max(150).nullable(),
    name: name.nullable(),
    category: z.enum([
      "Breakfast",
      "Lunch",
      "Dinner",
      "Snacks",
      "Uncategorised",
    ]),
    nutrients: z
      .array(
        z.strictObject({
          nutrient: z.enum(nutrientKeys),
          value: z.number().finite().nonnegative(),
          unit: z.enum(["kcal", "kJ", "g", "mg", "kg"]),
        }),
      )
      .max(4),
  })
  .refine(
    (x) =>
      new Set(x.nutrients.map((n) => n.nutrient)).size === x.nutrients.length &&
      x.nutrients.length > 0 &&
      (x.format === "daily-total" || !!x.name),
  );
export async function planNutritionImport(
  input: readonly unknown[],
  raw: unknown,
  access: NutritionAccess,
  now = Date.now(),
) {
  demand(access, "nutrition.import.write");
  const x = importInput.parse(raw),
    lane = x.provider + ":" + x.connectionId;
  if (access.actor !== "importer" || !access.authorizedSources?.includes(lane))
    throw Error("Source not authorized.");
  const v: any = { cal: null, protein: null, carbs: null, fat: null };
  for (const n of x.nutrients) {
    if (
      (n.nutrient === "cal" && !["kcal", "kJ"].includes(n.unit)) ||
      (n.nutrient !== "cal" && !["g", "mg", "kg"].includes(n.unit))
    )
      throw Error("Incompatible nutrient unit.");
    v[n.nutrient] =
      Math.round(
        n.value *
          (n.unit === "kJ"
            ? 1 / 4.184
            : n.unit === "mg"
              ? 0.001
              : n.unit === "kg"
                ? 1000
                : 1) *
          1000000,
      ) / 1000000;
  }
  const identity = JSON.stringify([
    x.provider,
    x.connectionId,
    x.format,
    x.externalId,
  ]);
  const b = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity)),
  ).slice(0, 16);
  b[6] = (b[6]! & 15) | 128;
  b[8] = (b[8]! & 63) | 128;
  const h = [...b].map((n) => n.toString(16).padStart(2, "0")).join(""),
    id = [
      h.slice(0, 8),
      h.slice(8, 12),
      h.slice(12, 16),
      h.slice(16, 20),
      h.slice(20),
    ].join("-");
  const old = nutritionRows(input).find((r) => r.id === id);
  const source = {
    kind: x.provider,
    quality: "imported",
    connectionId: x.connectionId,
    externalId: x.externalId,
    receivedAt: old?.entry.source.receivedAt ?? now,
    upstreamUpdatedAt: x.upstreamUpdatedAt,
    sourceBundleId: x.sourceBundleId,
  };
  const entry =
    x.format === "meal"
      ? mealEntry.parse({
          type: "meal",
          name: x.name,
          ...v,
          notes: "",
          quantity: null,
          serving: "",
          category: x.category,
          occurredAt: x.occurredAt,
          timeZone: x.timeZone,
          source,
          deleted: old?.entry.deleted ?? false,
        })
      : totalEntry.parse({
          type: "nutrition-total",
          ...v,
          timeZone: x.timeZone,
          source,
          deleted: old?.entry.deleted ?? false,
        });
  if (old) {
    if (sourceLane(old.entry) !== lane)
      throw Error("Source identity conflict.");
    if (
      old.entry.source.upstreamUpdatedAt &&
      (!x.upstreamUpdatedAt ||
        Date.parse(x.upstreamUpdatedAt) <
          Date.parse(old.entry.source.upstreamUpdatedAt))
    )
      return [];
    if (
      old.day === x.day &&
      JSON.stringify(entry) === JSON.stringify(old.entry)
    )
      return [];
    if (
      !x.upstreamUpdatedAt ||
      x.upstreamUpdatedAt === old.entry.source.upstreamUpdatedAt
    )
      throw Error(
        "Changed import needs a newer source update timestamp; review required.",
      );
    entry.source!.receivedAt = now;
  }
  const row = {
    id,
    kind: "health",
    day: x.day,
    created: old?.created ?? now,
    revision: old?.revision ?? 0,
    entry,
  };
  validateNutritionWrites(input, [row], now, true);
  return [row];
}
export function authorizeNutritionRead(access: NutritionAccess) {
  demand(access, "nutrition.read");
}
