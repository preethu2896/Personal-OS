import { test } from "node:test";
import assert from "node:assert/strict";
import {
  nutritionSummary,
  nutritionWeek,
  planNutritionOperation as plan,
  planNutritionImport,
  validateNutritionWrites,
  type NutritionAccess,
} from "../src/nutrition-domain.ts";
const access: NutritionAccess = {
    actor: "owner",
    permissions: [
      "nutrition.read",
      "nutrition.write",
      "nutrition.targets.write",
    ],
  },
  now = Date.parse("2026-06-02T12:00Z");
const meal = (data: any = {}) => ({
  action: "meal.save",
  day: "2026-06-02",
  meal: {
    name: "Fixture meal",
    cal: null,
    protein: null,
    carbs: null,
    fat: null,
    notes: "",
    ...data,
  },
});
const importer: NutritionAccess = {
  actor: "importer",
  permissions: ["nutrition.import.write"],
  authorizedSources: ["apple-health:primary"],
};
const sample = (data: any = {}) => ({
  provider: "apple-health",
  connectionId: "primary",
  format: "daily-total",
  externalId: "daily:2026-06-02",
  day: "2026-06-02",
  timeZone: "Asia/Kolkata",
  occurredAt: null,
  upstreamUpdatedAt: "2026-06-02T10:00:00Z",
  sourceBundleId: "com.example.fixture",
  name: null,
  category: "Uncategorised",
  nutrients: [
    { nutrient: "cal", value: 418.4, unit: "kJ" },
    { nutrient: "protein", value: 12000, unit: "mg" },
  ],
  ...data,
});
test("legacy records preserved; unknown nutrients, genuine zero, partial totals and targets are distinct", () => {
  const old = {
      kind: "health",
      id: crypto.randomUUID(),
      day: "2026-06-02",
      created: 1,
      revision: 1,
      entry: {
        type: "meal",
        name: "Old meal",
        cal: 250,
        protein: 12,
        notes: "",
      },
    },
    before = structuredClone(old);
  let s = nutritionSummary([old], "2026-06-02");
  assert.equal(s.totals.cal.value, 250);
  assert.equal(s.totals.carbs.value, null);
  assert.equal(s.targets.protein, null);
  const rows = plan(
    [old],
    meal({ name: "Zero protein recorded", cal: null, protein: 0 }),
    access,
    now,
  );
  s = nutritionSummary([old, ...rows], "2026-06-02");
  assert.equal(s.totals.protein.value, 12);
  assert.equal(s.totals.cal.value, 250);
  assert.equal(s.totals.cal.complete, false);
  assert.equal(s.totals.cal.missing, 1);
  assert.deepEqual(old, before);
  assert.equal(nutritionSummary(rows, "2026-06-02").totals.protein.value, 0);
  assert.equal(nutritionSummary([], "2026-06-02").totals.cal.value, null);
  assert.equal(nutritionWeek([old], "2026-06-02").length, 7);
});
test("manual optional fields, dates, revisions, deletion and independent target authorization", () => {
  const rows = plan([], meal({ cal: 400, protein: 20 }), access, now);
  const r = rows[0]!;
  assert.equal(r.revision, 0);
  assert.throws(
    () =>
      plan(
        rows,
        {
          action: "targets.set",
          cal: 2200,
          protein: 140,
          carbs: null,
          fat: null,
          confirm: true,
        },
        { actor: "muse", permissions: ["nutrition.write"] },
        now,
      ),
    /permission/,
  );
  const target = plan(
    rows,
    {
      action: "targets.set",
      cal: 2200,
      protein: 140,
      carbs: null,
      fat: null,
      confirm: true,
    },
    access,
    now,
  );
  assert.equal(
    nutritionSummary([...rows, ...target], "2026-06-02").targets.protein,
    140,
  );
  const deleted = plan(
    rows,
    { action: "meal.delete", id: r.id, confirm: true },
    access,
    now,
  );
  assert.equal(nutritionSummary(deleted, "2026-06-02").hasData, false);
  assert.throws(
    () =>
      plan(
        [],
        meal({ occurredAt: "2026-06-02T23:30:00Z", timeZone: "Asia/Kolkata" }),
        access,
        now,
      ),
    /date/,
  );
  assert.throws(() => plan([], meal({ protein: -1 }), access, now));
  assert.throws(
    () => plan([], meal(), { actor: "muse", permissions: [] }, now),
    /permission/,
  );
});
test("authorized import normalization, stable identity, replay, correction ordering and source selection prevent double counting", async () => {
  const rows = await planNutritionImport([], sample(), importer, now);
  assert.equal(rows[0]!.entry.cal, 100);
  assert.equal(rows[0]!.entry.protein, 12);
  assert.equal(
    (await planNutritionImport(rows, sample(), importer, now + 1000)).length,
    0,
  );
  assert.equal(nutritionSummary(rows, "2026-06-02").hasData, false);
  const chosen = plan(
    rows,
    {
      action: "source.select",
      lane: "apple-health:primary",
      format: "daily-total",
      confirm: true,
    },
    access,
    now,
  );
  const manual = plan(rows, meal({ cal: 500 }), access, now);
  const s = nutritionSummary([...rows, ...manual, ...chosen], "2026-06-02");
  assert.equal(s.totals.cal.value, 100);
  assert.equal(s.excluded.length, 1);
  assert.equal(s.included.length, 0);
  assert.equal(
    (
      await planNutritionImport(
        rows,
        sample({ upstreamUpdatedAt: "2026-06-01T10:00:00Z" }),
        importer,
        now,
      )
    ).length,
    0,
  );
  await assert.rejects(
    () => planNutritionImport(rows, sample(), access, now),
    /permission/,
  );
  await assert.rejects(
    () =>
      planNutritionImport(
        rows,
        sample({ connectionId: "other" }),
        importer,
        now,
      ),
    /authorized/,
  );
  assert.throws(() => validateNutritionWrites([], rows, now), /adapter/);
  await assert.rejects(
    () =>
      planNutritionImport(
        [],
        sample({
          nutrients: [{ nutrient: "protein", value: 12, unit: "kcal" }],
        }),
        importer,
        now,
      ),
    /unit/,
  );
});
test("Muse estimates are labelled, not converted into verified imports; templates create no personal intake", () => {
  const r = plan(
    [],
    { ...meal({ cal: 400 }), estimate: false },
    { actor: "muse", permissions: ["nutrition.write"] },
    now,
  );
  assert.equal(r[0]!.entry.source.quality, "recorded");
  assert.throws(
    () =>
      plan(
        [],
        meal({ cal: 400 }),
        { actor: "muse", permissions: ["nutrition.write"] },
        now,
      ),
    /explicitly/,
  );
  const est = plan(
    [],
    { ...meal({ cal: 450 }), estimate: true },
    { actor: "muse", permissions: ["nutrition.write"] },
    now,
  );
  assert.equal(nutritionSummary(est, "2026-06-02").hasEstimates, true);
  const t = plan(
    [],
    {
      action: "template.save",
      template: {
        name: "Fixture recipe",
        cal: 200,
        protein: null,
        carbs: null,
        fat: null,
        quantity: 1,
        serving: "bowl",
        notes: "",
      },
    },
    access,
    now,
  );
  assert.equal(nutritionSummary(t, "2026-06-02").hasData, false);
});
test("time zones, imported corrections and estimated reusable references retain provenance", async () => {
  const nearMidnight = Date.parse("2026-06-01T12:30:00Z"),
    kiritimati = {
      ...meal({ cal: 100 }),
      day: "2026-06-02",
      meal: {
        ...meal({ cal: 100 }).meal,
        occurredAt: "2026-06-02T01:00:00+14:00",
        timeZone: "Pacific/Kiritimati",
      },
    };
  const rows = plan([], kiritimati, access, nearMidnight);
  assert.equal(rows[0]!.day, "2026-06-02");
  const imported = await planNutritionImport([], sample(), importer, now);
  const correction = await planNutritionImport(
    imported,
    sample({
      upstreamUpdatedAt: "2026-06-02T11:00:00Z",
      nutrients: [{ nutrient: "cal", value: 500, unit: "kcal" }],
    }),
    importer,
    now + 1000,
  );
  assert.equal(correction[0]!.id, imported[0]!.id);
  assert.equal(correction[0]!.entry.cal, 500);
  await assert.rejects(
    () =>
      planNutritionImport(
        imported,
        sample({ nutrients: [{ nutrient: "cal", value: 500, unit: "kcal" }] }),
        importer,
        now,
      ),
    /newer/,
  );
  const templates = plan(
    [],
    {
      action: "template.save",
      template: {
        name: "Owner estimate",
        estimated: true,
        cal: 100,
        protein: null,
        carbs: null,
        fat: null,
        quantity: 1,
        serving: "bowl",
        notes: "",
      },
    },
    access,
    now,
  );
  assert.equal(templates[0]!.entry.estimated, true);
  assert.equal(
    nutritionSummary(templates, "2026-06-02").totals.cal.value,
    null,
  );
});
