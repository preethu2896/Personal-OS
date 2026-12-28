# Personal Life OS

Private personal dashboard and mobile PWA, hosted with Cloudflare Workers and D1.

## Contents

- `life-os/` contains the working application, migrations, validation, API contracts and tests.
- `Today/` contains the approved visual prototypes for Today, Health, Planner, Projects, Money, Settings and Windows widgets, plus the original illustration and anatomy assets.
- `THIRD_PARTY_NOTICES.md` documents the anatomy, icon and font licences.

## Run checks

Use Node 24.12 or newer.

```sh
cd life-os
npm ci --ignore-scripts
npm run check
```

Browser tests require Python Playwright and Chromium at `/usr/bin/chromium`. Run them sequentially because the isolated browser server uses port 4567.

```sh
npm run build:training
python tests/keys.py
python tests/sync.py
python tests/money_filters.py 1440
python tests/money_filters.py 390
python tests/money_filters.py 320
python tests/money_filters.py 1440 sync
```

The fixtures run against disposable local databases. Example loan balances in tests are synthetic. The public migrations leave private financial amounts and installment dates empty.

See [`life-os/README.md`](life-os/README.md) for architecture and deployment guidance. Static design previews can be served from `Today/` using a local HTTP server.

## Current state

Today, Planner, Health, Projects and Money use shared hosted records, revision checks and an offline queue. Settings exposes status and browser access controls. The latest Money work makes All, Personal and Business filtering consistent across applicable sections.

Advanced Training and Nutrition are implemented; remaining Settings capabilities, the Windows desktop companion and live provider integrations remain pending. Native iPhone widgets are outside the planned scope. Dodo Payments for the initial Zipora project and the restricted Muse API are required before full launch. Their live account behavior is not represented as verified here.

## Public source and private data

This repository excludes credentials, Cloudflare authorization files, database copies, browser storage, private financial seed values, generated screenshots, PDFs and build outputs. Cloudflare identifiers in configuration are placeholders. The existing hosted deployment is separate and remains unchanged by this publication.

See [the controlled deployment procedure](life-os/DEPLOYMENT.md) for configuring the existing Worker with Cloudflare Workers Builds. The source supports guarded CI, but automatic main builds are already enabled and guarded; do not change their configuration. Never commit passwords, API tokens, session cookies, production identifiers or actual financial exports.

Advanced Training is documented in [life-os/TRAINING.md](life-os/TRAINING.md). For its responsive suite, start `node tests/browser-host.ts --devices` inside `life-os`, then run `python tests/training_ui.py` in another terminal. Run `python tests/training_conflicts.py` separately; it starts its own disposable server.


## Current development workflow and evidence

[AGENTS.md](AGENTS.md) records standing owner authorization: approved scope includes tests, related fixes, checkpoints, verified main merges, the existing automatic Cloudflare deployment and production verification. Separate routine merge approval is no longer required. New scope/high-risk actions retain explicit gates. See [the application handover/known issues](life-os/README.md) and [master checklist](life-os/MASTER-CHECKLIST.md) for current status; older paragraphs/receipts are historical. Core pages, retrospective Training and Nutrition are implemented; the restricted Muse connectivity-only proof succeeded and its temporary credentials were cleaned up. Full provider integrations and Windows companion remain separate unimplemented scope.
