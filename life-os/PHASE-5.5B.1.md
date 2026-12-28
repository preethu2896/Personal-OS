# Phase 5.5B.1 continuity and release gate

> **Current workflow:** [Standing owner authorization](../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


Development branch: `feature/training-retrospective-3d`, based on `e3ae0cd`.

Dots' changes add DEPLOYMENT.md, guarded production-config generation, migration fingerprint approval, deterministic Training rebuild/checks and a manual setup helper. GitHub's check `Workers Builds: life-os-today` reports success for that baseline. Main is production; feature branches are for checkpoints only. The guarded deploy command rejects non-main checkouts. Actual dashboard settings are documented by Dots; this phase has not changed them.

No migration or deployment will run during development. A schema-compatible approach will be preferred; any necessary new migration remains separately controlled, never automatic per push. No hosted data is used as a test fixture. Public source must not contain actual database IDs, access material or personal data.

Milestone 0: repository/status/deployment review completed. `MASTER-CHECKLIST.md` tracks remaining acceptance. Exact next step: inventory the pinned external exercise source and its asset licences, then implement retrospective logging with truthful dates and optional duration using existing shared Training records.


## Milestone 1 — retrospective logging and licensed subset

Previous pushed checkpoint: ed2520f92787a6eaffa7607951aeaf17a13b117d. The primary logger now records completed workouts by date with optional duration, local draft recovery, actual sets and notes. Unknown start/end times remain null; old live sessions retain their original schema values. No SQL migration is required, and the migration fingerprint remains unchanged. Existing private deployment workspace is not being overwritten.

Local validation: 29 backend/domain tests passed, including existing legacy sessions and retrospective dates/duration. The isolated 1440/390/320px browser flow passed local draft refresh, offline completed-workout replay, two-browser history and corrected volume. No production tests or writes occurred in this phase.

Upstream revision af19398b6309c9985e064c4cedbbab2cdc6414cc was inspected. Primary MIT explicitly includes models/motions/player; gym3d equipment carries separate MIT; Three.js carries MIT. Full notices and provenance are retained. Body models are described upstream as paid-plan Tripo output; that author's account provenance cannot be independently audited. Procedural motion is labelled illustrative, not medically validated.

Catalogue: 127 unchanged Life OS IDs, 105 matched (46 exact IDs plus 59 reviewed name variants), 22 unmatched, 0 new exercises imported, 575 other reference candidates recorded for later review. The matched male subset has 361 data files totalling 41,403,646 bytes; largest data file 1,230,912 bytes. Complete upstream repository inventory is 310,270,777 bytes. Shared rig hashes and all downloaded sizes were verified. The female body/motions, upstream branding and app are not bundled. No external asset host or paid storage is required.

Official Cloudflare platform limits currently list 20,000 static files per Free Worker and 25 MiB per file. Our protected asset requests still invoke the Worker (run_worker_first), so its 100,000/day Free request and 10ms CPU limits apply. Source: https://developers.cloudflare.com/workers/platform/limits/ and https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ . These are platform limits, not measured account headroom.

Viewer integration is on this development branch, not production. Exact next step: browser-verify real animation playback/rotation/zoom, unsupported states, cache behaviour and WebGL disposal; add asset/mapping/API checks before final screenshots and review. No merge or deployment has been requested.


## Milestone 2 — real viewer and shared API verification

Previous pushed implementation checkpoint: 30f2027. All 105 selected clips now pass actual WebGL rendering checks, with nonempty triangles and valid frames; all also pass finite/changing geometry checks and rig-hash checks. Browser interaction tests passed playback/pause/restart, rotate/zoom/reset, speed, muscle emphasis, missing-animation fallback, lazy requests, offline warmed-cache playback, disposal and preserved Body inspection at 1440/390/320px. An accessible-label issue was corrected during verification.

33 application/domain/asset tests and 5 deployment guard tests passed. The viewer bundle is compared to rebuilt source by a deterministic test, without modifying Dots' CI commands. Muse now accepts completed-workout writes under session.write, preserves idempotency, supports exercise-specific instructions/history/PR reads and excludes private session notes from analytics-only responses. Confirmed historical exercise additions were corrected and tested.

Measured in Chromium with software SwiftShader, not a physical GPU: all 105 rendered in 45.15 seconds; the bench-press sample produced 6.84 animation geometry updates/second over 3.216 seconds. This does not certify mobile performance or presentation FPS. Reported JS heap after the stress sequence was 58,353,406 bytes, not total/GPU memory. One cold bench reference requested 8 files totalling approximately 2.94 MB; warm loads reused local cached assets. Full raw measurements are in docs/performance. Cache has a 32 MiB bound and only contains versioned reference assets, never personal records. The renderer is paused by default, capped at 30 updates/second and DPR 1.5; it releases its WebGL context on close and stops on hiding.

Exact next step: finish the sequential legacy Training/auth/Planner/Health/Projects/Money regressions, capture final isolated screenshots, update the master checklist and push the review checkpoint. No production build, migration, account connection or merge was performed.


## Final review preparation

Full sequential browser regression results: retrospective logger/routine entry, retained optional live workouts, concurrent offline starts, trusted-browser direct access/renewal/revocation, shared sync, Planner, Health including actual Body highlights, Projects and Money passed. The optional-live runner initially lacked its local server; --host was added and the properly hosted run passed. Viewport overflow checks alone missed a narrow exercise title, which visual screenshot review corrected by placing mobile actions below the title; the 390/320px layout was rechecked.

Routine and repeat actions now enter the completed-workout draft with blank actual sets. Live starts are explicitly secondary. The logger does not rebuild focused draft inputs during unrelated synchronization. No old workouts or exercise IDs are rewritten. Unknown retrospective start/end times and PR point times remain null.

Guarded packaging dry-run passed with a synthetic binding; this was not a deployment. Dots' workflow, production-config script, runbook and migration files are unchanged. Main remains e3ae0cd; non-production branch checks show no Cloudflare build. Production release verification is intentionally pending merge approval.

Review assets: docs/screenshots/phase-5.5b1. Exact next step: review and approve merging the verified development branch. Only after approval, merge main and observe the automatic build/deploy; do not substitute a manual Wrangler deployment.


## Owner refinement — model-only presentation

Removed the circled exercise control panel, status caption, speed/muscle selectors and visible footer. The licensed model remains interactive through its canvas, with accessible keyboard controls and reduced-motion support. Required notices remain distributed in the asset licence files. PWA cache versions are advanced so the removed UI does not persist in cached bundles after release. Exact next step: owner reviews the revised feature branch and approves a merge; main/production remain unchanged.


## Approved release

Owner explicitly approved merging the model-only viewer update and Training improvements into main. Reviewed code checkpoint: a6cdc52517c5792a8d1ee17a6e9389b93e56ba71. Local pre-release verification passed 33 application/asset tests and 5 deployment guards. Existing production version and D1 record-revision aggregates were recorded read-only. The approved release uses the existing automatic Workers Builds workflow; no manual deployment or migration is authorized/needed. Next: observe the main build, active version, binding, private website and saved-record preservation.
