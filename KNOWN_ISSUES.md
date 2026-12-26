# Known issues and open acceptance

These are open scope/verification items, not newly reproduced defects. Report actual bugs separately with reproduction, expected/actual and evidence; do not invent requirements.

- Owner corrections: exact desired changes and previously approved designs need to be reconciled with the original conversation. Completed-workout retrospective and timer behavior need owner clarification before implementation. No timer removal or redesign is authorized by this document.
- Training remains paused until explicitly restarted; real workout/device behavior, history corrections in physical use and synchronization still need acceptance. No fictional workouts in production. See [Training release](life-os/TRAINING-RELEASE.md).
- Physical-device anatomy validation, masks/labels/seams and mapping, frame pacing/GPU/battery optimization remain open, not cleared by software-rendered previews.
- Full Settings, file uploads, exports, independent backup and recovery workflows remain pending or partially implemented as recorded in [application README](life-os/README.md).
- Live external integrations and restricted Muse integration are not configured; see [INTEGRATIONS.md](INTEGRATIONS.md).
- Windows widgets are approved scope but not the implemented desktop companion; native iPhone widgets excluded.
- Current deployment: post-deployment D1 inventory/counts and trusted iPhone access pending; temporary setup credentials need revocation/removal; current public repo is deliberately unchanged; branch approval rules must be followed. Full billing/runtime headroom is not proven by one successful build.
- Final acceptance must include owner-approved corrections and authentic device/use cases; no claim of full readiness.
