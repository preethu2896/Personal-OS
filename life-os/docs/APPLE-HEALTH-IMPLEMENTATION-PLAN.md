# Next consolidated milestone — Muse-first Apple Health synchronization

**Approved for qualification and safe groundwork.** Production ingestion remains gated on actual Muse capability, scoped consent and migration review.

## Objective and scope

Automatically show actual ordinary daily iPhone steps in Today and Health, including indoor walking while carrying the phone, without a workout session or GPS/location permission. Reuse the owner's existing Apple Health connection inside Muse and Phase 5.6.1B persistent Life OS authorization; no additional hourly credential setup. This is not achieved merely by connecting Muse or by manual logging.

Recommended scope: qualify the actual Muse source capabilities, implement the authorized steps ingestion/dedup/projection/status path, configure only technically supported automation, and verify foreground/background/offline/midnight behavior in one milestone. Sleep/weight/workout/active-energy/nutrition fields may be inspected for capability metadata/provenance with owner consent, but are not automatically imported or enabled as part of the first steps delivery. Gmail/Calendar/Dodo remain separate scope.

## Evidence gate before assuming automation

Use the existing Muse connection to identify available step-total fields, date/timezone, source/measurement timestamps, source IDs/corrections, authorized history and supported cloud/background automation. Keep actual health values on the owner's device/Life OS; no health dumps/screenshots in chat or logs. Verify exact returned field shapes with isolated examples and owner-private comparisons, not a marketing claim or a generated summary.

A standard PWA cannot call HealthKit. Muse may depend on its iOS app/Health bridge refreshing data; cloud scheduling cannot force iOS to release unavailable protected health data. Confirm behavior with Muse open/closed, phone locked, indoor walking, no workout/GPS, low-power mode and connectivity loss. Proposed freshness target is 15–30 minutes when source data is available, **a target to measure, not a guarantee**. Observe at least one ordinary full day including a midnight boundary before calling background synchronization reliable.

If Muse cannot supply dependable automatic steps, stop that claim and present a supported direct alternative with real installation/background/security/cost limitations before implementation. No paid Apple Developer membership for initial launch, native iPhone widgets, unapproved app/hosting service, token in a plaintext Shortcut, private API or scraping. Manual logging is not the promised replacement for automatic synchronization.

## Authorization and ingestion

Extend the same persistent principal with an explicit Apple Health/steps source-import permission controlled only in Settings. Existing water/tasks/notes grants must not authorize health imports. No new Vault key needed unless the owner rotates it. Muse cannot self-grant or claim any provider permission is enabled.

Add a strict source-ingestion operation, not a generic arbitrary health-record write. Validate integer totals (including genuine zero), local date/timezone, source key, measuredAt/source freshness, source revision where available and bounded historical window. Mark provenance as Muse-reported Apple Health until direct field/accuracy evidence establishes the appropriate label; do not invent source UUIDs or food/workout details.

Use deterministic source/account/local-day identity and revision-aware **replacement** of a cumulative total, never add cumulative snapshots. Stable provider IDs are preferred; otherwise the aggregate semantic key is explicit, with canonical content digest/version and correction ordering. Identical retry creates no duplicate/change; older snapshots cannot overwrite newer observations. Lower totals may be valid Health corrections, not automatically rejected as impossible. Do not sum overlapping iPhone/Watch feeds or duplicate already aggregated Health totals.

## Shared data/UI and safe schema work

Existing steps table already distinguishes manual/apple and has measured_ms/synced_ms, but current Health shared read/write projection is manual-only. Extend the validated health import service and projection so Today and Health use one authoritative selected daily total, keep manual history distinct, and never silently overwrite manual data. Add source/freshness/availability metadata where needed; last successful sync changes only after an accepted server transaction, not a timer. Show missing data as Unavailable, stale data as last known with time, and actual zero distinctly.

Current muse_grant CHECK constraints do not include steps. If schema review confirms it necessary, propose one additive source-grant/ingestion-receipt metadata migration (new explicit scope table/index, no table rebuild or copied/enabled grants). Preserve all eleven prior migrations and records. Review exact SQL, test compatibility/recovery/rollback with disposable D1, then apply only the approved additive set separately from deployment. Existing approved-migration fingerprint guard remains mandatory. Since current operator authorization cannot edit Workers Builds settings, updating the approved fingerprint may require one grouped owner dashboard action after migration—not a bypass or an automatic migration-per-push. No new database or paid infrastructure.

Retain existing UI composition: Today step snapshot and Health activity show same total/source/last-success/stale/unavailable state. Settings alone controls connection/data-type permissions/automation status. No readiness/recovery score or fictional step trend; no separate exercise session required.

## Verification and release

- Isolated source contracts, invalid input/permissions, replay/concurrent duplicates, stale revisions, corrections, timezones/DST/midnight, genuine zero/missing, source overlap and bounded backfill.
- Existing app/security/D1 suites, permanent auth/grants/rotation/revocation, offline queue/conflicts, Today/Health shared-record projection and all-page navigation at 1440/390/320.
- Signed/authorized provenance and sanitized audit; no email/financial permissions; source revocation stops import before retries.
- Approved automatic release with exact artifact/bindings/migration verification, real Muse transfer and actual owner iPhone/laptop comparison. Use genuine existing/ordinary walking data, never fabricated production health records.
- Measure end-to-end source-to-Life OS delay over normal usage, locked/background behavior and outages. Server ingestion success alone is not proof of live iPhone freshness. Record practical limits rather than promise fixed iOS scheduling.

## Grouped owner actions and costs

First complete Phase 5.6.1B's single Settings→Muse Vault setup if not done. After this plan is approved, enable the explicit Health/steps grant, review Muse's actual Health permission/background settings, perform one grouped real-device comparison, and (only if necessary) update the approved build-time migration fingerprint once. No passwords, keys or raw health records in chat. Keep existing Gmail connections untouched.

Reuse existing Workers/D1 Free and existing Muse subscription/connection. Incremental ₹0 remains a target within measured quotas, not a guarantee. Verify whether actual Muse automation is included in the owner's plan; do not purchase a subscription or native distribution service. If a different supported mechanism is needed, explain its cost/security/installation trade-offs for a consequential owner decision first.

**Next decision:** approve or revise this consolidated steps scope and measured freshness target. No Apple Health synchronization has been implemented by preparing this plan.

## Phase 5.6.2 qualification handover

[Muse design](https://muse.ai/blog/how-we-designed-muse) describes schedules and events. It does not establish unattended Health access. [HealthKit privacy](https://developer.apple.com/documentation/healthkit/protecting-user-privacy) limits protected reads while locked. A scheduled agent might see a previously uploaded snapshot. Measure source freshness separately from job completion. Free cadence and quotas are unverified. [Shortcuts automation](https://support.apple.com/guide/shortcuts/enable-or-disable-a-personal-automation-apd602971e63/ios) is a fallback to test, not an established locked-device or source-dedup solution. Do not copy a persistent Muse secret into a shortcut.

Internal test contract only: source apple-health-merged-day, day YYYY-MM-DD, zone Asia/Kolkata, nonnegative integer total, measuredAt offset ISO snapshot instant on that day. One trusted merged stream only. Newer measurements replace cumulative totals even when lower. Keep manual rows separate. Missing is null. Thirty minutes is a provisional freshness threshold. A source string cannot prove provenance. Before exposing any route verify real merged semantics, resolve historical corrections after midnight, bind an owner-selected source and implement distinct server-side consent and atomic receipt/change publication. Do not infer consent from existing grants. Sleep, weight, activity and dietary records need separate validation and permissions.

Qualify today/yesterday against Health, locked and unlocked scheduled runs, indoor steps, offline catch-up, low power and midnight. Capture only timing/field availability and comparison outcomes. Keep provider data off GitHub.
