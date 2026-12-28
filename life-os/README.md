# Life OS application

> **Current workflow:** [Standing owner authorization](../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


The private application uses a Cloudflare Worker, one D1 database and static assets in `web/`. `src/hosted.ts` handles owner authorization, input validation, idempotent writes and cursor reads. All primary pages share the same records.

## Local checks

Use Node 24.12 or newer. Install dependencies with `npm ci --ignore-scripts`, then run `npm run check`. Backend tests create disposable SQLite/Miniflare databases. The `tests/browser-host.ts` receiver binds only to loopback and is never deployed.

Python browser tests require Playwright and `/usr/bin/chromium`. Run browser suites sequentially. The test server binds port 4567. Financial fixtures are synthetic and live exclusively in isolated test databases.

## Owner access

Trusted browsers store a non-exportable signing key in IndexedDB. The server verifies one-use challenges to renew seven-day HttpOnly, Secure, SameSite cookies. Device approval and revocation remain server-side. New browsers require owner approval through the operator flow. A public URL or an asserted email header grants no data access.

`local/approve-device.mjs` is an administrative operator utility. Compare the complete public device reference before approving a browser. Wrangler authorization stays on the operator machine. Passkey implementation files retained under `src/` are historical references and are not imported by the active handler.

Offline records are retained in the trusted browser. Device-level protection is required. Removing access stops server synchronization and preserves unsent local edits. Browser data and D1 recovery are not independent backups.

## Data and synchronization

`GET /api/today?after=N` reads the shared cursor stream. `POST /api/today` validates an idempotent batch with stable IDs and revisions. Data changes, receipts and change events commit atomically. The client preserves optimistic edits while offline, then replays the queue. Conflicts require a recorded owner choice. Earlier copies remain in local review storage.

Tasks, priorities, notes, deadlines and time blocks are shared by Today, Planner and Projects. Focus sessions recover from persisted timestamps. Health records share the same stream. Missing step data is unavailable rather than zero. Apple Health automatic synchronization is not connected.

Money uses integer paise and INR formatting. Pending payments are excluded from completed cash flow. Settlement links each payment to one compatible transaction. Sensitive writes require confirmation. Failed competing settlements cannot leave an extra transaction. Amount concealment is a browser preference.

All, Personal and Business scopes cover applicable financial sections. Existing education-loan details default to Personal until explicitly reclassified. Classifications and project association are stored with the record. Filter selection survives refreshes and subsection changes.

Dodo revenue views accept only server-recorded verified live events. Refunds reduce revenue. Test and unverified events are excluded. Other currencies are kept outside INR totals. No webhook or account connection is enabled by these views. Manual financial commands cannot create verified gateway records.

Software feature evidence has independent implementation, local-test and production-check stages. Typed references await explicit review. Changing a reference invalidates its previous check.

## Deployment

`wrangler.jsonc` contains a placeholder D1 ID. This source copy does not contain Cloudflare credentials or the production database identifier. For the existing deployment, use the owner-controlled [deployment procedure](DEPLOYMENT.md): CI generates a temporary configuration from a private build-time ID and validates the approved database migration fingerprint. Do not replace the placeholder in the public template or create new resources. No domain purchase or paid upgrade is required by the configuration.

Apply ordered migrations once to the intended database, then deploy the Worker. Keep `src/`, `migrations/` and `web/` together. Wrangler publishes `web/` as assets. Never serve `local/`, `tests/`, environment files or credentials as public static content.

Private balances are not seeded in public migrations. Enter your own known loan values through the authenticated Money page. Do not add fabricated values to production. The synthetic test values are injected only by local test servers.

Changes to public migration defaults do not rewrite any existing deployment. Existing databases must retain their migration history and saved records.

## Remaining acceptance work

Physical-device rendering performance and comprehensive anatomical validation remain pending. The anatomy is an approximate reference sculpt, not a medical scan or personal reconstruction. Photos currently support local previews, and receipts support links. File uploads, full Settings, Windows widgets, account integrations, exports and independent backup workflows require further implementation or verification.

Dodo for Zipora and the restricted Muse data API remain full-launch requirements. Muse has no code, Git, deployment, infrastructure-administration or unrestricted database permissions.

## Advanced Training

Health → Training now uses shared D1 records, offline set logging, routines, schedules, history corrections, actual analytics and the existing anatomy map. Training remains paused until explicitly restarted. See [TRAINING.md](TRAINING.md) for record rules, the restricted assistant operation contract, confirmation flow and pending physical-device/integration acceptance work. No Muse credentials or connections are created by the migration.


## Phase 5.5B.1 review branch

Retrospective logging is primary; live tracking is optional. The separate, licensed 3D exercise viewer is lazy-loaded and does not replace Body anatomy. See MASTER-CHECKLIST.md, PHASE-5.5B.1.md and docs/EXERCISE-INTEGRATION.md. Approved scope authorizes merging successfully verified development work into main, which automatically deploys; follow ../AGENTS.md. Follow DEPLOYMENT.md; do not use manual Wrangler deployment or automatic migrations.

Additional local verification:

```sh
npm run build:exercise
npm run test:exercise-types
python tests/retrospective.py
python tests/exercise_viewer.py
python tests/exercise_render_all.py
python tests/training_ui.py --host
```

Run browser suites sequentially. They start or use port 4567 with disposable databases and isolated fixtures. `tests/training_ui.py --host` starts its own server; without the flag, start `node tests/browser-host.ts --devices` separately. Physical-device verification remains pending.


## Restricted Muse connectivity proof (Phase 5.6.1A)

The feature branch adds only `POST /api/muse/connectivity`, disabled until a separately approved verifier secret is provisioned. Its reserved Bearer credential family is denied on all personal/owner/Training/Nutrition routes. It uses existing non-personal audit metadata, not personal records or new schema. See [setup/security/acceptance receipt](docs/PHASE-5.6.1A-MUSE-CONNECTIVITY.md). Local verification is not a real Muse connection; routine main merge/automatic release follow standing owner authorization; any new credential/permission scheme must stay within an approved integration plan.


## Permanent workflow, architecture and handover

[Standing owner authorization](../AGENTS.md) is authoritative over historical per-merge gates. The architecture remains one Worker, one D1, shared records/services, owner authentication and existing automatic deployment. Approved scope can be implemented/tested/pushed/merged/deployed/verified end-to-end without repeated routine approvals. Paid/new infrastructure, destructive/high-risk data changes, unapproved security/design changes and permission expansion remain explicit owner decisions.

Product requirements live in ../Today/Requirements.md; progress in MASTER-CHECKLIST.md; handover/rollback in DEPLOYMENT.md and linked current receipts; integration architecture in docs/PHASE-5.6.0-MUSE-FEASIBILITY.md and successor plans. These are the existing equivalents of PROJECT_REQUIREMENTS, ARCHITECTURE, DEVELOPMENT_PROGRESS, HANDOVER, KNOWN_ISSUES and INTEGRATIONS; do not create parallel status documents.

Current handover: locally verified generator retirement f04da1f is authorized for automatic release; reuse its 49-case D1 suite, five guards, types, browser/auth/sync evidence unless code or integration conflicts invalidate them. Hosted outcome belongs in the release receipt. The temporary proof's verifier is absent; Vault/build-secret cleanup and physical normal Today access were owner-confirmed.

Known issues/evidence limits: early-revocation-before-expiry remains UNCONFIRMED (original expiry unavailable); no new test key is needed to resolve it. Physical retirement acceptance follows deployment. Permanent Muse authorization/provider sync are not enabled. Real-device 3D performance/anatomical validation and other launch requirements listed above remain open. No full-launch claim follows from connectivity proof.


## Current release and integration next step

Phase 5.6.1A retirement is production-verified at 1ffbae9; see docs/VERIFIED-MUSE-GENERATOR-RETIREMENT-RELEASE.md. The owner-only old setup URL returns no-store 410; probe verifier remains absent. The live Muse transport proof and credential cleanup are complete at their recorded independent/owner-confirmed evidence levels; early-revocation timing remains unconfirmed.

The consolidated next scope is docs/PHASE-5.6.1B-PERMANENT-AUTHORIZATION-PLAN.md. It proposes one persistent/revocable Vault credential with granular Settings grants and shared backend services; it does not implement provider sync or enable permissions. Owner plan approval is required before Phase 5.6.1B, then standing end-to-end authorization applies.


## Persistent Muse authorization release

Phase 5.6.1B is deployed at 0fc1526; hosted authorization/permission/rotation/revocation and preserved application behavior are verified. Settings owns the real credential/grants/status/activity UI. Only water/tasks/notes are implemented; other capabilities and all provider synchronization remain disabled. No schema/dependency changes. See docs/VERIFIED-MUSE-PERMANENT-AUTHORIZATION-RELEASE.md and the grouped owner setup docs/MUSE-PERMANENT-OWNER-SETUP.md. The owner still needs one secure Vault enrollment and actual Muse/device proof. Next scope proposal: docs/APPLE-HEALTH-IMPLEMENTATION-PLAN.md; not implemented.

## Settings correction after 5.6.1B

Use [the owner handoff](docs/MUSE-PERMANENT-OWNER-SETUP.md) for an existing credential. Check status before rotating. The owner endpoint returns a revocation flag derived from the existing client row. Only a successful authenticated assistant call since enrollment or rotation establishes Connected. This cannot identify the specific caller holding the key. A refresh error is a failure to read Settings, not proof of revocation.

Settings uses the Health water editor and existing queue. Time zone remains fixed to Asia/Kolkata. Last sync reflects the most recent successful hosted sync in this session. Recheck via the existing retry/conflict path. Other provider sync is unavailable. Do not start Apple Health before owner acceptance of Settings and permanent Muse connectivity.

Chromium checks use isolated databases. Run python tests/muse-permanent-browser.py, python tests/keys.py and python tests/sync.py sequentially. Full-page comparison images in docs/review/settings use an isolated connection with only water grants. The after images move the fixed mobile rail to the end for full-page capture. Viewport images preserve its real position.

Phase 5.6.1B accepted with limitations in MASTER-CHECKLIST.md. Phase 5.6.2 is in qualification only. See docs/APPLE-HEALTH-IMPLEMENTATION-PLAN.md. Today and Health continue to use manual records. No automatic step source is active.
