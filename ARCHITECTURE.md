# Architecture index

[Application README](life-os/README.md) is the existing technical explanation for trusted browsers, data synchronization, Money, development and deployment. [Training domain and contract](life-os/TRAINING.md) explains shared Training records and restricted assistant operations. [Deployment runbook](life-os/DEPLOYMENT.md) defines the existing production target and approval gates. [Requirements addendum](Today/Requirements.md) records proposed desktop architecture (not an implemented companion).

| Component | Current source |
|---|---|
| Worker / API | `life-os/src/hosted.ts`, domain/validation modules under `src/` |
| Static PWA | `life-os/web/`, served through ASSETS; original design prototypes in `Today/`, not the production asset root |
| Shared persistence | One existing D1 database, binding DB; ordered SQL in `life-os/migrations/` |
| Browser sync | `web/store.js`, `web/device.js`, local journal/offline queue, trusted-browser challenges; `/api/today` |
| Training | `src/training-domain.ts`, `src/training-db.ts`, `src/training-assistant.ts`, compiled `web/training-core.js`, `web/training.js` |
| Deployment | `wrangler.jsonc` placeholder, private build-time D1 binding, guarded `scripts/production-config.mjs` |
| Testing | Disposable local test databases; TypeScript/domain tests and isolated browser harness under `tests/` |

The hosted handler is the active auth implementation; do not assume historical passkey/reference modules are active. Keep production asset serving separate from tests, operator tools and private files. Cloudflare Builds is one-way from GitHub main to Worker; database records are not Git contents. The existing application URL, binding, schema, records and auth must remain intact.
