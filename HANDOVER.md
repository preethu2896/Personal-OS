# Life OS engineering handover

Start here if continuing from GitHub without a prior coding session. Read [AGENTS.md](AGENTS.md) first, then the existing docs and reviewed source. Use the current main SHA, not an old local checkout. This handover does not authorize changes or deployment.

- [Project requirements](PROJECT_REQUIREMENTS.md) / [existing approved requirements addendum](Today/Requirements.md)
- [Architecture index](ARCHITECTURE.md) / [application README](life-os/README.md)
- [Development progress and release evidence](DEVELOPMENT_PROGRESS.md)
- [Master acceptance checklist](MASTER_CHECKLIST.md)
- [Known issues / open acceptance](KNOWN_ISSUES.md)
- [Production deployment and recovery](life-os/DEPLOYMENT.md)
- [Integration status / permission gates](INTEGRATIONS.md)
- [Training contract](life-os/TRAINING.md) / [Training release evidence](life-os/TRAINING-RELEASE.md)
- [Third-party attribution](THIRD_PARTY_NOTICES.md)

Use Node 24.12+ and the commands in the deployment runbook. Develop on named checkpoint branches; push incomplete work only there. Report SHA, scope, validation, evidence limits, migration impact and the single next gate. Main is production and requires explicit approval before merging. No personal data, secret values, or production IDs in Git. A checkout is not a D1 backup.

Current next gate: close the deployment milestone, then ask the owner for exact correction/design requirements before implementing anything. Never treat a prior hosted check as physical acceptance.
