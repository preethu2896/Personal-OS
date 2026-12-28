# iPhone-only connectivity credential procedure — reviewed proposal, not executed

**Retirement update:** The completed temporary proof is revoked/cleaned up. Retirement is implemented on feature/retire-muse-credential-generator but is NOT merged/deployed; see MUSE-GENERATOR-RETIREMENT-REVIEW.md for completed local verification and pending merge/deployment approval. Prior generation/setup instructions are historical and must not be executed without new approval.


## Local implementation update

The helper is now implemented and locally tested on the dedicated feature branch; it is not merged or deployed. See [MUSE-MOBILE-GENERATOR-REVIEW.md](MUSE-MOBILE-GENERATOR-REVIEW.md) for tests, exact owner steps and remaining physical acceptance. Statements below saying no reviewed page exists describe the investigation baseline; no page exists in production yet. No production credential has been generated or provisioned.

## Decision and evidence

The owner confirms Muse's iPhone app can create the custom connector and provide its Secure Vault entry link, with surrogate substitution for HTTPS requests. These are owner-reported capabilities, not an independently observed successful Life OS request. No laptop is required on the Muse side.

A browser-local generator is technically feasible: Web Crypto `getRandomValues` produces cryptographically strong random bytes, `subtle.digest('SHA-256', ...)` implements the existing verifier, and Safari supports clipboard writes from a user gesture in a secure context. These primitives and the exact server format were checked, not a live credential. No credential was generated.

**There is no reviewed generator page in the current deployment.** This is a procedure/design checkpoint, not a ready-to-open setup URL. Do not paste JavaScript into the address bar or console, use a third-party generator, or open a downloaded HTML file in iOS Quick Look and assume HTTPS/Web Crypto/clipboard behavior. A small reviewed helper on the existing Life OS HTTPS origin is recommended; it requires separately reviewed code, tests and approved automatic deployment before this procedure can run. It introduces no new service, database, subscription or account. A truly local file/data URL on iPhone is not the verified delivery method.

## Required helper properties — not implemented

- A dedicated owner-protected setup page on the existing Worker, separate from the normal dashboard. Do not change trusted-browser authentication or create a public secret-generation endpoint.
- Self-contained reviewed code; no analytics, external scripts, fonts, remote dependencies, forms, links carrying state, telemetry or error reporting. After loading, no network operations. Page-specific CSP with `connect-src 'none'`, `form-action 'none'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, and a hash-authorized script, not `unsafe-inline`. Do not load the usual app scripts.
- `Cache-Control: no-store`, no-referrer, no storage APIs/downloads, no service-worker registration or service-worker caching/interception of the helper. Review the existing root service worker and explicitly exempt the route before calling this isolation verified. CSP is defense in depth, not protection against compromised first-party code, browser extensions or device malware.
- Only explicit **Generate**, **Copy verifier**, **Copy token to Muse**, and **Clear** actions. No automatic generation on opening, refresh or restoration. No raw token in the DOM, input value, URL, console, exception text, network requests, screenshots or diagnostic output.
- Exactly 48 CSPRNG bytes encoded as base64url without padding: 64 characters, prefixed `los_probe_`. Hash UTF-8 of the complete token (including prefix; excluding `Bearer ` and whitespace), yielding 64 lowercase hex characters. Generate an independent UUID. Descriptor fields: `version: 1`, `credentialId`, `tokenSha256`, `enabled: true`, `issuedAt` in UTC epoch milliseconds, `expiresAt = issuedAt + 3600000`.
- Token and descriptor remain in a private in-memory closure. No persistent files, cookies, local/session storage, IndexedDB or caches. Compute the hash first; each later clipboard copy uses its own fresh button tap, avoiding Safari gesture expiry across an awaited digest. Never read the clipboard. Copy failure must fail closed, with no display-token fallback.
- Clear overwrites the clipboard with harmless text under an explicit tap, drops references and zeroes byte arrays best effort. JavaScript cannot guarantee memory erasure or prevent OS swapping/session snapshots; the promise is no deliberate application persistence. Hidden pages must stop work but cannot automatically delete state just because the owner switches to Cloudflare/Muse. Refresh/tab eviction loses the token; never persist it for recovery.
- Use a real reload/back/eviction test, static source review, intercepted network/storage checks, deterministic non-secret format fixtures and physical iPhone paste checks before generating a real credential. Browser emulation alone does not validate iOS clipboard, app switching or the owner's dashboard.

## Owner preparation — no credential yet

1. Open Muse's genuine secure-entry link from its official app, and prepare the exact connector below. Do not send that credential-entry link into chat or use links supplied by third parties.
2. In Safari, sign in to the existing Cloudflare account. Open Workers & Pages → life-os-today → Settings → Variables and Secrets → Add. Confirm type **Secret** and name `MUSE_CONNECTIVITY_CONFIG`; leave Value empty. If that name already exists, stop rather than overwrite it. If controls are hidden, use Safari's Request Desktop Website; stop if they still cannot be reached.
3. Close screen sharing/recording. Turn off Settings → General → AirPlay & Continuity → Handoff (label varies by iOS) to prevent Universal Clipboard transfer; avoid third-party clipboard managers/keyboards. Keep the phone locked when unattended and its clock automatic. Neither an HTTPS page nor JavaScript can guarantee the system clipboard is never persisted by iOS or other installed software.
4. Operator records the active Worker code version, existing bindings/secrets and deployment settings without reading records. Confirm the reviewed helper is deployed and works on this iPhone using non-secret fixtures. Only then owner says **Ready to generate and enter in Muse**. No timer starts during preparation.

## Coordinated handoff — future action only

1. Owner taps Generate on the reviewed helper. The 60-minute clock starts at generation, not at Cloudflare save or Muse entry. Nothing is transmitted. No screenshot, copy to Notes or download.
2. Tap Copy verifier; paste only this JSON into the prepared Cloudflare Secret Value. Choose Deploy as documented. This is a configuration deployment, not a request to upload/rebuild application code. Preserve every other secret, DB/ASSETS binding and route.
3. Operator compares deployed code and existing bindings/settings against the immediately preceding baseline; a version ID can change because secrets changed. A changed version ID alone does not prove code replacement. Stop if code or unrelated settings changed. Do not roll back to a stale application version or run Wrangler deploy.
4. Return to the helper. Tap Copy token to Muse; paste directly into Muse's secure credential field (no `Bearer ` prefix), save, then return and tap Clear. Do not show the token on screen or submit headers/traces to chat. The two clipboard values must not be mixed up.
5. If Safari evicts/reloads the helper, clipboard copy fails, or time expires, remove the verifier first and disable the incomplete connector. Never recover the token from history, files or messages. A new generation is a new credential; coordinate before restarting.
6. Muse sends the connectivity request below. Correlate returned request ID/time with actual server non-personal audit metadata. Retry the same UUID within ten minutes to confirm the same serverTime; use a fresh UUID for a new check. Missing/invalid/expired/revoked credentials must be rejected. Verify actual-token personal-route denial using an owner-approved controlled negative test and generic denial only, never retrieving data. The normal connector remains allowlisted to the connectivity endpoint only.
7. Revoke immediately after testing: Cloudflare Worker → Settings → Variables and Secrets → Edit → remove **only** MUSE_CONNECTIVITY_CONFIG → Deploy. After configuration activation, have Muse retry with the old Vault credential; expect 401, including for a formerly successful requestId. Then remove/disable only the Life OS test connector/Vault entry and clear clipboard/helper. Do not remove the Vault token before the revocation request, otherwise rejection would not test the old credential. Expiry is a fallback, not revocation evidence. Check unchanged owner authentication without retrieving unnecessary records.

Cloudflare officially documents these dashboard controls but does not separately guarantee every current mobile layout. Actual iPhone form access, paste, Deploy and subsequent activation remain physical tests. If the owner can open Add now without filling anything, readiness can be checked without generating a credential or changing configuration.

## Exact connector contract

Owner-confirmed configuration (not a live connection):

```yaml
provider: personal-life-os
api_hosts:
  - life-os-today.preethambhandary384.workers.dev
auth_scheme: api_key
placement: bearer_header
```

Only `POST https://life-os-today.preethambhandary384.workers.dev/api/muse/connectivity`, no query string. Required headers below use a placeholder, never a literal credential in tool source. Muse must inject Authorization through its Vault/surrogate mechanism, and redact headers before logging.

```http
Authorization: Bearer <secure-vault-injected-credential>
Content-Type: application/json
```

`Accept: application/json` is optional. No browser cookies, x-api-key, admin token or extra scopes. Maximum body 512 UTF-8 bytes. Exact JSON body, with a fresh UUID replacing this non-secret example per new check:

```json
{
  "operation": "connectivity.check",
  "protocol": "life-os-connectivity/1",
  "requestId": "00000000-0000-4000-8000-000000000001"
}
```

Expected HTTP 200 response shape; time below is illustrative, not observed evidence:

```json
{
  "status": "connected",
  "protocol": "life-os-connectivity/1",
  "capabilities": ["connectivity.check"],
  "requestId": "00000000-0000-4000-8000-000000000001",
  "serverTime": "2026-12-28T12:00:00.000Z"
}
```

Returns only these five fields, never personal records or internal identifiers. Response is no-store. With valid authentication: wrong payload/query gives 400, wrong method 405, wrong content type 415, oversized body 413. Missing/invalid/expired/revoked/unconfigured credential gives 401 `{"error":"unauthorized"}`; a probe credential on other routes is denied 403. Ten new checks/minute per credential; 429 requires respecting Retry-After. A 503 is not permission to try another endpoint. No scheduler/provider operation is authorized.

Safe Muse prompt: Use only personal-life-os connectivity.check; send the exact protocol and a fresh UUID. Report only the actual five response fields. Never report headers, credentials, full traces or connected-source data.

## Verification status and references

Verified now: repository request/config schemas, exact token algorithm compatibility by inspection, official Web Crypto and Safari clipboard requirements, and Cloudflare's dashboard add/delete procedure. Latest fetched main remains 0cf4714. No code, credentials, infrastructure, records, accounts or migrations changed; no new live production verification is claimed.

Pending: implementation/review/deployment approval of the isolated helper, real mobile clipboard/background lifecycle and dashboard save, real Muse-origin request/audit match, actual-key denied data access, revocation and current owner-session verification. No physical iPhone or Muse test has been performed by the agent. No credential was generated, no verifier provisioned, and the expiry clock has not started.

Sources read for this checkpoint:
- Cloudflare official secret management: https://developers.cloudflare.com/workers/configuration/secrets/
- Web Crypto randomness: https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues
- Web Crypto digest and HTTPS requirement: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest
- WebKit official async clipboard/user-gesture and secure-context behavior: https://webkit.org/blog/10855/async-clipboard-api/

Next: owner reviews the helper approach; prepare and test the non-secret helper on a feature branch only after authorization, then seek its merge/deployment approval. Do not generate or provision under this documentation request. Existing one-hour credential approval remains recorded, subject to readiness and this revised mobile procedure review.
