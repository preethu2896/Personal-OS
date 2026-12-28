# Secure mobile credential generator — local review

> **Current workflow:** [Standing owner authorization](../../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


## Deployment update

Owner subsequently approved exact 3080ed8, now automatically deployed and verified. The implementation-only status below is historical. Current evidence, live URL and pending physical acceptance are in [VERIFIED-MUSE-MOBILE-GENERATOR-RELEASE.md](VERIFIED-MUSE-MOBILE-GENERATOR-RELEASE.md). No production credential was generated or provisioned.

## Status and boundaries

Implemented and locally tested on feature/muse-mobile-credential-generator, based on provisioning checkpoint ac7c3d6. Latest fetched main is still 0cf4714. This branch includes previous feasibility/release/provisioning documentation; no history was overwritten. Owner has not approved main merge, deployment or production generation. No Cloudflare account/API or personal records were accessed, no secret configured, no migrations/dependencies/services added. Test credentials exist only in disposable local fixtures.

Review commit is recorded in Git history and the owner report. Exact next task is owner review and merge/deployment approval. Do not start provisioning as part of that approval; coordinate owner readiness separately before generating.

## Implementation

- src/muse-generator.ts serves a self-contained page at `/settings/muse-credential-generator` on the existing HTTPS origin **after an approved future deployment**. It is not live now. No dashboard link or design changed, no general credential-management feature added.
- src/hosted.ts uses the existing signedIn owner check for that one route. Missing/invalid/revoked browser access is rejected; connectivity-only credentials are denied before owner lookup even with an owner cookie. Non-HTTPS, non-GET and query-bearing requests are rejected. No owner auth/session behavior changed.
- Browser-local crypto.getRandomValues fills 48 bytes; base64url yields the required 64 characters after los_probe_. SHA-256 covers the exact full token. The verifier is the existing strict six-field descriptor with a fresh UUID and 60-minute lifetime. Nothing is generated on load, reload or Back.
- Explicit readiness checkbox plus Generate tap; independent verifier/token Copy buttons keep Safari gesture requirements intact. No raw-value reveal UI, text input, export, automatic upload, clipboard read, network or persistent storage call exists. The page never provisions Cloudflare itself.
- Token/descriptor remain in an IIFE closure, byte arrays are overwritten best effort, Clear discards references and attempts a gesture-driven clipboard overwrite. Safe status messages never contain credential values. Copy failure never reveals/downloads the token. Clear cancels pending generation, and the epoch check prevents late digest completion restoring state.
- Absolute expiry plus elapsed monotonic time prevent a backwards clock adjustment from extending the one-hour session. Excess clock reversal also clears memory. Expiry is checked on copy, visible interval and return from hidden; no background work while hidden beyond an idle timer check.

## Isolation and lifecycle trade-offs

Hash-only script/style CSP, default-src/connect-src/worker-src/form-action/base-uri/object-src none, frame-ancestors none; DENY, nosniff, no-referrer, same-origin opener/resource policies and clipboard-read disabled. Page/CDN no-store. No third-party or app shell scripts and no external resource requests. The script does not navigate or change history; URL never contains credential state.

Root service worker explicitly returns without respondWith/cache lookup for this exact route. It is not in the shell pre-cache list or navigation remapping list; existing known previous SW already excluded unknown paths. New SW registration is blocked by the helper CSP and not attempted. A previously installed root worker can still control the document: CSP cannot disable that fact or defend against compromised same-origin code. Browser tests cover the current active worker, network-only handling and no cached/offline helper. No global cache clearing or unregistering, which would disrupt the existing PWA.

Visibility hidden alone does NOT clear memory: Safari app/tab switching must retain the token for Cloudflare/Muse handoff. On return, expiry is rechecked. pagehide clears memory on navigation; persisted pageshow clears again for BFCache restoration. Refresh/Back/eviction never recovers credentials or generates replacements. iOS can discard a tab during switching: then remove any saved verifier and restart only after coordination. Do not add browser storage to mask this limitation.

Memory erasure, clipboard erasure/history, OS swap, browser snapshots and malicious extensions/first-party code/device malware are not guaranteed protections. Automatic expiry/navigation cleanup cannot reliably overwrite the clipboard without a gesture; the page warns the owner to tap Clear or copy harmless text manually. Clear is not server revocation. The helper uses no clipboard fallback, analytics, recording or telemetry.

## Local evidence

- Strict application TypeScript and **50/50** application/security tests passed (five new tests). Exact generated token/verifier compatibility is tested by an actual call through connectivityRequest using a disposable mock audit adapter; owner route checks use an ephemeral migrated D1 fixture. Missing/invalid/revoked session, probe credential, HTTP, method/query rejection, CSP hash and no-store checks passed.
- New tests cover no automatic generation, readiness gate, Web Crypto invocation, exact encoding/hash/lifetime, copy separation, hidden/visible preservation, expiry/monotonic/clock reversal, pagehide/BFCache, blocked clipboard and cleanup during pending digest. No raw values are printed or snapshotted.
- Chromium localhost tests at **1440×900, 390×844, 320×720** passed: actual hash-CSP execution, owner rejection, active service worker, no helper cache entry/offline response, no requests during generation/copy, no localStorage/sessionStorage/IndexedDB, hidden-tab surrogate, refresh/Back, no overflow and buttons at least 44px. Clipboard inspection uses a test-only in-memory stub, not the production app; tests do not export cookies, traces, videos or credential screenshots. Test HTTP transport maps to an HTTPS Worker request internally and localhost is a secure browser context. This does not prove physical HTTPS Safari clipboard behavior.
- Existing trusted-browser fixture suite tests desktop/phone direct access, refresh, Back, silent renewal, offline reopen, unauthorized rejection, cross-profile synchronization and isolated revocation: passed. Cached startup/retry regression passed. Existing five deployment safeguards and exercise-viewer strict types passed. Cloudflare dry-run succeeded, never deployed.
- Initial restricted-sandbox test/build invocations could not open local sockets/spawn subprocesses. Re-runs with local execution permission passed. A test-fixture syntax error was corrected before the successful suite. No remaining observed test failure. These are local checks, not production acceptance.

Commands: npm run check; npm run test:deployment; npm run test:exercise-types; npm run deployment:dry-run; python tests/muse-generator-browser.py; python tests/keys.py; python tests/startup.py. Disposable fixture host and database do not read private operator configuration. Three no-credential screenshots are under docs/review/muse-mobile-generator/.

## Size and infrastructure

See docs/performance/MUSE-MOBILE-GENERATOR.json. Identical local esbuild comparison with 0cf4714: +4,562 bytes raw / +2,011 gzip. Self-contained page 7,326 raw / 3,121 gzip bytes; zero extra asset requests or post-load app network calls. Wrangler dry-run total 927.78 KiB / gzip 156.77 KiB. Different bundler flags mean these totals are not directly comparable with the receipt's esbuild totals. No new database queries beyond existing owner-session verification; static CSP hashes are computed for rendering. No production Worker CPU/billing measurement claimed; no purchases or deployment incurred.

## Exact future owner procedure

1. Wait for reviewed merge and automatic deployment approval, then verify active code/bindings/authentication. Open the route in the existing trusted iPhone Safari browser. If its browser is not authorized, stop; do not replace authentication or export trusted-browser credentials. The helper contains no sign-in redirect or cookie-renewal flow.
2. Prepare Muse's genuine secure-entry link and exact connector from MUSE-CONNECTIVITY-IPHONE-PROCEDURE.md; prepare Cloudflare life-os-today → Settings → Variables and Secrets → Add → type Secret → name MUSE_CONNECTIVITY_CONFIG, leave value empty. Confirm no existing verifier unexpectedly exists. Turn off Handoff/Universal Clipboard, screen recording/sharing and clipboard managers; keep clock automatic.
3. Physically confirm non-secret page layout and clipboard permissions first. Only when ready, check the preparation box and tap Generate. The timer starts now; no values go to the operator.
4. Tap Copy verifier and paste only into Cloudflare's Secret value; Deploy that configuration change. Operator verifies unchanged code and existing bindings/secret names. Version ID alone can change with settings; do not deploy old code or alter other bindings.
5. Return to helper, tap Copy credential, paste only into Muse Secure Vault (without Bearer prefix), save, return and tap Clear. Token is never shown in this helper, chat, repo, URL, log, file or screenshot.
6. Have Muse send the documented exact connectivity-only POST; correlate UUID/time with actual non-personal audit metadata. Retry UUID, check generic denied personal-route responses only through an approved controlled negative test, not a broadened normal connector. No source/provider data access.
7. Delete only MUSE_CONNECTIVITY_CONFIG and activate the configuration update. While Muse still holds the old token, retry and prove 401 even for the successful UUID. Then delete/disable only this test connector/Vault credential. Clear clipboard; leave existing other connections and owner authentication untouched.
8. If token is lost, generation fails, clipboard fails, tab is evicted, or time runs out: remove the verifier and incomplete connector before any restart. Never persist a recovery copy or extend expiry.

## Remaining physical/production acceptance

Physical iPhone Safari clipboard writes, app switching/eviction, safe-area appearance, real Cloudflare mobile secret paste/Deploy, Muse Vault surrogate/request compatibility, genuine Muse-origin response/audit correlation, actual-key denied data routes, revocation and unchanged production owner access remain PENDING. No production credential or secret exists from this work. Live Muse/provider scope remains connectivity only. No Gmail/Health/Nutrition/Dodo operations enabled.

## Removal/disablement plan

After the proof: revoke verifier and remove test Vault entry first. On an approved follow-up code branch remove generator import and route handling from hosted.ts and delete muse-generator.ts; retain the SW network/cache exclusion defensively. Update tests so the retired route returns 404/401 and no page is served. Run safeguards and obtain merge approval, then verify automatic deployment and owner access. No credential state/table/migration exists to clean up. Do not use a whole-app rollback as the routine removal method, or remove the separately approved connectivity endpoint unintentionally.
