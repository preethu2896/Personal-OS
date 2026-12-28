# Live Muse connectivity verified — revocation and cleanup awaiting approval

28 December 2026, read-only check at approximately 05:12 UTC. Owner reports an actual iPhone Muse connector request, HTTPS 200, connected, capability connectivity.check, JSON response and CF-Ray a70e0f0db8b460ad-ORD. No raw credential, authorization header or verifier value is recorded here.

## Server-side evidence

A metadata-only SELECT against training_assistant_audit for the supplied UUID returned exactly one row:

- request_id: d4773f63-1346-4097-967d-4dec85a8486b
- resource: connectivity
- action: check
- status: 200
- at_ms: 1798434628908, exactly 2026-12-28T05:10:28.908Z (10:40:28.908 AM IST)

The diagnostic SELECT reported zero rows written. Audit UUID/status/time corroborate the owner's real Muse response. CF-Ray and transport headers are owner-provided evidence, not fields stored in this audit table. No rejected request header, secret or personal record was read.

Active version: 1ba7fb01-2af4-42fc-ba79-be2745cf6b32 at 100%, deployment d2713d63-286e-4c93-a9d4-b02649886752. This is the owner's runtime-secret configuration revision, not a new application-code release. The active Worker module still exactly matches approved 3080ed8 (code checksum 8f7767ccb683414abeff0ab7b64697876079425bf747690b4f05f3c639579c0d). MUSE_CONNECTIVITY_CONFIG is present as a runtime Secret. Existing binding/config comparison matches the prior approved baseline after excluding this new binding, binding ordering and deployment annotations. No code/auth/database change or new grant was made by this verification.

## Scope and preservation

The approved handler validates the dedicated verifier and strict body, grants only connectivity.check, returns only the five non-personal response fields, and accesses only connectivity audit metadata for replay/rate accounting. Successful response and audit confirm authorization was valid at that request's server timestamp, not that it remains unexpired now. The handler does not enable Training, Nutrition, email, financial or general assistant operations. Reserved connectivity tokens are denied on other routes before owner-data lookup.

Existing authentication implementation and runtime settings/bindings remain unchanged. Personal tables were neither queried nor modified during this verification. This operation's implementation does not access personal records; a new byte-for-byte inventory of all personal records was deliberately NOT performed. Prior owner-device authentication/physical sync results remain historical; no new owner session or personal-data check was initiated here.

The mistaken build-time secret is reported by the owner; its value was not retrieved, inspected or copied. Its presence/removal is not claimed independently verified in this checkpoint. No production mutation, deletion, migration, purchase, credential rotation or redeployment was performed. Only permanent documentation/checklist is changed on the existing non-production checkpoint branch.

## Acceptance status

- Verified: owner-run real Muse HTTPS request, exact server audit UUID/status/time, connectivity-only capability, unchanged approved code/auth and existing runtime bindings.
- Previously verified: local security tests including scope rejection and expired/revoked handling, unauthorized live calls, production generator isolation/headers and automated mobile layouts.
- Pending: same-UUID replay evidence from real Muse; actual valid-token denied data-route test if separately approved (not executed implicitly); actual server-side revocation before expiry; old-token 401 after revocation; removal of mistaken build secret, Vault entry/helper state and clipboard; temporary generator retirement by reviewed code release; owner confirmation of normal trusted-browser access after cleanup.
- Owner has demonstrated the iPhone generation/Vault/request path end-to-end. This does not independently certify every Safari eviction/BFCache/clipboard boundary from the original physical checklist.

The milestone is not fully closed until the revocation/cleanup acceptance evidence exists. No provider synchronization or broader permissions are accepted by this success.

## Exact revocation test — perform only after owner approval

1. Coordinate while the one-hour credential is still valid. Muse retains the current Vault entry and approved descriptive User-Agent. Make one real fresh-UUID connectivity-only POST immediately before revocation; require actual HTTP 200. If it is already expired, stop and label live revocation-before-expiry unverified; do not extend expiry or generate a replacement under this instruction.
2. Owner/operator records the active code/bindings and confirms no unrelated change is pending. Cloudflare → Workers & Pages → life-os-today → Settings → Variables and Secrets (Production Runtime) → Edit. Remove **only MUSE_CONNECTIVITY_CONFIG**, then Deploy that secret-only configuration update. This is an intentional configuration deployment requiring approval, not a manual Wrangler application upload. Do not delete other secrets or alter DB, ASSETS, routes or build configuration.
3. Verify the secret is absent on the newly active version, code is still 3080ed8-equivalent and all other runtime bindings/settings are unchanged.
4. BEFORE deleting the Vault entry, have Muse actually send the same successful requestId d4773f63-1346-4097-967d-4dec85a8486b, then a fresh UUID, using the retained old credential. Expect HTTP 401 and JSON error unauthorized. Preserve only safe request IDs/time/status/CF-Ray/error code. This must be a real outbound request, not a helper's offline/simulated rejection or deliberate credential omission. Intentional revocation mode must not fake success or rejection. A 403/1010 is an edge-client failure, not successful application revocation evidence.
5. Correlate actual responses with active-secret absence and the immediately preceding valid request. Natural expiry alone is not revocation proof. If setup crossed expiry, disclose that causal limitation; never relabel expiry rejection as verified early revocation.
6. Only after actual rejection evidence, disable/remove this test connector credential from Muse Secure Vault. Do not remove unrelated Personal/Korvio Gmail or Apple Health connections. Clear generator memory/clipboard with its explicit button and close its tab. If clipboard overwrite fails, copy harmless text manually. No token backup or recovery file.
7. Owner opens ordinary Today/Settings through the existing trusted browser to confirm normal access; share only the outcome, not personal screenshots/records. Operator checks preserved runtime bindings/code, without querying personal data.

No step above has been executed by this documentation update. Approval must precede removal, deployment or credential changes.

## Mistaken build secret cleanup — approval required

Separate from runtime revocation, open the same Worker → Settings → Builds → Build variables and secrets (label may be Variables and secrets within Builds). Locate and delete **only the mistakenly added MUSE_CONNECTIVITY_CONFIG** build secret, then save. If the name/location does not match, stop rather than guessing. Do not reveal its value or open raw build logs; secret presence is checked by name only.

Preserve LIFE_OS_D1_DATABASE_ID, LIFE_OS_APPROVED_MIGRATIONS_SHA256, pinned Node version, SKIP_DEPENDENCY_INSTALL, managed deployment credentials, GitHub connection, main-only/preview guards and exact build/deploy commands. Do not click Retry build, Redeploy, run Wrangler or push main. If dashboard saving explicitly triggers a build, pause and request approval for that separate action. Verify name absence afterward. Removing only a build secret is NOT runtime revocation: both locations require separate confirmation. No secret purge from source/history is needed unless actual leakage is discovered; none is established here.

## Temporary generator retirement

Runtime/Vault/build cleanup does not remove the helper page. Prepare a separate reviewed branch to remove its import, route and module, retain the defensive SW network/cache exclusion, update retired-route and deployment tests, then request merge/deployment approval. Verify automatic deployment and owner authentication. Do not use whole-app rollback or restore D1 as routine cleanup. No generator storage table/migration exists. Keep the connectivity endpoint disabled by absent verifier; do not grant permanent access or broaden scope.

Exact next step: owner approves the coordinated revocation-only test and named setup cleanup. Do not change anything in production until then. The one-hour expiry remains unchanged; do not claim it was extended or reset.
