# Verified restricted connectivity release

> **Current workflow:** [Standing owner authorization](../../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


## Approved release

- Owner approved the exact feature commit `0cf471453b64512e4a6d50ae24aa1c0ab007de48` for main/automatic Cloudflare deployment, explicitly excluding production Muse credential creation/provisioning.
- Latest fetched main was `e9070b9`, an ancestor of the feature. The clean tree fast-forwarded to the exact approved commit; GitHub main push was verified. No conflict or unrelated code was introduced.
- Existing workflows, deployment guard script, public Wrangler template, migrations, frontend assets, trusted-browser authentication implementation, Training handler and disabled Nutrition authorizer have no diff from the old main.
- Pre-merge verification passed strict TypeScript, **45 application/security tests**, five deployment guard tests and the exercise viewer type check. Prior feature-stage local browser regressions remain recorded in PHASE-5.6.1A-MUSE-CONNECTIVITY.md.

## Automatic Cloudflare evidence

- GitHub check `Workers Builds: life-os-today` for the approved commit is completed with conclusion **success**.
- Build ID: `2fb217df-cf8d-48dc-a4fa-3572c939ed47`.
- Active Worker version: `ed08eea7-6895-4fac-b649-464884fb5372`, receiving **100% traffic**.
- Deployment ID: `ca55ae7d-264e-46fe-9ae1-093263a0adec`; version created 27 December 2026 at 18:27:11 UTC.
- Deployed Worker module exactly matches the approved local Wrangler bundle (SHA-256 `7317f1c7fcdc7541b623283266ec27be33ac20e9e12844c1f9ec36e8242e1901`). This is a **code checksum**, not a credential/verifier.
- All runtime settings and bindings matched the pre-release snapshot, including the same existing DB/ASSETS, compatibility date and absence of `MUSE_CONNECTIVITY_CONFIG`. No new runtime permission or verifier was enabled. No manual application deployment, migration, purchase, upgrade or account integration was performed.

## Live rejection and owner-access checks

Automated HTTPS checks against the real workers.dev URL passed:

- Missing credentials, an unprovisioned invalid Bearer token, malformed input and an unauthorized operation all receive **401 unauthorized**. With no verifier, authentication stops before payload validation; authenticated 400/413/429 branches are locally tested, not claimed production-tested with a valid credential.
- Anonymous shared personal API receives **401 owner_required**.
- Reserved probe credentials on personal, Training and Nutrition APIs receive **403 connectivity_scope_only**.
- Nutrition remains **401 nutrition_not_authorized**, with its existing disabled authorizer.
- No valid dedicated credential was used or created; successful real Muse execution is deliberately pending separate approval.

A temporary **owner-browser verification session, not a Muse credential**, tested the existing trusted-browser flow. All six pages, protected API 200, refresh, browser Back and no overflow passed at 1440/390/320px. Existing browser/sync/page asset hashes matched approved files. An owner cookie alone could not authorize the connectivity endpoint; attaching a probe token to an owner data request was blocked, and the same browser's ordinary request still worked. Business/health POST writes were blocked in the test browser and none were attempted. No private record values/screenshots were published.

The temporary verification browser was revoked afterward and its protected API then returned 401. Existing owner devices were untouched. These were automated Chromium checks; physical iPhone/laptop tests were not newly performed.

## Data and permissions preservation

Read-only aggregate queries before activation and after verification matched personal/business record counts and revisions, the shared change cursor, active approved-device count, assistant client/grant/key counts and the exact eleven migration names (latest 0011). Foreign-key checks had no issues; audit SELECTs recorded zero writes. The temporary verification browser produced only expected auth metadata; no personal/business records were inserted, replaced, imported or edited. No Muse credential, Nutrition permission or Training grant was added.

## Remaining gates and exact next step

Deployment is verified. The connectivity operation remains fail-closed with **no production verifier configured**. Production credential provisioning, valid authenticated success, real Muse secure header insertion, nonce/audit correlation and actual post-revocation Muse behavior remain pending. Expired/revoked credentials and denied personal-data operations passed isolated security tests; do not mislabel those as a successful live Muse test.

Review [MUSE-CONNECTIVITY-PROVISIONING.md](MUSE-CONNECTIVITY-PROVISIONING.md), which supplies a proposed local Windows memory/clipboard-only generation flow, hash-only Cloudflare setup, exact Muse configuration, test and revocation steps. Its generator is documentation only and has not been executed here. **Obtain separate owner approval before generating or provisioning any production credential.**

This receipt/checklist update is pushed on `checkpoint/muse-connectivity-release` to retain production at the exact approved commit and avoid a documentation-only redeployment. It changes no executable/configuration files. Include it in the next owner-approved release history; do not merge automatically. The final documentation checkpoint hash is recorded in Git history and the owner reply.
