# Verified mobile generator release — physical acceptance pending

> **Current workflow:** [Standing owner authorization](../../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


Verified 28 December 2026. The owner approved exact feature commit **3080ed8211b6b3d11997aed6d4bba867bedbe6df** for main and automatic deployment. Latest fetched main was 0cf4714, a direct ancestor; the working tree was clean. Main was fast-forwarded to the approved commit and the GitHub push verified. No conflict resolution, manual deployment, migration, secret provisioning or workflow alteration occurred.

## Production evidence

- Cloudflare GitHub check `Workers Builds: life-os-today`: completed, **success**.
- Build: **18853ef2-6bb5-4de0-91ed-d5db1b259e75**.
- Active Worker version: **0b00a091-edde-4c50-891e-b881d9c85ecd**, 100% traffic.
- Deployment: **a4deb097-f978-429f-8435-02113dc466d1**.
- Deployed Worker module exactly matches the approved local Wrangler bundle; code checksum SHA-256 **8f7767ccb683414abeff0ab7b64697876079425bf747690b4f05f3c639579c0d**. This is a code checksum, not a credential.
- Authorized HTTPS generator HTML matches generatorResponse from the approved source exactly. Actual response has hash-only script/style CSP, connect-src/default-src none, frame-ancestors none; private no-store and CDN no-store, no-referrer and DENY. No generated token was present or created.
- The deployed service worker matches the approved file byte-for-byte, including explicit network-only exclusion of `/settings/muse-credential-generator`. Actual offline/browser cache exclusion was tested locally; no production device cache was cleared or unregistered.
- Anonymous generator GET returns **401 owner_required**. Reserved connectivity credential cannot authorize owner data routes (403); missing/invalid/malformed/unauthorized-operation connectivity requests return **401 unauthorized**. No valid Muse credential was used. Without a configured verifier, payload validation branches remain local-test evidence, not live authenticated tests.
- MUSE_CONNECTIVITY_CONFIG remains **absent**. Complete runtime settings compare equal before/after, including DB, ASSETS, compatibility and existing secrets. Exact eleven D1 migration names compare equal; migration-history SELECT reports zero rows written. No personal table was queried or modified, no data import/reset occurred and no permissions were broadened.

## Trusted-browser/application verification limits

A temporary owner verification browser was approved only to test browser authorization and page access. All `/api/**` personal-data requests were blocked in that browser; no personal record retrieval or editing was performed. Existing auth code, main dashboard/sync/page assets and protected asset hashes are unchanged. All six authorized navigation shells passed at 1440/390/320; generator owner access, refresh/Back and no overflow passed. The empty helper was inspected only: **Generate was never clicked**. Its verifier/token buttons stayed disabled at every viewport.

The temporary browser was revoked in a finally block and its generator request then returned 401. Existing owner devices were untouched. These are automated Chromium checks, not the owner's physical Safari/iPhone/PWA acceptance or a fresh live personal-data synchronization test. Existing trusted-browser authentication is verified for authorization/revocation, not by reading a saved record. Auth-only registry/session metadata was created/revoked for this check; personal records were not involved.

Initial default Python/Playwright requests were blocked by the execution environment's network routing/client headers (1010 / unreachable IPv6). Retrying through its required proxy with the established release-check client passed. No Cloudflare security policy was changed to make tests pass. No remaining observed release-check failure.

## Local release checks rerun before merge

- Strict app types and **50/50** application/security tests.
- **5/5** deployment safeguards; unchanged exact main/binding/migration guards.
- Strict exercise-viewer types.
- Disposable Chromium tests at 1440×900, 390×844 and 320×720, including generator copy separation, no storage/transmission, app switching surrogate, refresh/Back, active SW/offline exclusion, touch sizes and overflow.

The prior implementation receipt also records existing owner-auth/sync/startup regressions and local bundle dry-run: docs/MUSE-MOBILE-GENERATOR-REVIEW.md. No actual production credential was generated or provisioned in either checkpoint. The owner reports Muse's connector helper/offline/security/revocation readiness; genuine cross-system execution is still unverified.

## Exact live URL

https://life-os-today.preethambhandary384.workers.dev/settings/muse-credential-generator

Owner session required. Do not send a token in this URL, query or fragment. Opening it alone generates nothing. Prefer the same ordinary Safari browser already authorized for Life OS. If it returns owner_required, stop and report that text; do not clear browser data, request replacement access, reset records or paste authentication material into chat.

## Physical iPhone test — disposable and unprovisioned only

This check does NOT authorize Muse readiness/provisioning. Do not tell Muse to run the connector yet. Never paste either clipboard value into chat, Notes, files, screenshots or logs.

1. Turn off Handoff/Universal Clipboard and screen recording/sharing. Open the URL in your trusted Safari browser. Confirm “Nothing has been generated” and disabled Copy buttons. No Cloudflare secret or Muse credential should be saved during this test.
2. Prepare the Cloudflare settings and genuine Muse secure-entry tabs without filling/saving anything. For this disposable test, tick the readiness checkbox and tap Generate once. Check the 60-minute countdown and enabled separate Copy buttons. The raw credential must remain invisible.
3. Tap Copy verifier, then Copy credential. Confirm each safe success message. **Do not paste either value anywhere.** This tests Safari clipboard-write permission, not actual secure-field paste/Vault substitution. Clipboard failure should report safely without revealing a value.
4. Switch to another Safari tab and/or the Muse app, then return without triggering Muse's connector. The countdown/copy controls should remain available. Safari may evict a tab: if it resets, report that; persistence is not guaranteed and must never be fixed with saved credentials.
5. Tap Clear memory and overwrite clipboard. Confirm disabled Copy buttons and the clear success message. If clipboard overwrite is blocked, copy harmless text manually. No verifier was saved, so this disposable token authorizes nothing.
6. Refresh and navigate away/Back. Confirm no automatic generation and disabled Copy buttons. Do not wait an hour solely to test expiry; elapsed-time/clock behavior has isolated automated coverage and physical timing remains optional. Report only “iPhone disposable test passed” or the safe error/button behavior. Do not send values, full traces or screenshots containing Vault fields.

Wait for the owner's result and explicit readiness confirmation before any real generation/verifier/Vault handoff. A disposable test token must not be reused for the later approved proof.

## Cloudflare mobile dashboard — future configuration only

Use the existing account at dash.cloudflare.com → **Compute & AI → Workers & Pages → life-os-today → Settings → Variables and Secrets → Add**. Dashboard category placement may vary; the existing Worker can be selected directly from Workers & Pages. If needed choose Safari's Request Desktop Website. Stop if the actual controls differ; no guessed alternative.

- Type: **Secret** (runtime, not a build variable or plaintext variable).
- Variable name: **MUSE_CONNECTIVITY_CONFIG**.
- Value, only after readiness: JSON from **Copy verifier for Cloudflare**. It contains version 1, credential UUID, lowercase SHA-256 token verifier, enabled true, issuedAt epoch milliseconds and expiresAt exactly one hour later. Never put the raw token here.
- If this name unexpectedly exists, stop rather than replace it. Preserve every other secret, DB/ASSETS binding, route and build setting.
- Choose **Deploy** to activate this secret-only configuration update only during the later approved provisioning session; a new version ID can result. Compare code and unrelated bindings before proceeding. No manual Wrangler upload or migration.
- Raw credential goes only from **Copy credential for Muse Vault** to Muse's genuine secure field, without the Bearer prefix. Clear after entry. The generator never submits either value on the owner's behalf.

These controls are officially documented, not yet observed on the owner's physical iPhone: https://developers.cloudflare.com/workers/configuration/secrets/ . Exact API request and connector metadata remain in MUSE-CONNECTIVITY-IPHONE-PROCEDURE.md.

## Removal, revocation and rollback

Normal end-of-proof: remove only MUSE_CONNECTIVITY_CONFIG through Variables and Secrets → Edit → remove that secret → Deploy. Verify the old Vault credential gets 401 before deleting/disabling the Muse test credential. Expiry is not a substitute for revocation evidence. Clear clipboard. No other Muse connection, trusted device or key is touched.

Then use a reviewed branch to remove the generator import/route/module, retain defensive SW exclusion, update the retired-route test, rerun safeguards, seek merge approval, and verify automatic deployment. No stored generator records or migration exists to remove. Do not use whole-app rollback for routine helper removal.

Emergency only: stop conflicting automatic builds if necessary and review the recorded prior version **ed08eea7-6895-4fac-b649-464884fb5372** (commit 0cf4714) in Worker → Deployments → Rollback. Verify code/settings/bindings and secret state before activation, confirm existing authentication afterward, and prepare an approved Git revert/fix so main cannot redeploy the unwanted helper. A rollback is not a D1 restore; do not roll back data, run migrations, or silently restore a removed verifier. No rollback was performed for this successful release.

## Next gate and documentation

Production helper deployment is verified. Physical iPhone test, actual Vault entry, genuine Muse request/audit correlation, actual-key personal-route denial, revocation and post-revocation rejection remain pending. MUSE_CONNECTIVITY_CONFIG is absent and no hour-long production credential lifetime has begun.

This receipt/checklist lives on checkpoint/muse-mobile-generator-release to avoid a documentation-only production deployment. Preserve main at the exact approved commit. Next: owner performs only the disposable iPhone test and confirms the result. No broader assistant operations/provider integrations, credentials, migrations or purchases are authorized by this release.
