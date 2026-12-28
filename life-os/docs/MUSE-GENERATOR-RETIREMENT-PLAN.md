# Temporary Muse generator retirement — proposal awaiting owner approval

> **Current workflow:** [Standing owner authorization](../../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


**Retirement update:** The completed temporary proof is revoked/cleaned up. Retirement is implemented on feature/retire-muse-credential-generator but is NOT merged/deployed; see MUSE-GENERATOR-RETIREMENT-REVIEW.md for the now-complete 49-case D1 suite, actual responsive browser verification and remaining release gate. Prior generation/setup instructions are historical and must not be executed without new approval.


## Current final acceptance evidence

The owner confirms normal Today access on the physical iPhone, removal of the temporary personal-life-os Muse Vault credential, disabled connectivity-test connector, cleared generator memory/clipboard, and removal of only the mistaken build MUSE_CONNECTIVITY_CONFIG without rebuild or redeployment. These device/Vault/build UI outcomes are owner-confirmed, not independently accessed through hidden administration APIs.

Final read-only checks independently verify absent runtime verifier; active version 103bb0da-cf91-414c-b738-6202872fe02b, 100% traffic; deployment 84319956-423c-4633-8942-4b840d0360ea; exact approved 3080ed8 application code; preserved post-revocation runtime bindings/settings and exact eleven migration names. No personal tables were accessed, no production mutation occurred in final verification, and no new credential or scope was created. Existing operator authorization was refreshed after expiry without a new login or requested scope.

Actual Muse success was previously correlated to server audit and actual retained-token 401s were owner-supplied after verified runtime removal. Original credential expiry is unavailable: early-revocation-before-expiry remains UNCONFIRMED by explicit owner decision. Do not request another credential or relabel this limitation as a completed timing test. No claim of Gmail, Apple Health, Nutrition, Dodo or general assistant integration follows from the proof.

## Proposed change only — not implemented

1. Fetch latest main, preserve working changes and create feature/retire-muse-credential-generator after owner approval of this plan. Review compatibility with any newer code before editing.
2. Remove the generator module/import and all rendering/generation/copy UI from the Worker build. Do not leave dead generator code in browser assets or bundles. No dashboard design changes.
3. Keep a minimal explicit tombstone for /settings/muse-credential-generator: existing owner authentication remains required; owner GET returns non-cacheable HTTP 410 JSON setup_retired, anonymous requests retain 401, probe credentials retain 403, and unsupported methods safely reject. No redirects, scripts or credential state. A guarded tombstone is preferred over falling through to the dashboard or stale cached HTML.
4. Retain the service-worker network-only/cache exclusion for this path. Do not unregister the PWA worker, clear personal browser data or introduce shell caching for the retired route. Existing cached page/tab content cannot be remotely erased; no-store, pagehide cleanup and owner-confirmed tab/clipboard cleanup mitigate this. The absent verifier already prevents further server authorization.
5. Preserve POST /api/muse/connectivity and its fail-closed absent-verifier behavior, audit history, trusted-browser code, all other APIs, deployment configuration/secrets, D1 bindings and migrations. No database cleanup, reset, export or schema operation is necessary.
6. Adapt generator tests/harnesses to assert the retired route rather than retain the generator implementation solely for tests. Keep useful disposable owner-auth fixtures. Preserve historical screenshots, documentation and evidence, clearly marked retired after verified release. No dependencies or paid services.

## Required verification before merge

- Owner 410, anonymous 401, probe-token 403; methods/refresh/Back; no retired script/UI returned, no cache/offline fallback and no generation code in the production bundle.
- Existing authentication/owner-only boundaries, API validation, sync/offline regression suite and deployment safeguards; no test records in production.
- Browser layouts/navigation at 1440/390/320 using isolated fixtures. No personal-data reading is required to validate a removed setup page.
- Rebuild/compare any existing generated bundles required by CI, strict types and local-only Worker dry-run. Confirm no migration/config/dependency diff. Report actual tests/counts/size delta only after running them.
- Commit and push the tested feature checkpoint. Present exact diff/commit to the owner and obtain approval before main merge/deployment. Plan approval alone does not authorize a main push or deployment.

## Approved release sequence — future approval required

After exact-commit approval: merge verified changes into main; observe only the existing automatic Cloudflare build; verify exact deployed module and new active version, retired route/auth/no-store behavior, absent runtime verifier and preserved bindings/migrations. Confirm owner Today opens normally; no personal-record reads/writes or manual Wrangler deployment/migrations. Update release receipt/checklist on a documentation checkpoint without triggering a bookkeeping deployment. The mistaken build secret and Vault entry must stay absent; do not recreate them for testing.

## Rollback and boundaries

Prefer a reviewed forward fix or minimal code revert if the retirement causes a regression. If emergency version rollback is necessary, record the current pre-retirement version and verify secret absence/bindings before activation; do not restore a verifier, old Vault credential or D1 data. A rollback could restore the helper code, but cannot authorize the revoked token while the verifier remains absent. Do not turn off security controls or run database restores. Owner approval is required for any deployment action.

## Exact next action

Owner reviews this retirement plan. No implementation, code merge, production deployment, new integration or generator deletion has been performed under the plan-preparation request. The existing generator remains installed, owner-only, and unprovisioned.
