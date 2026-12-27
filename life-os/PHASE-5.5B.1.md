# Phase 5.5B.1 continuity and release gate

Development branch: `feature/training-retrospective-3d`, based on `e3ae0cd`.

Dots' changes add DEPLOYMENT.md, guarded production-config generation, migration fingerprint approval, deterministic Training rebuild/checks and a manual setup helper. GitHub's check `Workers Builds: life-os-today` reports success for that baseline. Main is production; feature branches are for checkpoints only. The guarded deploy command rejects non-main checkouts. Actual dashboard settings are documented by Dots; this phase has not changed them.

No migration or deployment will run during development. A schema-compatible approach will be preferred; any necessary new migration remains separately controlled, never automatic per push. No hosted data is used as a test fixture. Public source must not contain actual database IDs, access material or personal data.

Milestone 0: repository/status/deployment review completed. `MASTER-CHECKLIST.md` tracks remaining acceptance. Exact next step: inventory the pinned external exercise source and its asset licences, then implement retrospective logging with truthful dates and optional duration using existing shared Training records.
