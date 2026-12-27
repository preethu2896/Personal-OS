export const nutrientKeys = ["cal", "protein", "carbs", "fat"] as const;
export type Nutrient = (typeof nutrientKeys)[number];
export const nutrientLabels = {
  cal: "Calories",
  protein: "Protein",
  carbs: "Carbohydrates",
  fat: "Fats",
};
export function nutritionDay(at = Date.now(), zone = "Asia/Kolkata") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);
  const part = (k: string) => parts.find((x) => x.type === k)!.value;
  return part("year") + "-" + part("month") + "-" + part("day");
}
export type NutritionRow = {
  id: string;
  kind: string;
  day: string;
  created: number;
  revision: number;
  entry: any;
};
export const sourceLane = (e: any) =>
  !e.source || ["manual", "muse"].includes(e.source.kind)
    ? "manual"
    : e.source.kind + ":" + e.source.connectionId;
export function nutritionRows(rows: readonly unknown[]) {
  return (rows as NutritionRow[]).filter(
    (r) =>
      r.kind === "health" &&
      [
        "meal",
        "nutrition-total",
        "nutrition-target",
        "nutrition-source",
        "nutrition-sync",
        "meal-template",
      ].includes(r.entry?.type),
  );
}
export function nutritionSummary(
  input: readonly unknown[],
  day = nutritionDay(),
) {
  const all = nutritionRows(input),
    selected = all.find((r) => r.id === "health-nutrition-source")?.entry ?? {
      lane: "manual",
      format: "meals",
    },
    lane = selected.lane,
    format = selected.format;
  const records = all.filter((r) => r.day === day && !r.entry.deleted),
    meals = records.filter((r) => r.entry.type === "meal"),
    included = meals.filter((r) => sourceLane(r.entry) === lane),
    snapshots = records
      .filter(
        (r) =>
          r.entry.type === "nutrition-total" && sourceLane(r.entry) === lane,
      )
      .sort(
        (a, b) =>
          b.entry.source.receivedAt - a.entry.source.receivedAt ||
          b.created - a.created,
      );
  // Daily snapshots and meals are two alternative representations; never add them together.
  const used =
    format === "daily-total" ? (snapshots[0] ? [snapshots[0]] : []) : included;
  const totals = {} as Record<
    Nutrient,
    { value: number | null; known: number; missing: number; complete: boolean }
  >;
  for (const k of nutrientKeys) {
    const values = used
      .map((r) => r.entry[k])
      .filter((v) => typeof v === "number");
    totals[k] = {
      value: values.length
        ? Math.round(values.reduce((s, v) => s + v, 0) * 100) / 100
        : null,
      known: values.length,
      missing: used.length - values.length,
      complete: used.length > 0 && values.length === used.length,
    };
  }
  const target =
      all.find((r) => r.id === "health-nutrition-target")?.entry ?? {},
    sync = all.find(
      (r) => r.entry.type === "nutrition-sync" && r.entry.lane === lane,
    )?.entry;
  const lanes = [
    ...new Set(
      all
        .filter(
          (r) =>
            ["meal", "nutrition-total"].includes(r.entry.type) &&
            !r.entry.deleted,
        )
        .map((r) => sourceLane(r.entry)),
    ),
  ];
  if (!lanes.includes("manual")) lanes.unshift("manual");
  return {
    day,
    lane,
    format,
    totals,
    targets: Object.fromEntries(
      nutrientKeys.map((k) => [
        k,
        typeof target[k] === "number" ? target[k] : null,
      ]),
    ) as Record<Nutrient, number | null>,
    meals,
    included: format === "meals" ? included : [],
    used,
    excluded: records.filter(
      (r) =>
        ["meal", "nutrition-total"].includes(r.entry.type) &&
        !used.some((u) => u.id === r.id),
    ),
    hasData: used.length > 0,
    lanes,
    lastSync: sync?.lastSuccessfulAt ?? null,
    syncStatus: sync?.status ?? "not-configured",
    categories: ["Breakfast", "Lunch", "Dinner", "Snacks", "Uncategorised"],
    sourceLabel: lane === "manual" ? "Manual / assistant" : lane.split(":")[0],
    hasEstimates: used.some((r) => r.entry.source?.quality === "ai-estimate"),
  };
}
export function nutritionWeek(
  records: readonly unknown[],
  day = nutritionDay(),
) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(day + "T12:00Z");
    d.setUTCDate(d.getUTCDate() - 6 + i);
    return nutritionSummary(records, d.toISOString().slice(0, 10));
  });
}
