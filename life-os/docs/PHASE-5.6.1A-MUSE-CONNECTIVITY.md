# Phase 5.6.1A — Restricted Muse connectivity proof

> **Current workflow:** [Standing owner authorization](../../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


## Scope and continuity

Feature branch: `feature/muse-connectivity-proof`, based on main `e9070b9`; feasibility commit `005d505` was fast-forward incorporated without rewriting it. Initial local tree was clean. Existing pages, shared records, trusted-browser authentication, migrations and Dots' deployment settings remain unchanged.

**Gates:** implementation/local testing/checkpoint pushes are authorized. Main merge needs owner approval. Production credential creation/provisioning needs a separate explicit approval after deployment. No manual application deployment, migration, provider account connection or personal-data test is authorized by this milestone.

## Chosen transport

One HTTPS/JSON POST with a dedicated Bearer credential. The owner confirmed Muse's Custom Connector supports `auth_scheme: api_key` and `placement: bearer_header`; this is account-reported compatibility, not a successful Muse request. Official Muse custom API/CLI and secure credential handling were reviewed in [Phase 5.6.0](PHASE-5.6.0-MUSE-FEASIBILITY.md).

No MCP or Poppy implementation is added. Those would add discovery/OAuth/session/transport complexity with no need for this one operation. If the supplied Muse setup cannot send the specified request securely, stop the setup and investigate; do not call an ordinary POST endpoint an MCP server or use an owner browser session instead.

## Operation and response contract

Deployed URL: `https://life-os-today.preethambhandary384.workers.dev/api/muse/connectivity`. Exact approved release 0cf4714 is verified; no production verifier is configured, so requests currently receive 401.

- Only `POST`, HTTPS, JSON (optional UTF-8 charset); no query parameters.
- Maximum request body: **512 UTF-8 bytes**, checked while streaming even without Content-Length.
- Authorization: `Bearer` followed by a dedicated token matching `los_probe_` plus 64 URL-safe random characters. No cookies, source identifiers, admin keys or other credentials.
- Strict JSON: `operation` exactly `connectivity.check`, `protocol` exactly `life-os-connectivity/1`, and `requestId` a newly generated UUID. Unknown fields are rejected.
- Successful JSON contains **only** `status: connected`, `protocol: life-os-connectivity/1`, `capabilities: [connectivity.check]`, the same `requestId` and `serverTime` (UTC ISO timestamp). These describe connectivity, not provider sync or personal-data permission.
- Errors are constant JSON codes: unauthorized (401), connectivity_scope_only (403 on other paths), invalid_request (400), json_required (415), request_too_large (413), method_not_allowed (405), https_required (426), rate_limited (429), unavailable (503). No parser/SQL/stack/configuration details or submitted data are echoed.
- All responses are no-store; no session cookie is issued. CORS access is not enabled: this is a server/tool connection, not frontend credential storage.

## Credential isolation and safeguards

`MUSE_CONNECTIVITY_CONFIG` is an **optional Worker secret binding** holding a strict versioned verifier descriptor: `version=1`, opaque UUID `credentialId`, lowercase SHA-256 `tokenSha256`, `enabled`, and integer UTC epoch-millisecond `issuedAt`/`expiresAt`. It contains no raw Bearer token and is never returned. Maximum lifetime is 24 hours; recommend **60 minutes for the initial proof**. Missing/malformed/disabled/expired/not-yet-valid descriptors fail closed; a removed or rotated verifier rejects old tokens. No descriptor/credential is provisioned by this branch.

No owner or Training credentials/grants are reused. A request carrying the reserved `los_probe_` credential family in Authorization or x-api-key is explicitly rejected on **every other route**, before personal authentication, database or assets access—even if an owner cookie is also attached. Nutrition stays disabled and Training scopes are unchanged. The descriptor cannot supply additional scopes; the only capability is fixed in code.

Valid probes access only non-personal metadata in existing `training_assistant_audit`, under a dedicated `connectivity:<credential UUID>` namespace and `resource=connectivity`. No `muse_client`, Training grant, owner, browser session or personal record is read/changed. A minimal timestamp/request-ID audit is the only write. No new table, index, migration, database or service is needed.

An atomic conditional D1 insert caps **10 new probes/minute/credential**, including concurrent requests across isolates. Reusing a requestId within ten minutes returns the original server timestamp and creates no second audit row. After that window it is a new read-only probe, not a permanent business-command receipt. Authentication/expiry is checked before replay, so a revoked/expired key cannot retrieve a cached success. Metadata remains for owner-approved audit retention; no cleanup job or deletion of existing audit rows is introduced.

A bounded 256-entry, memory-only per-IP pre-auth counter adds best-effort protection (60 attempts/minute/warm isolate). It is **not a global distributed IP/WAF limit**. Invalid credentials do not write D1. Existing Cloudflare request quotas still apply; this is not a guarantee against distributed denial of service. There are no cron jobs or background tasks.

## Secure provisioning plan — not executed

1. Obtain separate explicit owner approval to provision this production credential. First verify the approved feature is deployed by the existing GitHub→Cloudflare workflow and identify the existing Worker/account using the private operator runbook. Do not create a Worker or database.
2. Choose a secure local credential generator/password-manager workflow that can produce the raw high-entropy token **and its SHA-256 fingerprint in memory without printing/logging/exporting the raw value**. The raw token is pasted only into Muse's secure entry page and stored in Muse Secure Vault. Never put it in chat, terminal output/history, source, Git, frontend/browser storage, environment files, screenshots or logs. Do not ask Muse's model to hash a vault surrogate; a surrogate is not the real token. Approve the precise secure generation/handoff mechanism in the provisioning session before creating the credential; it is intentionally not run or guessed here.
3. The operator receives only the verifier fingerprint, not the raw token. Hash the exact UTF-8 token including `los_probe_`, without `Bearer ` or whitespace. Prepare the strict descriptor with an opaque new credential UUID, current issuedAt and a 60-minute expiry. Do not publish the descriptor or hash in the repository/report.
4. Using the existing authorized operator environment and existing private config, put the descriptor through Wrangler's secure secret prompt for `MUSE_CONNECTIVITY_CONFIG`. For example, after approval only: `./node_modules/.bin/wrangler secret put MUSE_CONNECTIVITY_CONFIG --config <existing-private-operator-config>`. Paste the **verifier descriptor**, not the raw token. Do not place values in command arguments or environment files, invoke bare deploy, alter bindings, or give this operator access to Muse. A secret update may roll runtime configuration; verify it completed and existing bindings remain unchanged.
5. Owner enters the raw token only at Muse's Secure Vault entry page. Muse tools receive a secure credential reference/surrogate, not a chat-visible token. No raw secret is stored by Life OS.
6. Run the limited test below. Success requires an actual request from Muse to the deployed URL with matching nonce/time—not a local test or an agent assertion. Remove the credential after the proof unless its continued lifetime is explicitly approved.

**Revocation:** disable/remove Muse's connector and, with approved operator authority, remove `MUSE_CONNECTIVITY_CONFIG` using the secret-management interface or `wrangler secret delete MUSE_CONNECTIVITY_CONFIG --config <existing-private-operator-config>`. Confirm the update is active and old credentials now receive 401, including retries. For rotation, use a fresh token/hash/credential UUID and replace only this descriptor. Existing browser devices and Training keys must remain untouched. In-flight requests may finish during runtime rollout; no verifier cache extends validity after the new configuration is active.

## Exact Muse setup — after both approval gates

Use these owner-confirmed field names:

```yaml
provider: personal-life-os
api_hosts:
  - life-os-today.preethambhandary384.workers.dev
auth_scheme: api_key
placement: bearer_header
```

The sole HTTPS origin is `https://life-os-today.preethambhandary384.workers.dev`; if a UI asks for an origin rather than a hostname, use that full origin. No wildcard, Cloudflare API, GitHub, Gmail, Health or additional hosts. Do not place the token in provider metadata or chat; use only the secure entry field.

**Endpoint allowlist:** only `POST /api/muse/connectivity`. Tool name: `check_life_os_connectivity`. Generate a UUID per new check; send the three strict fields listed above. Reuse the same UUID only to retry that same check. Configure no personal read/write tools, even though the API host is the same as the private dashboard.

**Owner test prompt:** “Use only the personal-life-os connectivity tool. Generate a new UUID and call connectivity.check using protocol life-os-connectivity/1. Report only the returned status, protocol, capabilities, requestId and serverTime. Do not read email, Health, financial, task, note or project data; do not call any other endpoint. Never reveal the credential.”

Expected success is the five-field JSON contract above with your exact UUID and a recent server response time. A 401 means stop and check secure provisioning/expiry without sharing the secret; 429 means wait at least Retry-After; 503 means stop/retry later, never fall back to a personal API. Have Muse repeat the same UUID to verify identical timestamp/replay, then test a fresh UUID. Revoke and confirm denial. Do not treat a model-written imitation response as evidence; correlate with the server metadata audit/actual tool response.

The exact Muse field compatibility is owner-reported. Secure header insertion, a deployed success and real Muse execution remain unverified until the later test. No background automation is needed for this proof.

## Acceptance and checkpoints

- [x] Feasibility documentation preserved and feature branch created.
- [x] Endpoint, fixed capability, credential separation, strict validation, non-personal audit/replay and rate safeguards implemented locally.
- [x] Isolated endpoint/security tests: missing/invalid/disabled/expired/rotated credentials, bad verifier/payload/encoding/size/method/query, body cancellation, denied personal routes including owner-cookie combinations, concurrent rate/replay, redacted output and unchanged non-audit tables.
- [x] Full application/security suite (45 tests), five deployment guards, viewer type check and guarded synthetic-binding dry run passed; local overhead measured.
- [x] Tested implementation checkpoints 66c2822 and 3b28272 pushed to the feature branch.
- [x] Owner approved exact 0cf4714; main push and automatic release verified.
- [x] Automatic production deployment verified; verifier still absent.
- [ ] Production credential workflow separately approved and securely provisioned.
- [ ] Actual Muse request and post-revocation denial verified.

Implementation checkpoint `66c2822` was pushed after the five focused security tests. Final review adds the HTTPS assertion, measured overhead and full regression receipt; its exact commit is in Git history and the owner report. Next: owner approval to merge this reviewed feature. Neither complete milestone acceptance nor production security/Muse compatibility is claimed from local tests alone.


## Final verification and measured overhead

- `npm run check`: strict TypeScript and **45** application/domain/D1/asset/security tests passed. The five new connectivity tests cover the endpoint and every personal-route denial before database access. The additional explicit HTTP/426 assertion passed in the final focused run.
- `npm run test:deployment`: **five** guard tests passed. `npm run test:exercise-types` passed. The guarded `deployment:dry-run` exited without deploying, using a synthetic database UUID. Fingerprint remains `536dc992d1b6f1a74a40915edb1cb7836e6a0f6984c062bbe42b82f96d0f3141`; migration 0011 remains latest. Existing deployment configuration/workflows were not edited.
- Local browser suites passed: startup/retry; actual trusted-browser fixture renewal/Back/offline reopen/revocation; shared Today/offline/conflict sync; Health; Planner; Projects; Money; retrospective Training; actual model-only exercise playback/offline cache/disposal; Nutrition at 1440/390/320px. No production URLs or personal records were used. Intentional 503 lost-response and 409 stale-edit responses in fixture suites recovered as expected.
- Identical esbuild flags versus main e9070b9: **+5,469 raw bytes / +1,667 gzip bytes**. Current guarded Wrangler dry run: **918.92 KiB raw / 153.06 KiB gzip**. The esbuild comparison and Wrangler packaging are different measurements, not interchangeable upload deltas.
- Probe request/response bodies measured **121 / 187 UTF-8 bytes**, excluding HTTP headers. Fresh success: **one** audit-only D1 statement; replay: **two**, with no second record. In the measured sample, D1 reported at most **13 rows read / 2 rows written** (index accounting included); this is the sample result, not a universal bound.
- Local Node/Miniflare timing, five warmups and twenty samples: **19.8 ms p50 / 23.6 ms p95 wall time**. Ordinary non-probe credential guard averaged **0.70 microseconds** locally and does no database work. These numbers are **not Cloudflare CPU**, actual Muse latency or physical-device measurements; Free CPU headroom still needs post-deployment telemetry. Machine-readable results and reproducible local scripts are in `docs/performance/MUSE-CONNECTIVITY.json` and `scripts/measure-muse-connectivity.*`.
- No dependency, migration, paid service, replacement Worker/database, background job or frontend change. Expected incremental cost target: **₹0 within existing Free quotas**, not an audited billing guarantee. Probe audit/index writes count toward D1 usage. Initial 60-minute credential lifetime limits the proof window; authorization remains absent until separately approved provisioning.

## Acceptance state at pre-release handoff (historical)

Implemented locally: yes. Automated security/regression checks: passed. Feature checkpoints: pushed (final hash in owner report). Production deployment: **not attempted / awaiting merge approval**. Production credential: **not created or provisioned**. Real Muse request, secure header insertion and production unauthorized-data denial: **not yet physically verified**; only isolated boundary tests passed. Overall milestone acceptance remains pending these later stages. There is no outstanding local test failure, and no claim of a live connection.

Exact next action: approve or request changes to the feature branch. After approved merge, verify the existing automatic Cloudflare deployment first. Only then request separate approval for the precise secure credential generation/verifier handoff and production provisioning workflow, followed by the owner's real Muse test. Do not paste a token into chat or start Gmail/Health/Nutrition/general assistant work.


## Subsequent approved release

Owner approved merging exact 0cf4714, and automatic Cloudflare build 2fb217df-cf8d-48dc-a4fa-3572c939ed47 succeeded. Active version ed08eea7-6895-4fac-b649-464884fb5372 receives 100% traffic and exactly matches the approved local Worker artifact. Live denial/owner-access checks and unchanged data/bindings/permissions were verified. See VERIFIED-MUSE-CONNECTIVITY-RELEASE.md for the release receipt and MUSE-CONNECTIVITY-PROVISIONING.md for the precise proposed future setup. Production credential and real Muse success remain pending separate owner approval; the historical handoff above is superseded only for the now-verified deployment stage.


## Final lifecycle status

Phase 5.6.1A hosted retirement is complete: exact live success/audit, subsequent runtime removal and two real retained-token 401s, owner-confirmed Vault/build/clipboard cleanup, and automatic retirement release 1ffbae9. See VERIFIED-MUSE-GENERATOR-RETIREMENT-RELEASE.md. Early-revocation timing remains explicitly unconfirmed, not retroactively cleared. Historical pending stages above are superseded only by their actual later evidence. No broader data permission/provider integration follows. Standing authorization governs routine releases; Phase 5.6.1B needs only its scope/plan approval before end-to-end execution.
