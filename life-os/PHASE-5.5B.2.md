# Phase 5.5B.2 — Nutrition improvements

Branch: feature/nutrition-improvements, based on deployed main 469b6fe. Initial Git tree was clean; the verified Training release receipt from continuity commit 3b6315b was preserved as documentation-only commit 7c6a3cd. Retrospective Training, the model-only exercise viewer, existing infrastructure and Dots' deployment guards remain in place.

Scope: retrospective-friendly manual meals with optional nutrients, targets, categories, history/trends, reusable meals and shared Today/Fueling totals; source-aware import contracts and restricted Muse operation readiness. No account connection, production migration, manual deployment or main merge is permitted without the designated approval.

Initial verified findings: MyFitnessPal's official API homepage says new access requests are not being accepted. Its official export article says CSV data export requires Premium or Premium+. No purchase is proposed. Apple HealthKit defines energy/protein/carbohydrate/fat quantity types and optional food correlations; that does not prove MyFitnessPal writes complete meal objects. Device permissions, exact sample fields, Shortcuts exposure and transfer frequency require Phase 5.6 account/device testing.

Architecture proposal: extend the existing health_entry JSON payload and shared change stream, retaining legacy meal IDs/data. Unknown nutrient values remain null, genuine zero remains zero. Import contracts distinguish meal records from daily-total snapshots. A selected authoritative source/format is used for a day; competing sources/totals are never blindly added to meals. Import writes are disabled until a source-specific authorization adapter is approved. No SQL migration is currently required. Muse nutrition scopes will need an approved permission adapter in Phase 5.6; existing Training grants must never be reused as implicit nutrition permission.

Milestone 0 next: complete official documentation findings; implement and test the shared nutrition domain, calculations, normalization and import boundaries before connecting the Fueling UI. Main and production remain unchanged.
