// Shared presentation for Today, Health and Windows. Only pass an Apple reading
// from the selected time zone. Manual readings are displayed separately.
export function stepsForDay(
  day: string,
  latest?: { day: string; total: number; synced_ms: number },
  offline = false,
) {
  return {
    value:
      latest?.day === day
        ? latest.total.toLocaleString("en-IN")
        : "Unavailable",
    lastSync: latest?.synced_ms ?? "Never synced",
    stale: Boolean(offline && latest?.day === day),
  };
}
export const initialState = {
  training: "Paused",
  waterTargetMl: 2500,
  skincare: [],
  priorities: [],
  projectRevenue: null,
  muse: "Not configured",
  appleHealth: "Not connected",
  gmail: { personal: "Not connected", korvio: "Not connected" },
  calendar: "Not connected",
  dodo: "Not connected",
} as const;

// Internal qualification projection. No provider permission or route is enabled.
export function stepStatus(
  day: string,
  reading:
    | { day: string; total: number; measured_ms: number; synced_ms: number }
    | undefined,
  now: number,
  state: "pending" | "error" | "available",
) {
  const current = reading?.day === day ? reading : undefined;
  const status =
    state !== "available"
      ? state
      : !current
        ? "unavailable"
        : now - current.measured_ms > 30 * 60000
          ? "stale"
          : "connected";
  return {
    status,
    lastSync: reading?.synced_ms ?? null,
    total: current?.total ?? null,
    source: current ? "Apple Health" : null,
  };
}
