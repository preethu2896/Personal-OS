# Phase 5.6.1B — persistent restricted Muse authorization

**Owner-approved scope; implementation is documented in PHASE-5.6.1B-PERMANENT-AUTHORIZATION-REVIEW.md.** Historical proposal below is retained for context. Existing schema proved sufficient, so no additive migration is required. Once scope is approved, AGENTS.md authorizes implementation, relevant fixes/tests, checkpoints, verified merge, existing automatic deployment and hosted verification without separate routine approval rounds. This plan neither creates credentials nor enables provider scopes.

## Outcome and recommendation

Replace the one-hour test setup with **one owner-controlled, revocable Muse service credential kept in Muse Secure Vault**, managed from existing Settings. Reuse the proven HTTPS API connector with Bearer injection and a descriptive User-Agent. Do not build MCP/OAuth in parallel or assume Muse can programmatically update Vault secrets.

Recommended lifecycle for this single-user deployment: persistent until owner revocation/rotation, with optional owner-selected expiry. That deliberately removes routine hourly provisioning; the security trade-off is a longer stolen-token exposure window, constrained by deny-by-default grants, immediate server-side revocation, write confirmation, rate limits and audit. This policy change is part of the approval decision, not already enabled. If the owner prefers fixed expiry, Settings supports it, but expiry requires another secure Vault entry unless Muse's secure refresh/update capabilities are separately proven. Never promise unattended rotation without that evidence.

One secure owner enrollment is unavoidable because Life OS and Muse cannot share an initial secret by assumption. Enrollment belongs in Settings, not the retired helper. Create locally with Web Crypto, register only a verifier through an owner-authenticated/CSRF-protected operation, paste the raw credential once through Muse's genuine secure entry, then clear. No credential in build variables, temporary MUSE_CONNECTIVITY_CONFIG, chat, logs, source, browser persistence or URLs. No real key during implementation tests. Existing trusted-browser auth is unchanged.

## Scope: one consolidated implementation milestone

1. Shared client/credential verifier, granular authorization and route separation, reused by every new Muse operation. Distinct credential family from los_probe_; no owner/browser cookie or code/admin privileges.
2. Settings-only client enable/disable, individually selectable read/write grants, source/account restrictions, audit history, last-used/expiry display, rotation and revoke. Muse cannot grant itself permissions, rotate its own key, approve its own sensitive writes, manage owner devices or read credentials.
3. Versioned capability/status contract and typed operation gateway. Complete end-to-end low-risk **water, tasks and notes** through existing domain/sync services. Use the same IDs/revisions/receipts as Today/Planner; not another database or a second command implementation. Other adapters and source schemas are prepared/tested only, not silently activated.
4. Reuse existing Training operations and Nutrition domain/validation/ingestion contracts through explicit adapters. No implicit Training permission reuse for Nutrition and no activation of the currently disabled Nutrition authorizer until its specific grants are reviewed/enabled. Generic src/api.ts is a scaffold, not already a live complete data API.
5. Sensitive-action proposals/owner review bound to exact client, requestId, canonical digest, action, revision and short confirmation expiry. Owner approval is via existing authenticated UI; confirm:true from Muse is not authority. Financial settlement/deletion/target changes cannot bypass existing domain safeguards. No Dodo-verification authority is granted to Muse.
6. Free-first observability and usage counters using minimal existing metadata, no new logging service or scheduler. Deny/redact headers/keys/content; no payload dumps or query-embedded credentials.

## Proposed HTTP and ownership boundaries

Use existing host and connector provider personal-life-os, api_key/bearer_header in Secure Vault. Allowlist exact versioned paths, not all host endpoints:

- GET /api/muse/v1/status — safe protocol/client-authorization status, never secrets or personal records.
- GET /api/muse/v1/capabilities — only permitted operation names/schemas; no infrastructure/database identifiers.
- POST /api/muse/v1/operations — strict typed read/write operation envelope, UUID idempotency key, expected revisions and bounded payload. No arbitrary SQL, URLs, executable tools, proxying, file access or administration.

Owner-only credential/grant/confirmation routes stay outside that connector allowlist, authenticate through the existing browser flow and enforce same-origin CSRF protections. Deny service credentials on all browser/admin/data routes not expressly registered, even if a browser cookie is attached. The old POST /api/muse/connectivity stays unchanged/fail-closed with absent temporary verifier; do not revive it as the permanent authorization mechanism.

## Database/services and migration decision

Reuse existing Worker, D1, muse_client, hashed credential storage, receipt/audit and confirmation structures where their semantics fit. Current training_api_key already supports a hash, client, enabled/revoked state and nullable expiry. Expose it through a shared internal credential repository rather than letting its historical name imply Training permission. Preserve existing legacy keys/grants; new client credentials start disabled with zero grants.

Current muse_grant and training_grant have fixed resource CHECK constraints. Source/account-specific operations cannot be safely squeezed into them or handled as unvalidated JSON. Propose **one additive 0012 assistant-grant migration** only if confirmed necessary during schema review: a new client/resource/operation/source-account grant table plus uniqueness/indexes, with no copied/enabled grants, table rebuild, data reset or personal-row updates. State its exact purpose/diff/compatibility before applying; test all eleven existing migrations plus the additive one on disposable D1, verify a current protected recovery option, preserve rollback compatibility, and apply it once under the approved scope—not on every push. Any destructive/high-risk change still needs explicit approval. Do not introduce a second database. Reuse existing receipts/audits unless a concrete incompatibility is shown; avoid unnecessary schema proliferation.

Writes validate and authorize before the shared domain transaction; stable IDs, revision conflicts, per-client UUID+canonical-digest receipts and atomic replay prevent duplicates. Revocation/grants are checked before cached receipts; disabling a key/client stops retries immediately. Rotation keeps the client identity/receipts so retries do not double-write. Bounded streaming body reads, per-client atomic rate limits and indexes protect Free quotas; no claim that a warm-isolate IP limiter is global abuse protection.

## Readiness for subsequent provider integrations (not enabled here)

- **Apple Health:** explicit allowed data-type grants, source identifiers, measurement time/local day/timezone, receivedAt/last-success fields, revisions and history windows. Daily step totals replace the same source/day record rather than add cumulative snapshots. Missing is Unavailable, not zero. Ordinary indoor steps, background/locked-device availability and freshness require actual owner iPhone tests. A normal PWA cannot read HealthKit. Muse-to-Life OS automatic transfer remains provider-specific unverified scope.
- **Nutrition/MFP:** distinguish daily nutrient totals from meal records, known/unknown/estimated fields, source/record IDs and units. Authorized-source lanes and owner-selected precedence prevent importing the same totals plus constituent meals twice; never overwrite manual meals automatically. MFP→Health→Muse completeness/frequency and entitlement remain to be tested.
- **Gmail:** independent Personal/Korvio account restrictions and composite source+account+message IDs. Minimum actionable metadata, permissions/revocation and watermark/correction handling; no full-mailbox retention by default. No sending, mark-read/archive or extra Gmail OAuth authorization in this milestone.
- **Google Calendar:** source/calendar/event IDs, external revision/etag, origin marker and sync cursor prevent duplicates/loops. Real supported operations/background freshness must be qualified; direct provider connection is proposed only where Muse is insufficient, with costs/scopes before implementation.
- **Dodo:** remains direct signed authoritative webhooks, Zipora required at launch, other projects independently associated; verified payment/refund ownership unique across projects. Muse cannot fabricate verified revenue.

Connected services inside Muse are not automatically synchronized. Upcoming source adapters require their own approved scope/field/automation acceptance; the foundation must not claim them connected merely because a persistent key works.

## Acceptance and one-run workflow

- Full application/security/D1 suite, positive/negative scope matrix, cross-client/account denial, expired/revoked/rotated behavior, replay/concurrency, stale revisions, audit redaction and sensitive-action digest/owner confirmation tests on fixtures.
- All six pages, Settings grants and retired helper behavior at 1440/390/320; Today/Planner shared water/task/note records, reload/offline replay/conflicts and cross-profile synchronization. No fabricated production entries.
- Source adapter validation/dedup fixture contracts; no actual email/health records imported. Prove no browser/admin/DB/Git/deployment access, no Nutrition implicit authorization and no restored probe verifier.
- Preserve deployment guards/known-good rollback, push meaningful checkpoints, merge only passing work, observe automatic CI, verify active module/bindings/schema/auth and authorized/denied behavior. Production secret provisioning must be an owner-controlled secure action only after the deployed code/settings path is verified; no key in cloud-terminal output.
- Coordinate **one** owner secure Vault entry and one real end-to-end capability/scope/revocation smoke test when ready. Real personal writes only for genuine owner-requested records; exercise broad/sensitive cases on fixtures. Record automated vs physical evidence explicitly. Do not block independent engineering work while waiting for the owner device.

## Costs, owner actions and limits

No new service, domain, paid Apple membership, subscription, infrastructure or iPhone widget. Existing Workers/D1 Free is reused; incremental ₹0 is a target within quotas, not a billing guarantee. Audit/receipt/grant writes count against D1; measure actual CPU/request/read/write/storage usage after release. Do not upgrade automatically. Earlier official free-tier/provider references are in PHASE-5.6.0-MUSE-FEASIBILITY.md; this plan adds no paid provider dependency.

Owner actions after approval: choose/enable allowed grants in Settings, enter the initial credential once into Muse Secure Vault, and perform the real device smoke test. No passwords, tokens or raw source records in chat. Cloudflare/GitHub administration credentials are never supplied to Muse. No repeated routine implementation/merge/deploy approval is needed. A different scope or unproven OAuth/Vault-refresh mechanism would be a new consequential decision.

## Decision requested

Approve this consolidated foundation scope and recommended persistent-until-revoked, deny-by-default credential policy (or choose fixed expiry with the disclosed re-entry trade-off). After that approval, implement/test/merge/deploy/verify end-to-end under standing authorization. Do not begin Phase 5.6.1B before the decision. Full conversational coverage/provider automation remains subsequent scope, not hidden inside this foundation milestone.
