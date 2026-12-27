# Phase 5.5B.1 continuity and release gate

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
