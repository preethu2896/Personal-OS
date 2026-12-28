# Generator retirement — local and hosted verification complete

> **Current workflow:** [Standing owner authorization](../../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


## Current verification — former execution blocker resolved

The owner provisionally accepted implementation 36e7704 and authorized explicit execution approval requests for the remaining verification. Approval succeeded in this continuation. **Complete strict application check and 49/49 application/integration cases passed against disposable local D1**, with zero failed/cancelled/skipped tests. **Five deployment guards**, strict exercise-viewer types and the existing local-only Worker dry run passed. No production-code correction was required; the source implementation is unchanged from 36e7704.

Actual Chromium tests passed at **1440×900, 390×844 and 320×720**. Evidence is under docs/review/muse-retirement/: browser-evidence.json plus exact-viewport retired-1440.png, retired-390.png and retired-320.png. They show the actual JSON 410 response (the browser's Pretty-print checkbox is native viewer chrome, not generator UI). Mobile contexts simulate touch/mobile behavior; this is not physical Safari verification.

Each width verified owner 410/anonymous 401, unsupported method 405, JSON/no-store/CDN no-store, no old generator controls, active service worker deliberately ignoring a stale cached setup fixture, no offline fallback, reload/Back and selected navigation/no horizontal overflow across Today, Health, Planner, Projects, Money and Settings. Application CSS viewport width is explicitly asserted against the requested width. The restricted connectivity endpoint returns 401 JSON unauthorized without credentials at all three widths. Test receipts/screenshots contain no credentials or personal records.

Existing tests/keys.py passed desktop/phone trusted-browser direct opening, refresh, Back, silent renewal, offline reopen, unauthorized rejection, cross-profile synchronization and isolated revocation. tests/startup.py passed cached bootstrap/retry recovery. All records and device sessions used in these tests were isolated local fixtures, never production. Repeated browser runs added evidence/viewport/endpoint assertions; they did not substitute a simpler test for the blocked ones.

Current read-only production metadata confirms verifier absent, correct existing D1 binding and unchanged active version 103bb0da-cf91-414c-b738-6202872fe02b, deployment 84319956-423c-4633-8942-4b840d0360ea. No new hosted operation beyond metadata reads. Diff against 3080ed8 confirms no changes to migrations, package/lockfile, public Worker configuration, deployment guard script, owner auth, service worker or connectivity implementation. Existing migrations were applied only to disposable test databases. No external connections, infrastructure, secrets or personal records changed.

**Blockers: none for requesting owner merge/deployment review.** This branch is locally verified, not production-deployed. Physical retirement acceptance and live 410 checks remain post-deployment requirements, not present claims. Early-revocation timing remains UNCONFIRMED; build-secret/Vault cleanup evidence remains at its previously documented owner-confirmed level.

## Scope and Git continuity

Owner approved implementation/local testing only. Branch feature/retire-muse-credential-generator preserves checkpoint 7fe33d2 and all prior proof/revocation/cleanup evidence. Latest fetched main is 3080ed8, an ancestor; no merge/deployment is authorized. Initial working tree was clean. No new dependencies, services, infrastructure, accounts or migrations.

## Implemented

- Delete src/muse-generator.ts: no generation, hashing, copy UI, expiry timer or clipboard code remains in the production module graph. Historical source/evidence remains in Git/docs only.
- Existing URL /settings/muse-credential-generator is now a guarded JSON tombstone: owner GET → HTTP 410 {"error":"setup_retired"}; anonymous/invalid owner → 401; connectivity-token boundary → 403 before owner lookup; HTTP → 426; authenticated query → 400 without echo; unsupported authenticated method → 405 Allow GET. No redirect or dashboard fallback.
- Tombstone/error responses include private no-store, CDN no-store, default-src none CSP, DENY, no-referrer and nosniff. No state write, cookies, HTML, client scripts or assets.
- Retain the existing service-worker network/cache exclusion unchanged, including requests with queries. No global PWA cache/worker/storage reset. Cached arbitrary fixture content must not resurrect setup.
- Preserve the connectivity endpoint and verifier format, existing auth implementation, dashboard/UI/assets, SQL migrations, D1 binding and deployment safeguards. No Gmail, Apple Health or other connection was read/changed. No Phase 5.6.1B work.
- Replace obsolete generator tests with retirement route/auth/cache cases; retain renamed disposable owner-route fixture and local host. Add an in-process HTTP boundary test that needs no sockets.

## Initial partial verification (historical checkpoint 36e7704)

- Strict application TypeScript: PASS after correcting an optional-cookie test-fixture type inference error. Strict exercise-viewer types: PASS.
- **32/32** in-process tests: retired owner route/real session hash lookup boundary, no owner/no data access, header/no-cookie/no-redirect safeguards, probe denial before owner lookup, invalid query/method/HTTP rejection; existing API/models/exercise-assets/nutrition bundle/nutrition/training-domain tests.
- **1/1** service-worker VM test: exact and query-bearing retired URLs do not invoke respondWith/cache/network interception. It also verifies generator source deletion and absence of generator exports in hosted.ts.
- **5/5** existing deployment safeguard tests, executed in-process: exact binding/config preservation, main/SHA/migration guard enforcement.
- Direct native esbuild local bundle: PASS, 907,832 raw bytes / 149,172 gzip. Contains setup_retired and no old generator UI/export strings. This is a local bundle measurement, not an uploaded Worker/edge CPU figure. No deployment/dry-run account command was executed.
- Read-only Cloudflare metadata: verifier absent, existing DB binding correct, active version still 103bb0da-cf91-414c-b738-6202872fe02b at 100%, deployment 84319956-423c-4633-8942-4b840d0360ea. The production generator remains live until separately approved release.

Commands completed: node --test --test-isolation=none tests/retired-route-isolated.test.ts tests/api.test.ts tests/models.test.ts tests/exercise-assets.test.ts tests/nutrition-bundle.test.ts tests/nutrition.test.ts tests/training.test.ts; node --test --test-isolation=none --test-name-pattern='service worker' tests/muse-retirement.test.ts; node --test --test-isolation=none tests/production-config.test.mjs; local tsc checks; native esbuild. Explicit no-isolation ensures cases run in-process under this environment; do not count earlier file-only runner summaries as full case execution.

## Former execution blocker (historical; now resolved)

Automatic execution-approval review repeatedly timed out before socket-enabled test commands could start, including the permitted retries. The reviewer did not state the actions were unsafe. Localhost/Miniflare/Chromium require those execution permissions here; no security or policy workaround was attempted.

At 36e7704 the full D1/browser checks were pending, not passed. This continuation ran those exact required classes after execution approval: full 49-case suite, retirement Miniflare cases, actual responsive browser suite, authentication/startup regressions and local Worker dry run all passed. No test was dropped or replaced to produce the completion claim. The earlier fixture typing failure was corrected before this continuation; no production-code regression/failure was observed. Historical partial test summaries above are superseded by Current verification.


## Cleanup/evidence status retained

- Runtime verifier: independently reconfirmed absent in this phase.
- Mistaken build MUSE_CONNECTIVITY_CONFIG: owner previously confirmed only that name removed, other settings preserved and no rebuild. Operator Builds API remains unavailable; no new independent build-secret listing claimed.
- Muse test Vault credential removed, test connector disabled, generator memory/clipboard cleared and normal physical iPhone Today access: owner-confirmed in completed proof cleanup. No connection is recreated here.
- Actual Muse 200/server audit match and two retained-token 401s remain documented. **Early-revocation-before-expiry remains UNCONFIRMED** because original expiry is unavailable. No attempt to reconstruct/extend/replace that credential.

## Next step and release gate

Push the evidence/documentation checkpoint to feature/retire-muse-credential-generator and present its exact commit for owner review. All required local checks are now passed. Request approval before merging into main or triggering automatic deployment; do not manually deploy or apply migrations. After an approved release, verify live owner-only 410, cache/unauthorized behavior, preserved auth/bindings, absent verifier and physical iPhone acceptance. No Phase 5.6.1B.


## Production status superseding local release gate

Under the new standing owner authorization this verified implementation and documentation-only workflow update were merged/deployed at 1ffbae9. Hosted receipt: VERIFIED-MUSE-GENERATOR-RETIREMENT-RELEASE.md. All requested hosted checks passed; physical post-release Safari retirement is not newly claimed. No repeated merge approval is required for already-approved scope.
