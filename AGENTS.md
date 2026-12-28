# Personal Life OS — permanent engineering instructions

## Standing owner authorization (current; 28 December 2026)

Approval of an implementation task/milestone authorizes its approved scope end-to-end: implement, run application/integration/security/browser tests, fix related regressions, commit/push meaningful checkpoints, merge successfully verified work into main, use the existing automatic GitHub→Cloudflare pipeline, verify production, and update documentation/master checklist. Do not ask for separate routine implementation/test/push/merge/deploy approvals. This supersedes older per-merge approval language in milestone documents and receipts; those remain historical evidence, not current workflow rules.

Keep unfinished/failing work on feature/checkpoint branches. Verify latest main compatibility and reuse valid existing test evidence; rerun only checks invalidated by changes/conflicts or required by CI. Preserve a known-good rollback point and verify active deployed code, bindings/auth and relevant behavior. No manual Wrangler application deployment as a shortcut. Never bypass execution approvals; request required execution permissions explicitly. If blocked, report actual evidence and limits, not invented success. Never leave substantial work solely local.

## Explicit approval still required

Purchases/paid upgrades; new infrastructure; deletion/reset of production data; destructive/high-risk migrations; auth/security policy changes outside approved scope; repository visibility/deployment-infrastructure changes; significant unapproved design/architecture changes; external-permission expansion beyond approved requirements. Separate scope approval is still required for a new milestone. Phase 5.6.1B persistent authorization has been explicitly approved; provider synchronization beyond that milestone remains unapproved until its next plan is accepted.

## Permanent constraints

Free-first, existing life-os-today Worker / life-os D1 / DB binding / workers.dev URL. Preserve trusted-browser access, personal records, shared IDs/revisions/offline queue, approved designs, desktop/mobile/PWA compatibility and existing connections. No fabricated personal data or misleading unavailable/zero states. No native iPhone widgets; Windows companion remains in scope. Settings owns all connection configuration. Muse is data-only: no code/Git/deployment/infrastructure or unrestricted DB access. Dodo signed webhooks and Zipora launch requirement remain. Never expose secrets in chat, code, logs, screenshots or Git; raw credentials belong only in approved secure entry/storage. Migrations never run automatically per push.

## Documentation map — use equivalents, do not duplicate

- Product requirements: Today/Requirements.md and life-os/README.md.
- Architecture: life-os/README.md; integration decisions: life-os/docs/PHASE-5.6.0-MUSE-FEASIBILITY.md and source-specific integration docs.
- Development progress/master checklist: life-os/MASTER-CHECKLIST.md (hyphenated existing name).
- Deployment/rollback: life-os/DEPLOYMENT.md.
- Handover/known issues: life-os/README.md plus linked current verification/release receipts.
- Integrations: life-os/docs/PHASE-5.6.0-MUSE-FEASIBILITY.md and approved successor milestone plans.

Update current authoritative sections when status changes. Label old receipts/instructions historical and link this workflow rather than silently erasing evidence. Every final report is concise: completed/blocked/pending, actual tests/production/physical evidence, branch/commit/version, checklist items, genuine owner actions and one next step. No Markdown tables; no repeated full briefs or documentation-only approval rounds.
