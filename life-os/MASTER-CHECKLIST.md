# Life OS master implementation checklist

> **Current workflow:** [Standing owner authorization](../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


## Preserved scope

- Existing Today, Planner, Health, Projects, Money, Settings and hosted D1 records remain the shared application.
- Mobile PWA and future Windows widgets remain in scope. Native iPhone widgets are excluded.
- Muse stays the intended restricted data assistant. Live Muse, Apple Health, Gmail and Dodo integration remains a later phase; Zipora Dodo is required for full launch.
- Existing Body anatomy, attribution and actual workout-linked highlighting must remain intact. Physical-device performance and comprehensive anatomical validation remain pending.

## Phase 5.5B.1

- [x] Inspect local Git status: clean; no uncommitted changes to overwrite. Original private deployment workspace retained separately.
- [x] Fetch and review Dots' changes through main commit e3ae0cd.
- [x] Read DEPLOYMENT.md; preserve guarded CI commands, workflow, public binding template and owner-controlled migration fingerprint.
- [x] GitHub reports Workers Builds success for e3ae0cd; preview builds are documented as disabled. No setup or deploy workflow was triggered.
- [x] Create non-production branch feature/training-retrospective-3d.
- [x] Implement retrospective logging as the primary experience, optional duration and optional secondary live mode.
- [x] Verify upstream code and separate model/animation/equipment licences before reuse.
- [x] Map the 127 stable exercise IDs and document matched, unmatched and candidate additions.
- [x] Build a lazy, disposable exercise viewer with honest unsupported states.
- [x] Extend shared assistant operations with permissions, confirmations, audits and idempotency.
- [x] Verify isolated persistence, offline replay, conflicts, PRs, Body highlighting and application regressions at 1440/390/320px.
- [x] Push tested milestones, screenshots, licence findings and exact next steps to this development branch.
- [x] Request owner approval before merging main. No manual Wrangler deployment is authorized in this phase.

## Review checkpoint

Milestones are preserved on feature/training-retrospective-3d: ed2520f (continuity), 30f2027 (retrospective/subset), f15dbf9 (real rendering/API/lifecycle), followed by the final review checkpoint. Reviewed implementation commit: 43ea726f7fc5e76167b0fe2f462868fbd3adad50. The final documentation receipt is in docs/PHASE-5.5B.1-REVIEW.md; its branch-head hash is recorded in the review reply and Git log.

- [x] 33 application/domain/asset tests, 5 deployment guard tests, viewer type checks and guarded dry run passed.
- [x] All 105 selected motions rendered through WebGL; controls, fallback, disposal and cached offline use passed at 1440/390/320px.
- [x] Retrospective and retained optional-live flows, routines, history/PR corrections, offline replay and two-browser sync passed with isolated fixtures.
- [x] Existing trusted-browser access, shared sync, Planner, Health/Body, Projects and Money regression suites passed.
- [x] Screenshot readability review corrected narrow mobile exercise headings.
- [x] Dots' CI/deploy/migration guards and existing Body assets remain unchanged. No production build, migration, database write, new service or account connection was performed.
- [x] Owner approval to merge main and trigger the guarded automatic Cloudflare release.
- [x] After approval: verify GitHub push/build SHA, active deployment, preserved bindings, private access and existing records read-only.
- [ ] Physical iPhone/laptop Training/demo acceptance, GPU/memory/battery testing and comprehensive anatomical validation.

Exact next step: owner reviews this branch, screenshots and docs/EXERCISE-INTEGRATION.md, then explicitly approves or requests changes before main is touched. Do not manually deploy or automatically migrate on a push.

Owner refinement: removed the exercise viewer toolbar/status/footer entirely from the ready view. The model remains interactive; required licences remain bundled. Model-only desktop/mobile verification and asset/bundle checks passed. Next: owner review/merge approval; no main or production change.

Owner explicitly approved merging and deploying the reviewed branch. Approved code checkpoint: a6cdc52517c5792a8d1ee17a6e9389b93e56ba71. Next: push the approved fast-forward merge to main and verify automatic Cloudflare build/deployment, unchanged binding and saved records. No migration is required.

Verified release: main 469b6fe1f34b86f621d64142ac31bc5989fef168, automatic Cloudflare build 9b3662c1-7a82-4e7d-a36d-a29d2b611971 succeeded, active version b494574e-712f-4ef6-b709-a6c5185e6ea6 at 100% traffic. Live 390px owner access/refresh and the model-only viewer passed read-only verification. Existing D1 binding, record aggregates and 11 migrations are unchanged. Next: owner reopens the mobile app and performs physical-device acceptance with real records.

## Phase 5.5B.2 — Nutrition

- [x] Inspect clean local state, fetch latest main, preserve Training release receipt and review deployment runbook.
- [x] Create feature/nutrition-improvements; no production changes or live account connections.
- [x] Verify current official MyFitnessPal/Apple Health/Shortcuts capabilities and limitations.
- [x] Implement shared optional-nutrient records, targets, source selection, totals and import contracts.
- [x] Implement Fueling categories, dates, trends/history, quick manual logging/edit/delete and reusable meals.
- [x] Share authoritative totals/targets with Today; preserve old meals and unknown values.
- [x] Prepare denied-by-default Muse permissions and shared operations without live connectivity.
- [x] Run isolated desktop/mobile/offline/sync/regression tests; preserve Training and Body/demo assets.
- [x] Push tested milestones and final screenshots/report; request approval before main merge.

Next: final edge-case and page/Training regression checks, screenshots and review receipt. No migration will be applied to production in this phase; any necessary schema change needs a separate compatibility/backup/rollback proposal and approval.

- [x] Owner approval to push and merge verified nutrition changes (explicit latest chat instruction).
- [x] Automatic release active and exact source assets/private access/runtime binding/D1 aggregates verified.
- [ ] Cloudflare build job ID/log inspection (current operator authorization returns 403; dashboard sign-in required).
- [ ] Physical iPhone/laptop nutrition/offline/PWA acceptance.
- [ ] Phase 5.6 approval and real MyFitnessPal/Health/Shortcuts/Muse source-field, permission and frequency tests.

Final review evidence: docs/PHASE-5.5B.2-REVIEW.md. Exact next step: owner reviews and approves the nutrition merge; no production or integration changes before approval.

Owner approved push/merge of verified work. Next: GitHub main merge and automatic Cloudflare verification; integration/migration gates remain separate.

Nutrition release `12db7af` is live and read-only verified at all three widths; see docs/VERIFIED-NUTRITION-RELEASE.md. No migrations or personal data writes. Next: physical iPhone/laptop nutrition acceptance using a real meal; external integration approval remains separate.

## Phase 5.6.0 — Muse-first feasibility (documentation only)

This phase supersedes the earlier general push-and-merge instruction: **checkpoint branch only; owner approval required before main merge**. Baseline fetched main: e9070b90be8f1162874f7abee78429adba5512e2; clean initial working tree and existing checkpoint branches preserved. Latest repository migration remains 0011. No production/account/data/schema changes.

- [x] Confirm exact Muse from Meta identity against owner links, official India App Store and Meta publisher. Store version 21.0; installed version unknown.
- [x] Review official custom API/CLI, secure VM, background work, permission/credential and Poppy API/MCP/OAuth documentation.
- [x] Distinguish documented primitives from unverified per-account Gmail/Health fields, background freshness and source exports.
- [x] Recheck MyFitnessPal API/export/Health limitations and Google/Cloudflare pricing; ₹0 incremental cost remains a target, not a promise.
- [x] Audit existing assistant routes: generic scaffold is not mounted; Training handler exists; Nutrition authorization remains disabled; broad page control is incomplete.
- [x] Record conditional hybrid provider decisions, provenance/dedup/security rules and physical-test plan in docs/PHASE-5.6.0-MUSE-FEASIBILITY.md.
- [ ] Confirm installed Muse version and Custom Connector transport/auth/data-type metadata without record values.
- [x] Owner approved feasibility and the connectivity-only Phase 5.6.1A implementation scope.
- [ ] Approved isolated no-personal-data connectivity/authorization/schedule/revocation proof.
- [ ] Separately approved Gmail/Health/MFP account/device tests; reliable automatic synchronization remains unverified.
- [ ] Source-specific direct integration proposal only where Muse is inadequate; Dodo stays direct and required for Zipora at full launch.

Exact next task after approval: restricted Muse↔Life OS transport proof, then qualify each existing source connection. Do not grant owner-browser/admin access, create credentials, migrate, connect accounts or start provider sync under this investigation authorization. Final checkpoint hash is recorded in Git history and the owner report.

## Phase 5.6.1A — Restricted Muse connectivity proof

Owner approved feasibility and implementation of a connectivity-only proof. This does not authorize main merge, production credentials, provider sync, or general assistant operations. Feasibility 005d505 is preserved in feature/muse-connectivity-proof, based on main e9070b9.

- [x] Owner confirms Muse custom HTTP API with api_key/bearer_header and Secure Vault; exact request compatibility still needs live proof.
- [x] Implement one HTTPS/JSON probe, fixed connectivity-only scope, verifier-secret separation and early denial on all other routes.
- [x] Isolated security tests prove strict validation, denied personal access, atomic rate/replay and no non-audit table changes.
- [x] Complete 45 application/security tests, five deployment guards, local browser regressions, bundle dry run and measured request overhead.
- [x] Push reviewed implementation checkpoints 66c2822 and 3b28272.
- [x] Owner approved exact commit 0cf4714; fast-forward main push verified.
- [x] Automatic Workers Builds success 2fb217df-cf8d-48dc-a4fa-3572c939ed47; active ed08eea7-6895-4fac-b649-464884fb5372 at 100%; exact code bundle verified.
- [x] Production credential procedure approved; reviewed Windows generator/hash-only handoff remains unexecuted pending device readiness.
- [ ] Verify a real Muse request, response/audit correlation, expired/revoked denial; never infer this from fixtures.

Exact next step: finish local checks and push the feature branch for review. Scope, setup and remaining gates: docs/PHASE-5.6.1A-MUSE-CONNECTIVITY.md.

Connectivity implementation checkpoint 66c2822 is pushed. Final local security suite passes, including explicit HTTPS rejection; all personal/auth/financial tables remained unchanged in isolated tests. Performance receipt: docs/performance/MUSE-CONNECTIVITY.json. Exact next step: owner merge approval; deployment and credential/live-Muse proof remain distinct pending stages. No production/account actions occurred.


## Phase 5.6.1A release verification

- [x] Latest main compatible; deployment guards, migrations, browser auth, assets and existing assistant permissions unchanged.
- [x] Re-run 45 application/security tests and five deployment guards; strict app/viewer types pass.
- [x] Live missing/invalid credential and unauthorized-operation rejection; reserved probe tokens cannot access protected data APIs.
- [x] Automated production owner-browser opening/Back/refresh and all six pages at 1440/390/320; no personal writes. Temporary owner verification browser revoked; existing devices untouched.
- [x] Same D1/ASSETS/runtime settings, absent verifier, exact eleven migration names, matching personal record/revision/change-cursor and assistant permission aggregates.
- [x] Publish release receipt and exact proposed secure provisioning instructions on checkpoint/muse-connectivity-release without another main deployment.
- [x] Owner explicitly approved the documented 60-minute connectivity-only credential procedure.
- [ ] Owner-run secure local generation, hash-only verifier setup and Muse Secure Vault entry; no values in chat/logs/Git/files.
- [ ] Real Muse response/audit nonce correlation and production revocation proof.

Release: main 0cf471453b64512e4a6d50ae24aa1c0ab007de48. Evidence: docs/VERIFIED-MUSE-CONNECTIVITY-RELEASE.md. Exact next step: owner reviews docs/MUSE-CONNECTIVITY-PROVISIONING.md and approves or revises that credential-only procedure. No credential has been created/provisioned; do not begin other integrations.


## Approved provisioning — iPhone readiness hold

- [x] Owner approval recorded for the one-hour connectivity-only procedure; no repeated permission request for the unchanged flow.
- [x] Recheck public Muse guidance; an iPhone-native CSPRNG/verifier-only/vault handoff is not verified. Do not improvise.
- [x] Live metadata: approved main/version/settings unchanged, verifier absent; unauthenticated probe returns 401. No personal records queried or modified.
- [ ] Trusted Windows laptop or a verified/reviewed secure alternative available.
- [ ] Generate one temporary credential only when secure handoff is ready; configure verifier/vault, correlate real Muse request, deny data access, revoke and prove denial.

Exact next step: owner says “My trusted Windows laptop is available.” Approval is already recorded; no key has been generated and no 60-minute timer has started. Evidence/manual steps: docs/MUSE-CONNECTIVITY-DEVICE-READINESS.md. Positive owner login and real Muse/revocation tests are not newly claimed by this checkpoint.


## iPhone-only provisioning investigation — updated readiness

This supersedes the laptop-only next step above. Muse-side iPhone connector/Vault flow is owner-confirmed; real Life OS connectivity is not yet verified.

- [x] Inspect latest fetched main and current credential/request implementation; preserve all application and deployment files.
- [x] Verify documented Web Crypto randomness/hash and Safari secure-context/user-gesture clipboard requirements.
- [x] Verify Cloudflare dashboard Secret add/delete controls; activation is a configuration deployment that requires code/binding comparison.
- [x] Document exact request, headers, response, local-generation isolation, clipboard and 60-minute/revocation safeguards in docs/MUSE-CONNECTIVITY-IPHONE-PROCEDURE.md.
- [ ] Review/authorize the first-party isolated helper implementation; it does not exist in production.
- [ ] Test non-secret fixtures, no-network/no-storage behavior and owner iPhone clipboard/dashboard readiness before generation.
- [ ] Coordinate owner readiness, generate locally, provision verifier only, Vault handoff, actual Muse proof, personal-route rejection and revocation; none performed.

No code, credentials, runtime settings, database records or migrations changed in this documentation checkpoint. No expiry timer started. Exact next step: review the isolated helper proposal; authorize its preparation/testing before any approved deployment or real generation.


## Secure mobile generator — local implementation checkpoint

- [x] Owner approves implementation/local testing only; feature/muse-mobile-credential-generator created from ac7c3d6; latest fetched main remains 0cf4714.
- [x] Owner-only isolated helper with native Web Crypto, exact verifier format, 60-minute expiry, separate copy actions, no reveal/store/network and explicit cleanup.
- [x] Hash CSP/no-store/isolation, SW exclusion, app-switch retention with navigation/BFCache/expiry cleanup and documented limits.
- [x] 50 application/security tests, five deployment safeguards, viewer types and local bundle dry run pass.
- [x] Chromium 1440/390/320, no transmission/storage/cache, touch/overflow, refresh/Back; existing owner-auth/sync/startup fixture regressions pass.
- [x] Document owner provisioning/removal steps, measured bundle/page impact and safe empty screenshots in docs/MUSE-MOBILE-GENERATOR-REVIEW.md.
- [ ] Owner review and approval before merge or deployment.
- [ ] Physical iPhone Safari, Cloudflare form and real Muse request/revocation proof; no production credential provisioned.

Exact next step: owner reviews the pushed feature checkpoint and approves (or requests revisions to) merge/automatic deployment. No production/migration/integration action occurs under the implementation-only authorization.


## Mobile credential generator — approved production release

- [x] Owner approves exact 3080ed8; latest main 0cf4714 compatible; clean fast-forward/push of exact approved commit.
- [x] Re-run 50 application/security tests, five deployment guards, viewer types and 1440/390/320 browser fixtures.
- [x] Automatic Cloudflare build 18853ef2-6bb5-4de0-91ed-d5db1b259e75 succeeds; active version 0b00a091-edde-4c50-891e-b881d9c85ecd at 100%; exact approved bundle/HTML match.
- [x] Production owner-only route, anonymous 401, actual CSP/no-store, matching service-worker exclusion, owner navigation shell/refresh/Back at all widths. Temporary verification browser revoked; personal APIs blocked and existing devices untouched.
- [x] Complete runtime settings/bindings unchanged, verifier absent, exact eleven migration names unchanged; no personal table access or schema changes.
- [x] Missing/invalid connectivity requests rejected; no broader grants enabled.
- [x] Document simple disposable physical test, future Cloudflare Secret configuration and removal/rollback in docs/VERIFIED-MUSE-MOBILE-GENERATOR-RELEASE.md.
- [ ] Owner physical iPhone Safari disposable/unprovisioned test and result.
- [ ] Explicit readiness before real one-hour generation/verifier/Vault transfer, genuine Muse request and revocation proof.

Exact next step: owner tests the live helper using disposable, unprovisioned credentials only and reports safe behavior. Do not provision the secret or signal Muse readiness yet. Documentation checkpoint only; no extra main merge/deployment.


## Live Muse connectivity — server-correlated proof

- [x] Owner reports actual Muse/iPhone HTTP 200 connected, connectivity.check only.
- [x] Read-only server audit matches d4773f63-1346-4097-967d-4dec85a8486b exactly at 2026-12-28T05:10:28.908Z; one connectivity/check row, status 200; diagnostic SELECT writes zero.
- [x] Active runtime-secret revision 1ba7fb01-2af4-42fc-ba79-be2745cf6b32 at 100%; approved 3080ed8 code exact; existing auth/config/bindings unchanged apart from verifier/deployment metadata. No personal table access.
- [x] Prepare exact real-network revocation, mistaken build-secret removal and temporary generator cleanup plan in docs/MUSE-LIVE-CONNECTIVITY-VERIFICATION.md. None executed.
- [ ] Owner approval before runtime deletion/config deployment, Vault/build cleanup or other changes.
- [ ] Live early revocation and retained-token actual 401 (not simulated/expired/edge 403), then Vault/build-secret/clipboard cleanup.
- [ ] Same-UUID replay, separately approved live denied-data check where required, post-cleanup owner access, approved temporary generator retirement.

Exact next step: owner approval for coordinated revocation and named temporary setup cleanup. No broader permissions or provider integrations; full milestone remains open until cleanup evidence is recorded.


## Approved revocation — execution checkpoint

- [x] Owner approval for coordinated revocation and temporary setup cleanup; generator retirement excluded.
- [x] Server audit confirms fresh HTTP 200 preflight 6ce990c4-dd4d-4816-a6fe-4a26b7a9389f at 05:18:38.481Z.
- [x] Remove only runtime MUSE_CONNECTIVITY_CONFIG at 05:20:37.353369Z; active version 103bb0da-cf91-414c-b738-6202872fe02b at 100%, verifier absent.
- [x] Exact approved application code and other runtime bindings/settings preserved; all eleven migration names unchanged; no personal-record access. Automated owner authorization/navigation/refresh/Back and negative boundaries pass.
- [ ] Receive real retained-credential Muse 401 JSON unauthorized for previous and fresh UUIDs; local/simulated rejection does not count.
- [ ] Certify early-revocation timing only if original expiry evidence supports it; exact expiry currently unknown, preflight was 117 seconds before removal.
- [ ] After actual rejection, authorize/confirm Muse Vault cleanup and owner-only mistaken build-secret removal (operator build access returns 403).
- [ ] Owner confirms clipboard cleanup and physical normal access; generator retirement remains separately approval-gated.

Evidence/status: docs/MUSE-CONNECTIVITY-REVOCATION.md. Exact next step: await actual Muse old-token responses before advancing cleanup. No automatic main merge or deployment for this receipt.


## Retained-token post-revocation verification and cleanup

- [x] Owner supplies two real retained-old-token HTTP 401 JSON unauthorized responses: previous 6ce990c4-dd4d-4816-a6fe-4a26b7a9389f and fresh 89f8910e-116e-42ea-99b6-321d4ec34732, with safe CF-Ray metadata. No simulation/omission/retry reported.
- [x] Independently reverify runtime secret absent; active version 103bb0da-cf91-414c-b738-6202872fe02b; exact 3080ed8 code, bindings and eleven migration names preserved.
- [x] Repeat automated normal owner authorization/navigation/refresh/Back at 1440/390/320 with personal API reads blocked; temporary verification browser revoked. Generator remains installed.
- [x] Authorize only personal-life-os Vault credential removal/connector disablement after real rejection; instructions provided.
- [ ] Owner confirms actual Vault/clipboard cleanup and physical normal access.
- [ ] Owner removes only mistaken build MUSE_CONNECTIVITY_CONFIG without rebuild; operator API access remains HTTP 403, so deletion/name absence cannot be independently claimed.
- [ ] Original non-secret expiry time, if available, resolves early-revocation-before-expiry timing. Without it, actual revocation/config removal and 401 are verified but early timing remains uncertified.

Evidence and exact instructions: docs/MUSE-CONNECTIVITY-REVOCATION.md. No further production mutation, main push, code release, broader integration or generator retirement performed. Next: owner completes/acknowledges named manual cleanup; retain this documentation checkpoint without triggering production.


## Build-secret cleanup confirmation

- [x] Owner confirms only mistaken build MUSE_CONNECTIVITY_CONFIG removed, name absent, all other settings preserved, no rebuild/redeploy. Evidence is owner dashboard confirmation, not an operator API read.
- [x] Final read-only production check: verifier absent; same active 103bb0da-cf91-414c-b738-6202872fe02b, approved 3080ed8 code and existing D1 binding.
- [x] Owner confirms original expiry unavailable; early-revocation-before-expiry stays explicitly UNCONFIRMED, with no new credential requested. Actual removal/old-token rejection remain verified.
- [ ] Owner/Muse confirms Life OS Vault credential removal, generator clipboard cleanup and normal physical Today access.

Exact remaining step: receive those owner-only cleanup/access outcomes. No generator retirement or integration work is authorized. See docs/MUSE-CONNECTIVITY-REVOCATION.md for the authoritative evidence distinctions.


## Restricted connectivity proof — final cleanup acceptance

- [x] Owner confirms physical iPhone Today access, Muse Vault test credential removal, disabled test connector, and cleared generator memory/clipboard.
- [x] Build-secret removal remains owner-confirmed; runtime-secret absence, exact 3080ed8 code, unchanged active 103bb0da-cf91-414c-b738-6202872fe02b, runtime bindings/settings and eleven migration names independently reverified read-only.
- [x] Actual Muse success/server audit correlation and actual retained-token 401 evidence retained; no broader data integration claimed.
- [x] Early-revocation-before-expiry remains explicitly UNCONFIRMED as an accepted evidence limitation, not an outstanding request for another credential.
- [x] Prepare docs/MUSE-GENERATOR-RETIREMENT-PLAN.md with owner-only no-store 410 tombstone, code removal, retained SW exclusion, regression/security/deployment tests and approval-gated automatic release.
- [ ] Owner approval of retirement plan; implementation/exact-commit release approval and deployment remain separate future steps.

Exact next step: owner reviews generator retirement plan. Credential cleanup is complete at the stated independent/owner-confirmed evidence levels; generator remains installed deliberately. No code changes, main push, production deployment, migrations, new permissions or unrelated integrations.


## Generator retirement — implementation/local review checkpoint

- [x] Owner approves local implementation only; create feature/retire-muse-credential-generator with clean tree and preserved proof documentation; latest fetched main 3080ed8.
- [x] Remove generator module/UI, replace with existing-owner-only no-store 410 setup_retired; retain SW exclusion and connectivity endpoint. No auth/database/design/dependency/integration changes.
- [x] Strict app/viewer types, 32 in-process regression/boundary tests, one SW exclusion test, five deployment guards and local native bundle pass.
- [x] Fresh read-only production verifier absence and correct existing DB binding confirmed; active version unchanged. Build-secret cleanup remains explicitly owner-confirmed.
- [ ] Full D1-backed suite and two Miniflare route cases: execution-approval review timed out before start, including retries.
- [ ] Chromium 1440/390/320 retirement/cache/navigation tests and physical device acceptance: not executed/passed; runnable harness prepared.
- [x] Record early-revocation timing UNCONFIRMED; no broader integration/Phase 5.6.1B begun.
- [ ] Complete blocked tests, owner exact-commit merge/deployment approval and automatic production verification. No merge or deploy now.

Authoritative review: docs/MUSE-GENERATOR-RETIREMENT-REVIEW.md. Exact next step: resolve socket-enabled local test execution and run pending suite/browser checks before requesting release approval. Checkpoint is reviewable implementation, not a fully verified release.


## Generator retirement — complete local verification

This supersedes the previous pending execution-blocker items; implementation remains based on accepted 36e7704.

- [x] Explicit execution approval requested/granted for complete isolated D1 and real localhost Chromium verification; no bypass or substituted partial suite.
- [x] npm run check: strict types and all 49 application/integration tests PASS, zero failures/skips, including D1 auth/sync/finance/nutrition/training/connectivity and retirement cases.
- [x] Actual 1440×900 / 390×844 / 320×720 browser cases PASS: owner 410, anonymous 401, no-store, active SW/stale cache/offline exclusion, no setup UI, refresh/Back, all six pages and no overflow. Safe screenshots/JSON evidence saved.
- [x] Existing desktop/phone auth/renewal/offline/cross-profile-sync/revocation and cached startup regressions PASS.
- [x] Five deployment safeguards, viewer strict types and local Worker dry run PASS. No production-code correction required in this continuation.
- [x] No migration/dependency/config/auth/connectivity/SW or infrastructure changes. Fixtures only; no production personal-record operations. Fresh metadata confirms absent verifier and unchanged active version/D1 binding.
- [x] Preserve owner-confirmed build/Vault cleanup and UNCONFIRMED early-revocation timing. No Phase 5.6.1B.
- [ ] Owner approval of exact final checkpoint before main merge/deployment; subsequent live/physical retirement acceptance.

Exact next step: owner reviews the fully locally verified feature checkpoint and grants or declines merge/deployment approval. No main push or production deployment performed.


## Standing owner authorization — effective immediately

- [x] Record approved-scope end-to-end implement/test/fix/commit/push/verified merge/automatic deploy/hosted verification/documentation authority in root AGENTS.md and existing equivalent docs.
- [x] Supersede historical separate routine merge/deployment gates without erasing their historical evidence. Keep new scope, paid/new infrastructure, destructive/high-risk migrations/data loss, out-of-scope auth/security/design/integration permissions and visibility changes explicit.
- [x] Preserve free-first Worker/D1/URL, auth/records/designs/offline behavior, execution approvals, Windows scope and excluded iPhone widgets.
- [ ] Finish Phase 5.6.1A automatic retirement release/hosted verification; reuse valid f04da1f local evidence.
- [ ] Prepare consolidated Phase 5.6.1B authorization plan; no implementation until scope approval.


## Phase 5.6.1A — completed hosted retirement and standing workflow

- [x] Standing approved-scope end-to-end authorization in AGENTS.md/current equivalent docs; obsolete routine merge/deploy gates superseded.
- [x] Reuse complete f04da1f local evidence; main compatible, documentation-only workflow addition, push/merge release 1ffbae9 under standing authority.
- [x] Automatic build 0e9620ce-a13e-4943-af4b-b20b19d2fbc9 success; active f5538601-37e4-462b-9332-d902641edd90 at 100%; exact deployed artifact verified.
- [x] Hosted owner-only 410, anonymous 401, method 405, no-store/CSP, actual SW stale-cache/offline exclusion, refresh/Back and six-page responsive navigation; unauthorized connectivity remains 401. Temporary verification browser revoked, personal APIs blocked.
- [x] Verifier absent, existing runtime/D1/ASSETS bindings preserved, all eleven migration names unchanged; no personal-record operation, migration, new dependency, infrastructure or credential.
- [x] Temporary Vault/build-secret/clipboard cleanup and normal physical Today access remain owner-confirmed. Early-revocation timing explicitly UNCONFIRMED; no fabricated physical retirement test.
- [x] Consolidated Phase 5.6.1B permanent authorization proposal prepared, including lifecycle/scope/Settings/shared services/provider readiness/costs/acceptance.
- [ ] Owner approves Phase 5.6.1B plan before new implementation.

Current receipt: docs/VERIFIED-MUSE-GENERATOR-RETIREMENT-RELEASE.md. Next: approve/revise docs/PHASE-5.6.1B-PERMANENT-AUTHORIZATION-PLAN.md. No repeated routine approvals after that scope decision.


## Phase 5.6.1B — implementation checkpoint

- [x] Owner approves persistent policy and consolidated authorization scope; standing end-to-end workflow applies.
- [x] Reuse existing schema, shared validation/sync and dedicated client/verifier/grants/audit/receipt structures; no migration required.
- [x] Real Settings enrollment/grants/last-success/activity/rotation/disable/revoke; no raw credential persistence, no implicit grants or provider sync.
- [x] Water/tasks/notes API with canonical idempotency, shared records/revisions, atomic permission/rate protection and owner-route separation; other operations disabled.
- [ ] Final complete tests/guards/browser regressions, GitHub checkpoints, automatic release/hosted verification and one owner Vault enrollment.

Current work: docs/PHASE-5.6.1B-PERMANENT-AUTHORIZATION-REVIEW.md. No live provider synchronization or broad personal-data proof claimed.


## Phase 5.6.1B — verified implementation checkpoint

- [x] Full 53-case app/D1/security suite, four focused final authorization cases, five deployment guards, strict types and local Worker bundle pass.
- [x] Actual Settings controls/offline recovery and all-page navigation at 1440/390/320; existing auth/offline/sync/startup and retired-route browser regressions pass.
- [x] No migration/dependency/infrastructure/owner-auth changes; raw credential never persisted; generic conflict replies protect independent read/write boundaries.
- [x] Group exact one-time owner Vault setup/connector/API contracts in docs/MUSE-PERMANENT-OWNER-SETUP.md.
- [ ] Merge/deploy via existing automatic pipeline and verify actual production auth/settings/assets/bindings/schema and fail-closed service endpoints.
- [ ] Owner creates one persistent credential/enters Vault and verifies actual Muse connection/real intended shared records; no provider sync claim.


## Phase 5.6.1B — deployed and hosted-verified

- [x] Permanent verifier-only scoped authorization and integrated Settings implemented; 53-case suite, focused authorization cases, guards/types/browser regressions pass.
- [x] Main 0fc1526 / automatic build 54153af2-b488-4d95-a23b-024f25022309 success; active c0764115-fcc4-4abd-819e-e89f618b2d76 at 100%, exact module/asset hashes verified.
- [x] Hosted positive safe status, ungranted/owner-route denials, explicit grants, rotation, disable/enable and revoke; browser-only verification keys revoked, no grants/client disabled, no personal-record operations.
- [x] Existing auth/navigation/retired route/cache/SW, bindings and eleven migrations preserved; no dependency/migration/infrastructure/paid changes.
- [x] One grouped secure owner handoff documented in docs/MUSE-PERMANENT-OWNER-SETUP.md; next consolidated Apple Health plan prepared only.
- [ ] Owner creates the actual persistent credential/enters Muse Vault, enables desired grants and verifies actual Muse connection/real intended record/device sync.
- [ ] Owner approves APPLE-HEALTH-IMPLEMENTATION-PLAN.md before source-sync implementation.

Current receipt: docs/VERIFIED-MUSE-PERMANENT-AUTHORIZATION-RELEASE.md. Phase 5.6.1A early-revocation timing remains UNCONFIRMED. All provider synchronization and unimplemented operations remain disabled.

## Settings correction after permanent authorization

- [x] Audit saved permissions and current-key connection evidence without inspecting credentials or personal records.
- [x] Move Muse first, replace shared approval gate with named confirmations, distinguish saved and unsaved grants and collapse unavailable scopes.
- [x] Group training requests, external provider states, shared water target, session sync evidence and browser access. Restore mobile Settings label.
- [x] Chromium 1440/390/320 with disposable D1, interrupted enrollment retry, clipboard denial, rotation, revocation, offline status, navigation and before/after screenshots. Typecheck, 53 application tests and five deployment guards passed.
- [x] Automatic build and active Worker verified for afbc5d8 (DEPLOYMENT.md). Hosted Settings navigation, saved grants, refresh, cancel, mobile layout, unauthorized rejection and cache checks passed. Isolated verification browsers revoked.
- [ ] Physical iPhone Safari/PWA review, secure Vault handoff if necessary, authenticated Muse status/capabilities and one intended write with device sync. No Apple Health work until Settings and permanent Muse acceptance.

## Permanent Muse contract

- [x] Owner confirmed live status and capabilities. Two authenticated successes corroborated. Legacy audit grouped both as status. Future calls have distinct resource labels.
- [x] Grant-specific discovery, day water total and current goal, task and note contracts, retry rules and controlled verification in docs/MUSE-API.md. 54 local cases and five deployment guards passed.
- [ ] Owner Muse exercise of live discovery and three reads, then an intended write, replay and device confirmation. Apple Health remains gated.

- [x] Production b9c9388 automatic build succeeded. Worker ebb56940-0907-43bd-84b2-45f9a6100a66 at 100%, module matched dry run, DB binding preserved, anonymous status/capabilities/operations all 401. No migration or owner key change.

## Permanent Muse acceptance and Apple Health qualification

- [x] Phase 5.6.1B accepted with limits. Confirmed discovery, three production reads, one intended water write and receipt, owner-reported replay with unchanged aggregate and physical iPhone Today and Health agreement. No private amounts or request identifiers published.
- [ ] Physical laptop deferred. Actual Muse task/note writes unverified.
- [x] Isolated cumulative step replacement, strict source/day checks, missing and stale projection, permission denial and responsive pending state.
- [ ] Muse account source qualification, background delivery evidence, dedicated consent, migration review if required, hosted ingestion and physical reconciliation.
