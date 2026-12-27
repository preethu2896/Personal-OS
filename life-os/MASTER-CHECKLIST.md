# Life OS master implementation checklist

## Preserved scope

- Existing Today, Planner, Health, Projects, Money, Settings and hosted D1 records remain the shared application.
- Mobile PWA and future Windows widgets remain in scope. Native iPhone widgets are excluded.
- Muse stays the intended restricted data assistant. Live Muse, Apple Health, Gmail and Dodo integration remains a later phase; Zipora Dodo is required for full launch.
- Existing Body anatomy, attribution and actual workout-linked highlighting must remain intact. Physical-device performance and comprehensive anatomical validation remain pending.

## Phase 5.5B.1

- [x] Inspect local Git status: clean; no uncommitted changes to overwrite. Original private deployment workspace retained separately.
- [x] Fetch and review Dots' changes through main commit e3ae0cd.
- [x] Read DEPLOYMENT.md; preserve guarded CI commands, workflow, public binding template and owner-controlled migration fingerprint.
- [x] GitHub reports Workers Builds success for e3ae0cd; preview builds are documented as disabled. No setup or deploy workflow was triggered.
- [x] Create non-production branch feature/training-retrospective-3d.
- [x] Implement retrospective logging as the primary experience, optional duration and optional secondary live mode.
- [x] Verify upstream code and separate model/animation/equipment licences before reuse.
- [x] Map the 127 stable exercise IDs and document matched, unmatched and candidate additions.
- [ ] Build a lazy, disposable exercise viewer with honest unsupported states.
- [ ] Extend shared assistant operations with permissions, confirmations, audits and idempotency.
- [ ] Verify isolated persistence, offline replay, conflicts, PRs, Body highlighting and application regressions at 1440/390/320px.
- [ ] Push tested milestones, screenshots, licence findings and exact next steps to this development branch.
- [ ] Request owner approval before merging main. No manual Wrangler deployment is authorized in this phase.

## Current checkpoint

Baseline: e3ae0cd (Dots' guarded production build setup). Next: inspect pinned upstream licences/metadata and implement completed-workout records without inventing start times or requiring a running session. Production and hosted schema remain unchanged.

Milestone 1: retrospective logging and the licensed 105-exercise subset are checkpointed on the development branch. Next: real viewer/browser, cache/resource and full regression validation. No hosted schema or production changes.
