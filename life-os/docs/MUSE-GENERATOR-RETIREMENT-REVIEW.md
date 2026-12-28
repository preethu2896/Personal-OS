# Generator retirement — implemented locally, verification incomplete

## Scope and Git continuity

Owner approved implementation/local testing only. Branch feature/retire-muse-credential-generator preserves checkpoint 7fe33d2 and all prior proof/revocation/cleanup evidence. Latest fetched main is 3080ed8, an ancestor; no merge/deployment is authorized. Initial working tree was clean. No new dependencies, services, infrastructure, accounts or migrations.

## Implemented

- Delete src/muse-generator.ts: no generation, hashing, copy UI, expiry timer or clipboard code remains in the production module graph. Historical source/evidence remains in Git/docs only.
- Existing URL /settings/muse-credential-generator is now a guarded JSON tombstone: owner GET → HTTP 410 {"error":"setup_retired"}; anonymous/invalid owner → 401; connectivity-token boundary → 403 before owner lookup; HTTP → 426; authenticated query → 400 without echo; unsupported authenticated method → 405 Allow GET. No redirect or dashboard fallback.
- Tombstone/error responses include private no-store, CDN no-store, default-src none CSP, DENY, no-referrer and nosniff. No state write, cookies, HTML, client scripts or assets.
- Retain the existing service-worker network/cache exclusion unchanged, including requests with queries. No global PWA cache/worker/storage reset. Cached arbitrary fixture content must not resurrect setup.
- Preserve the connectivity endpoint and verifier format, existing auth implementation, dashboard/UI/assets, SQL migrations, D1 binding and deployment safeguards. No Gmail, Apple Health or other connection was read/changed. No Phase 5.6.1B work.
- Replace obsolete generator tests with retirement route/auth/cache cases; retain renamed disposable owner-route fixture and local host. Add an in-process HTTP boundary test that needs no sockets.

## Verification actually completed

- Strict application TypeScript: PASS after correcting an optional-cookie test-fixture type inference error. Strict exercise-viewer types: PASS.
- **32/32** in-process tests: retired owner route/real session hash lookup boundary, no owner/no data access, header/no-cookie/no-redirect safeguards, probe denial before owner lookup, invalid query/method/HTTP rejection; existing API/models/exercise-assets/nutrition bundle/nutrition/training-domain tests.
- **1/1** service-worker VM test: exact and query-bearing retired URLs do not invoke respondWith/cache/network interception. It also verifies generator source deletion and absence of generator exports in hosted.ts.
- **5/5** existing deployment safeguard tests, executed in-process: exact binding/config preservation, main/SHA/migration guard enforcement.
- Direct native esbuild local bundle: PASS, 907,832 raw bytes / 149,172 gzip. Contains setup_retired and no old generator UI/export strings. This is a local bundle measurement, not an uploaded Worker/edge CPU figure. No deployment/dry-run account command was executed.
- Read-only Cloudflare metadata: verifier absent, existing DB binding correct, active version still 103bb0da-cf91-414c-b738-6202872fe02b at 100%, deployment 84319956-423c-4633-8942-4b840d0360ea. The production generator remains live until separately approved release.

Commands completed: node --test --test-isolation=none tests/retired-route-isolated.test.ts tests/api.test.ts tests/models.test.ts tests/exercise-assets.test.ts tests/nutrition-bundle.test.ts tests/nutrition.test.ts tests/training.test.ts; node --test --test-isolation=none --test-name-pattern='service worker' tests/muse-retirement.test.ts; node --test --test-isolation=none tests/production-config.test.mjs; local tsc checks; native esbuild. Explicit no-isolation ensures cases run in-process under this environment; do not count earlier file-only runner summaries as full case execution.

## Blocked / not passed

Automatic execution-approval review repeatedly timed out before socket-enabled test commands could start, including the permitted retries. The reviewer did not state the actions were unsafe. Localhost/Miniflare/Chromium require those execution permissions here; no security or policy workaround was attempted.

Consequently **the full D1-backed application suite, the two retirement Miniflare cases, and actual Chromium 1440×900 / 390×844 / 320×720 retirement/navigation/cache tests have NOT passed in this phase**. Runnable tests/muse-retirement-browser.py covers active SW, deliberately stale cached fixture ignored, no old setup controls, offline no fallback, refresh/Back, all-page selected navigation and no overflow, but remains unexecuted. Physical iPhone retirement acceptance also remains pending. No screenshots of an unexecuted browser test are fabricated. Previous generator/auth/browser checks are historical, not retirement acceptance.

An initial strict-types failure was fixed. No regression is observed in the completed tests; browser/D1 regressions are not ruled out. Do not seek main merge/deployment acceptance until blocked tests run successfully or owner explicitly reviews the remaining risk.

## Cleanup/evidence status retained

- Runtime verifier: independently reconfirmed absent in this phase.
- Mistaken build MUSE_CONNECTIVITY_CONFIG: owner previously confirmed only that name removed, other settings preserved and no rebuild. Operator Builds API remains unavailable; no new independent build-secret listing claimed.
- Muse test Vault credential removed, test connector disabled, generator memory/clipboard cleared and normal physical iPhone Today access: owner-confirmed in completed proof cleanup. No connection is recreated here.
- Actual Muse 200/server audit match and two retained-token 401s remain documented. **Early-revocation-before-expiry remains UNCONFIRMED** because original expiry is unavailable. No attempt to reconstruct/extend/replace that credential.

## Next step and release gate

Push this implementation/documentation checkpoint, report blockers, then run npm run check and python tests/muse-retirement-browser.py plus existing owner-auth/navigation regressions once permitted local execution is available. Inspect no config/migration/dependency diff and verify a local Worker dry run as appropriate. Preserve this branch and update its exact test evidence/commit. Request owner approval before merging the fully reviewed commit into main; no automatic deployment, manual Wrangler upload or migration is authorized now. Do not begin Phase 5.6.1B.
