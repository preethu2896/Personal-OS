# Life OS production deployment and continuity

> **Current workflow:** [Standing owner authorization](../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


This is an owner-operated Cloudflare Workers Builds setup for the existing application. Source is public; live records, credentials, private bindings and account access are not. A Git checkpoint is not a database backup. Do not create a replacement Worker or database.

## First configure and verify (builds disabled)

1. In the existing Cloudflare account, open Workers & Pages → life-os-today → Settings → Builds. Confirm GitHub repository preethu2896/Personal-OS, production branch main, and Disable builds ON. Disable non-production/preview builds. Never connect a different Worker.
2. In Settings → Bindings confirm `DB` points to the existing `life-os` D1 database; privately compare its full ID against D1's details. Verify worker name, entry point, assets binding and active deployment. Record current version ID, release time and any existing variables/secrets (names only). Compare available deployment receipt/commit and public assets with the reviewed source. A deployment version is not automatically a Git SHA.
3. Verify the applied migration history and current schema on that same database read-only. Do not apply any migration just to set up Builds. Keep the actual D1 ID in Cloudflare's build-time environment, never in public source or a chat pasted to a public repo. Review the baseline owner record/device approval behavior without exporting personal rows.
4. On a clean reviewed branch from main, run the local checks below. Merge only after owner approval and only while builds remain disabled for the initial setup. The owner must approve enabling production builds after reviewing the actual settings and test results. If enabling triggers a build immediately, treat it as the first production deployment.

### Verified configuration for Workers Builds

- Root directory: `life-os`
- Production branch: `main`
- Preview/non-production builds: disabled
- Disable builds: OFF during normal approved operation; ON during emergency stop or before changing production setup
- Build environment: `NODE_VERSION=24.12.0`; `SKIP_DEPENDENCY_INSTALL=1`
- Build-time secret: `LIFE_OS_D1_DATABASE_ID` = privately verified existing database ID
- Build-time variable: `LIFE_OS_APPROVED_MIGRATIONS_SHA256` = output of `npm run deployment:fingerprint` **only after** the matching applied migration inventory has been verified
- Build command: `npm ci --ignore-scripts --no-audit --no-fund && npm run build:cloudflare`
- Deploy command: `npm run deploy:cloudflare`

These settings separate CI variables from runtime variables. Never copy runtime secrets to build settings. Check the automatically generated Workers Builds token is scoped to the owning account/Worker and can deploy with its existing D1 binding. Do not issue an unrestricted API token. Build root, actual token scope, bindings, and deployment status require dashboard verification.

The build regenerates the checked-in Training browser bundle, fails if the tracked bundle is stale, runs TypeScript and existing automated tests, runs deployment guard tests, and validates the production config. The deploy command checks Workers Builds is on main, the checkout matches its reported Git SHA, and the migration fingerprint matches the approved value. It creates a transient ignored config in `life-os/` by substituting only the real D1 ID into the public template, uses the pinned installed Wrangler, and deletes the generated config afterward. The public template remains unusable with the placeholder. No migration command is in either CI command. Do not bypass the guards with a bare `wrangler deploy`.

The template preserves `src/hosted.ts`, `web/` and `ASSETS`, `run_worker_first`, the compatibility date, workers.dev URL, disabled preview URLs and `keep_vars: true`. Runtime secrets are not part of source, and this procedure never deletes them. A changed dashboard binding/route or actual production template is a stop-and-review condition (Wrangler can update configuration on deploy).

## Local/review workflow

Use Node 24.12 or newer (CI pins 24.12.0). From the repo root:

```sh
cd life-os
npm ci --ignore-scripts --no-audit --no-fund
npm run build:training
git diff --exit-code -- web/training-core.js
npm run check
npm run test:deployment
npm run deployment:fingerprint
npm run deployment:dry-run
```

The dry run uses a synthetic UUID; it bundles only, never touches production or verifies a live binding. A deliberately changed Training bundle must be committed with its matching source on an approved feature branch. The generic check does not run browser suites. See README and TRAINING.md for disposable local browser verification, which requires Python Playwright and Chromium. No synthetic data in production. The example migration fingerprint is not a live verification.

## Migration procedure (separate owner-controlled operation)

Never apply migrations per Git push. Before any schema work: leave builds disabled, confirm the account/Worker/database, inspect the reviewed diff against the applied inventory, test on a disposable local database, check backward compatibility and record the current Worker version. Verify a protected recovery option (e.g. current D1 Time Travel support/bookmark and, if approved, independent export in a quiet window). A synced database export does not capture unsent browser edits. An export can block other requests; do not export live records into public source or build logs.

Only on explicit approval, use a Cloudflare-authorized operator environment and a **private** copy of the template with the actual verified binding in place. From the project, check `wrangler d1 migrations list life-os --remote --config <private-config>` (review pending names and applied history; do not run on the wrong account). Apply a reviewed set using `wrangler d1 migrations apply life-os --remote --config <private-config>` only when all pending migrations were approved; it applies the pending set, not just a filename. Re-list and verify expected schema and saved records with minimal read-only checks. Then update the build-time approved fingerprint to the reviewed schema, re-run checks, and seek release approval if applicable. Migration and deployment receipts are separate. Don't re-run old migrations, seed data or reset live D1. A rollback of Worker code is NOT a database rollback.

## First deploy and rollback

After authorization, enable builds, then trigger/observe one main build of the exact approved commit; do not manually deploy as a substitute for observing the Git-triggered build. Verify CI success and build SHA, new Worker version receiving 100% traffic, existing URL, D1 binding, variables/secrets, anonymous privacy response, owner access from the existing trusted browser and one known saved record read-only. Compare current data counts/metadata if a prior authorized baseline exists; do not read unnecessary personal data or invent verification.

If a release is unsafe, disable builds to prevent further Git-triggered updates and use Worker → Deployments → prior recorded version → Rollback (or pinned Wrangler rollback under owner authority). Confirm prior traffic and bindings, then verify authentication and read-only app behavior; investigate/revert the code on main before re-enabling. Rollback can be blocked by incompatible bindings or schema; do not restore D1 automatically. D1 point-in-time restore overwrites data, requires separate approval, and is not a routine deploy rollback. Retention and plan must be verified for the actual account.

## Checkpoints and permissions

- Unfinished work belongs on `checkpoint/*` or feature branches. Push those branches to preserve code; previews stay disabled; the production script also rejects non-main builds. Never push unfinished code to main. Approve changes before merging into main; limit main write/merge access to the owner and authorized agents. Once Builds is enabled, a main push can deploy.
- Keep secrets, production config, auth material, personal data and backups outside this public repository. Never revoke existing trusted browsers or reset the database to regain access on a new laptop.
- GitHub repository write permission is needed for approved commits; Cloudflare dashboard access to the existing Worker, Builds, bindings and deployment history is needed for verification. D1 schema changes and device approval require separately authorized operator access. Do not share tokens or passwords in chat.
- Workers Builds Free currently documents 3,000 build minutes/month, one concurrent build and 20-minute max build; account usage and actual runtime CPU/D1 quotas still need inspection. No paid upgrade is a requirement.

Official references: [Build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), [branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/), [build image](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/), [limits](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/), [Wrangler config](https://developers.cloudflare.com/workers/wrangler/configuration/), [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/), [rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/), [D1 recovery](https://developers.cloudflare.com/d1/reference/time-travel/).

## Initial configuration commissioning (December 26, 2026)

The existing repository and main branch were verified. Preview branch builds were disabled; the exact existing D1 binding, compatibility date, one runtime secret, deployed manual version and all eleven migration names were checked before activation. The guarded build passed TypeScript, 28 app tests, 5 deployment tests, deterministic Training bundle rebuild, and a Wrangler dry run. A temporary manual helper staged build configuration with a fail-closed deploy command. The owner subsequently enabled production builds and set the final deploy command shown above. This documentation-only commit is the first approved release trigger; its Cloudflare outcome must be verified separately. No app logic or migration was changed by this setup. Temporary inspection token and its repository secrets should be revoked/removed after commissioning; the Cloudflare-managed build token stays intact. Never reuse the temporary setup token as the deployment token.

## Nutrition review branch — Phase 5.5B.2

The nutrition branch requires explicit owner approval before main merge. It adds no SQL migrations and must not invoke production migration commands. Rebuild shared nutrition bundles with `npm run build:nutrition` when changing their TypeScript sources; the test suite rejects stale bundles. Existing Cloudflare build/deploy commands, DB binding generation, migration fingerprint and main-only safeguards remain unchanged. See `docs/PHASE-5.5B.2-REVIEW.md` for evidence and remaining live-connector boundaries. Do not enable a Muse nutrition grant/key adapter implicitly from existing Training permissions.

## Owner authorization update

The owner explicitly instructed “Continue where stopped and also everytime push and merge.” This authorizes pushing and merging completed, tested changes without another confirmation round. Unfinished work remains on development branches. Separate migration, paid-service, account-connection and Phase 5.6 gates remain unchanged. Nutrition implementation checkpoint `689cf73` passed 40 application tests and the documented browser/deployment guard checks. Next: merge this verified branch into main and verify the Git-triggered Cloudflare build, active version, private access and unchanged D1 binding/records. No manual deployment or migration.

## Phase 5.6.0 investigation exception

The owner's latest milestone explicitly requires a documentation-only non-production checkpoint and **no main merge without approval**, overriding the earlier standing push-and-merge instruction for this milestone. Use `checkpoint/muse-first-feasibility`. Do not run setup/deployment/provider operations, create credentials, access personal records or apply migrations. No code, dependency, binding or workflow change is required. Evidence, unresolved connector capabilities and the proposed approval-gated transport proof are in `docs/PHASE-5.6.0-MUSE-FEASIBILITY.md`. Publishing a documentation checkpoint is not proof that a Muse/Gmail/Health integration works.

## Phase 5.6.1A restricted proof

Use feature/muse-connectivity-proof, preserving feasibility 005d505. Owner approval is required before main merge; production credential provisioning requires separate explicit approval. The optional MUSE_CONNECTIVITY_CONFIG runtime secret is absent/unconfigured by default and holds only a versioned connectivity verifier, never a raw token. No migration or public wrangler binding/variable is added. Follow docs/PHASE-5.6.1A-MUSE-CONNECTIVITY.md; do not run provisioning or deployment as a local test. Existing main-only CI, private D1 binding generation, keep_vars and migration fingerprint safeguards stay unchanged.


## Restricted connectivity release receipt

Exact main 0cf4714 was owner-approved and automatically deployed; see docs/VERIFIED-MUSE-CONNECTIVITY-RELEASE.md. No MUSE_CONNECTIVITY_CONFIG verifier exists in production. Do not create it under deployment approval. Proposed credential-only procedure is docs/MUSE-CONNECTIVITY-PROVISIONING.md and requires separate explicit approval before generation or setup. The raw token goes only to Muse Secure Vault; Cloudflare receives its verifier, not the raw credential. This documentation receipt stays on checkpoint/muse-connectivity-release so the approved production commit is not changed for bookkeeping.


## Secure mobile generator — feature review only

feature/muse-mobile-credential-generator is approved for local implementation/testing only, not main merge or deployment. See docs/MUSE-MOBILE-GENERATOR-REVIEW.md. No secret or migration is part of this branch; main-only CI, exact binding generation and migration fingerprint remain unchanged. The temporary owner-only route must be separately approved and automatically deployed before owner provisioning. Do not execute the generator against production, configure MUSE_CONNECTIVITY_CONFIG, or use a manual Wrangler deployment. Secret setup and generator removal require controlled verification of code/bindings, not whole-app rollback.


## Mobile generator approved release

Owner approved exact 3080ed8 for main and automatic deployment; build 18853ef2-6bb5-4de0-91ed-d5db1b259e75 succeeded and active version 0b00a091-edde-4c50-891e-b881d9c85ecd is verified. See docs/VERIFIED-MUSE-MOBILE-GENERATOR-RELEASE.md. The earlier feature-only approval boundary is superseded for that exact release only. No verifier or actual production credential exists; owner physical acceptance/readiness is the next gate. Keep this documentation receipt on its checkpoint branch to avoid changing approved main solely for bookkeeping. No migration or manual redeploy.


## Generator retirement — local-only implementation

Owner approves implementation/local tests only on feature/retire-muse-credential-generator. The generator module is removed locally and its URL is an owner-only non-cacheable 410 JSON tombstone. Service-worker exclusion and restricted connectivity endpoint remain. See docs/MUSE-GENERATOR-RETIREMENT-REVIEW.md: in-process/types/bundle/guards pass, but full D1 and responsive browser checks are blocked by execution-approval timeouts and must not be claimed passed. No main merge, deployment, secret change, migration or Phase 5.6.1B is authorized. Runtime verifier is confirmed absent; build-secret cleanup is owner-confirmed.


## Retirement verification continuation — execution unblocked

The prior local execution blocker is resolved. On feature/retire-muse-credential-generator, full strict application check passed 49/49 cases with disposable D1; actual 1440/390/320 browser tests, existing trusted-browser/sync/startup regressions, five in-process deployment guards, viewer types and local-only Worker dry run passed. No production source change beyond provisionally accepted 36e7704 was necessary. See docs/MUSE-GENERATOR-RETIREMENT-REVIEW.md and docs/review/muse-retirement/browser-evidence.json. This is readiness evidence only: exact-commit owner approval remains required before main merge/automatic deployment. No migrations or manual deploy; Phase 5.6.1B remains excluded.


## Current standing release authority (supersedes historical routine gates)

Owner approval of a milestone now includes implementation, related regression fixes, tests, commits/pushes, merging verified work into main, existing automatic Cloudflare deployment, hosted verification and documentation. Do not ask again for routine merge/deploy approval. Reuse valid test evidence; CI still runs its required guards. Keep failing/incomplete code off main and preserve a verified rollback version. New scope/high-risk operations follow ../AGENTS.md. Never bypass execution approvals, change infrastructure/visibility/security outside scope, apply destructive migrations, expand integration permissions or purchase services without explicit approval. Migrations stay controlled separately, never per Git push. Phase 5.6.1B requires plan approval before implementation; after approval the same end-to-end standing workflow applies.


## Current retirement production receipt

Standing authorization released 1ffbae9 automatically: build 0e9620ce-a13e-4943-af4b-b20b19d2fbc9 succeeded; active f5538601-37e4-462b-9332-d902641edd90 at 100%. Hosted retirement/auth/cache/navigation/connectivity and preserved bindings/eleven migrations verified; rollback point 103bb0da-cf91-414c-b738-6202872fe02b recorded. See docs/VERIFIED-MUSE-GENERATOR-RETIREMENT-RELEASE.md. No manual deploy/migration or runtime credential creation. Release receipt/next plan is checkpointed without an unnecessary documentation-only build; include that history in the next approved milestone.


## Persistent Muse authorization release

Standing-authorized 0fc1526 released automatically (build 54153af2-b488-4d95-a23b-024f25022309, active c0764115-fcc4-4abd-819e-e89f618b2d76). Exact deployed code/assets and preserved bindings/eleven migrations verified; no migration or new runtime secret. Rollback point f5538601-37e4-462b-9332-d902641edd90 recorded. Live test credentials were revoked; actual owner provisioning is Settings/Vault only, not Cloudflare build/runtime secrets. Receipt: docs/VERIFIED-MUSE-PERMANENT-AUTHORIZATION-RELEASE.md. Never recreate the temporary generator/verifier or enable unavailable provider permissions.

## Settings release after Phase 5.6.1B

Verified feature/settings-correction → main afbc5d816a8aebe9f0a53ece90b2c86e51925dec, including the preceding release documentation checkpoint. Automatic build 0389b870-21a8-44d0-ba20-abe54e342145 succeeded. Deployment 14de40e8-970d-43dc-8b39-59eecaffd533 serves Worker 1296e9d0-95b1-4a0e-8d60-8c64e149853b at 100%. The deployed module exactly matched the local dry-run bundle (938.83 KiB, 157.05 KiB gzip). Runtime settings match apart from annotations, including the existing DB and assets. No temporary probe verifier. No changes to eleven migrations, owner authentication, dependencies, external providers or CI.

Rollback point is 0fc1526 / c0764115-fcc4-4abd-819e-e89f618b2d76. No DB rollback or credential change is needed. Local Chromium verified isolated browser renewal and revocation, offline water-target replay to another profile, sync conflict resolution, setup and permission changes. See docs/review/settings and MASTER-CHECKLIST.md. The historical temporary credential's early-revocation timing remains unknown.

Hosted Chromium verified all six navigation destinations at 1440, 390 and 320, persisted permission display, cancel without submitting, refresh, no overflow, exact deployed assets and active SW with retired-route stale cache excluded. Anonymous v1 status and old connectivity rejected with 401. Retired setup returned owner 410 with no-store and CSP, anonymous 401, POST 405. First live browser timed out waiting for Manage connection. Cause unconfirmed. Fresh run matched asset hashes and completed all checks. Both temporary verification browser approvals were revoked. Browser testing blocked personal APIs and Muse writes. Existing owner credentials and grants were preserved. Real Vault authentication, iPhone clipboard and owner acceptance remain open.
