# Life OS engineering rules

Read [HANDOVER.md](HANDOVER.md) and [MASTER_CHECKLIST.md](MASTER_CHECKLIST.md) before working. Existing approved visuals and requirements are authoritative; ask the owner to supply missing original specifications rather than guessing.

- GitHub is the source of truth. Start from the latest reviewed main and preserve unfinished changes on `checkpoint/<phase>-<task>` (or a named feature branch). Push checkpoints early and after meaningful work, with a commit and evidence. Never force-push or erase history without separate approval.
- Main automatically deploys to the existing Worker. Only finished, reviewed work may merge into main after explicit owner approval for the specific diff/commit. No direct pushes to main, no auto-merge, no deploy from checkpoints. Keep preview builds disabled. On GitHub Free, private repositories lack enforced protected branches; policy alone is not a technical restriction.
- No new resources, paid plans, external accounts, private integration credentials, feature scope or design changes without the owner's prior approval. Do not create a replacement Worker or D1 database.
- Never commit real personal records, exports, passwords, API keys, auth material, production account/database IDs or private browser storage. Inspect diffs and staged filenames. Use disposable test fixtures only. Do not create fake production records.
- Preserve existing records, runtime secrets and trusted-browser access. Migration work is separate from deployment; follow [DEPLOYMENT.md](life-os/DEPLOYMENT.md) and obtain specific authorization before remote apply or restore.
- Run the relevant local checks, include the exact SHA, changed files, commands, outcomes and limits. Distinguish implemented, locally tested, production verified and physically verified. A green build or code existence is not full acceptance. Do not mark unrelated features done.
- Before deployment, present scope, tests, migration implications and rollback plan; after deployment verify exact build SHA/active version, bindings, anonymous privacy, and owner/device acceptance where applicable. Never print secrets or personal records.
- For every checkpoint, update existing documentation with the evidence, remaining blockers and exact next action. Do not work on integrations or owner-correction phases until explicitly approved.
