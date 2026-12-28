# Phase 5.6.0 — Muse-first integration feasibility

> **Current workflow:** [Standing owner authorization](../../AGENTS.md) supersedes historical separate routine merge/deployment gates. New scope, permission expansion and the explicitly reserved high-risk actions still require approval. Historical receipts below retain their original timing/evidence.


Reviewed 27 December 2026. **Investigation only; no integration is activated.**

## Decision

Recommend **Option C: a provider-specific hybrid**, starting with a restricted Muse connectivity proof. Reuse the owner's existing Muse connections if they can deliver sufficiently structured, timely, permission-controlled data. Do not request duplicate Gmail consent pre-emptively. Keep Dodo authoritative events direct. Neither background-agent marketing nor a successful chat answer proves a dependable synchronization feed.

## Continuity and evidence boundaries

Fetched GitHub main: `e9070b90be8f1162874f7abee78429adba5512e2`, matching the reported Nutrition release. Initial working tree was clean. Existing nutrition and Training checkpoint branches were inspected and preserved. Reviewed DEPLOYMENT.md, MASTER-CHECKLIST.md, README.md, TRAINING.md, Nutrition integration/release documentation, the Worker entry point, assistant contracts, permission tables and local adapters.

Branch: `checkpoint/muse-first-feasibility`. The current milestone explicitly overrides earlier standing push-and-merge permission: **push documentation only; no main merge without fresh approval**. No source, migration, dependency, configuration or deployment workflow changes. The repository's latest migration remains 0011. Production version, live grants, account usage and database contents were not queried in this milestone; historical verification is not a new live test.

Evidence labels below distinguish official documentation, source-code inspection, owner reports and unverified account/device behavior. No email, health samples, credentials or private API were accessed. Public documentation was read without signing in. No tool, protocol kit or validator was installed or run.

## 1. Exact product and confirmed capabilities

**Confirmed identification:** Muse from Meta, developed by Meta Platforms, Inc., at muse.ai; Indian App Store ID **6760173601**. The owner confirmed these exact links and reports Personal Gmail, Korvio Gmail and Apple Health already connected. Both India and US public listings showed **21.0**; the installed version remains unconfirmed. This is not TOPMUSE's similarly named assistant, Manus, or a generic Meta AI chat interface. The additional ai.meta.com/muse page resolved, but only its title was readable through the public document response; no detailed claim relies on its unavailable body.

Official Muse design/security documentation [1–4] confirms:

- A persistent isolated cloud VM with filesystem, terminal and browser; custom tools/skills and custom connectors using services' APIs or CLIs.
- Scheduled/background tasks, crons and event-driven work while the app is closed. This is an agent capability, not a connector freshness or uptime SLA.
- Built-in connectors used through permission-controlled tools. Provider credentials are held separately from the model; authorized network requests can receive credentials at the boundary through surrogate-token handling.
- Sentinel governs connector actions and outbound requests. Grants may be one-time, session/task scoped, time bounded or perpetual, subject to the permission choices offered for that operation.
- Files/artifacts can be generated and downloaded. This does not establish a supported machine-readable Gmail/Health export API.
- The current privacy policy documents proactive updates for some connectors and proactive email review, with permissions and revocation. It does not promise that every mailbox or Health data type is continuously mirrored.

**Documented external API/MCP route:** Meta's Poppy announcement and linked implementation kit [5–6] explicitly cover APIs, OpenAPI, MCP servers and scoped OAuth. Poppy 1.0 uses discovery, agent/session identity and ordinary access/refresh tokens. The kit says an MCP server can accept ordinary OAuth tokens; MCP is optional. This is stronger evidence than assuming arbitrary MCP support from a “Custom Connector” label.

**Still unverified:** the owner's Custom Connector UI/schema; arbitrary remote MCP registration, accepted transport/version, API-key/header injection, OAuth client onboarding, workers.dev compatibility, and whether these functions are included in the owner's entitlement. Life OS currently supplies neither MCP nor Poppy discovery/OAuth. Publishing a discovery file alone would not grant access or make existing API-key handlers OAuth-compatible. Meta-verified connector registration is not assumed necessary or suitable for this private app.

**Unavailable in the current Life OS / unsupported by design:** direct PWA HealthKit access, an MCP/Poppy/OAuth interface, and unrestricted assistant database/Git/admin access. Existing Muse provider consent is not an external Life OS API credential. This is distinct from unknown Muse capabilities.

**Not established by the documentation reviewed:** a generic incoming webhook API for Muse, a signed/retryable Muse-to-Life OS event feed, externally callable access to existing connected accounts, stable connector export schemas, guaranteed delivery/cursors, or a fixed background frequency. These are **unverified**, not proven impossible. Poppy connects Muse to Life OS; it does not automatically expose Muse's Gmail/Health connections to Life OS.

## 2. Existing Gmail connections

The owner reports two connections; no mailbox was queried. Muse documents email management, proactive review and connector-specific permissions. Its security article also describes filtering OTPs, reset links and magic sign-in links; Life OS must not try to bypass those filters.

The following account capabilities require proof before using Muse as the mailbox sync source:

- Independently address Personal and Korvio; bind each response to a stable connection identity, not a model-invented account label.
- Return unread/important labels, an immutable message ID, thread ID and reliable received/update times. Google documents those provider fields [8], **not their exposure by Muse**.
- Identify actionable messages, client replies and approvals with a source reference. These are classifications, not provider-verified business facts. Uncertain deadlines and financial interpretations remain proposals requiring confirmation.
- Deliver new messages, read/label changes, corrections and deletions automatically; expose sufficient history/cursor information or a bounded reconciliation mechanism. A chat summary without IDs is insufficient for an authoritative inbox.
- Respect account-specific read permissions; revoked/denied account access must not silently fall back to the other mailbox or a browser session.

Proposed retained data: connection alias, provider message/thread IDs, source timestamps, minimal sender/subject or a specifically approved short action summary, category/priority and source link. Do not copy entire bodies, attachments, OTPs or OAuth credentials. Key uniqueness is `(provider, connection, message ID)`; updates replace that record, not append another task/inbox item. Store model classification separately from source facts.

**Recommendation:** try a consented Muse relay first. If IDs, account isolation or background delivery fail acceptance, propose direct Gmail REST integration separately. Google provides history-based incremental sync and push via Pub/Sub [9–10]. Push can be delayed/dropped; watches need renewal at least every seven days (Google recommends daily), and expired history can require resynchronization. Direct API reliability comes from cursors, reconciliation and durable state, not a webhook alone. Do not authorize Gmail separately in this milestone.

## 3. Apple Health and MyFitnessPal

Apple documents automatic ordinary step collection [11]. Reading a day's step total is independent of starting a workout or requesting GPS. Indoor walking while carrying the iPhone belongs in this requirement; source accuracy and Muse transfer still need physical testing. A PWA cannot directly read HealthKit.

**Apple HealthKit concepts, not confirmed Muse outputs:**

- Steps: day/time-zone aggregate; samples/source priority can affect totals. Never add overlapping iPhone/watch totals blindly.
- Sleep: intervals/categories and start/end times; avoid summing overlapping sleep stages and in-bed periods as separate sleep.
- Weight: body-mass samples and units.
- Workout activity: workout type, timing and available metrics; not proof of individual gym exercises, sets, reps or weights.
- Active energy: energy burned, distinct from dietary energy consumed.
- Dietary calories, protein, carbohydrates and fats: separate nutrient quantity types. A nutrient sample is not necessarily a meal.

For **every item above**, Muse field availability, units, timestamp semantics, source identifiers, historical range, corrections/deletions, export permission and background refresh frequency remain unverified. HealthKit supports timestamps and native object/source identities, but these must not be claimed as available Muse fields without actual connector evidence. Existing dashboard-to-dashboard physical sync does not verify this upstream route.

**MyFitnessPal → Health → Muse → Life OS is plausible, not verified end to end.** Official MyFitnessPal documentation [13–15] currently says:

- New direct API access requests are not accepted.
- MFP sends meal summaries and most nutrients to Health; original timestamps do not sync. Caffeine and vitamin A are excluded. It does not enumerate the owner's exact exported macros, complete food names, serving details or stable food IDs.
- CSV export requires Premium/Premium+; it contains meal-summary nutrition, timestamps and notes. No export subscription/parser is proposed here.

HealthKit supports the four target nutrients and optional food correlations [12]. Neither fact proves MFP writes those correlations or Muse reads them. Verify calories/protein/carbs/fat individually. If names, original meal times or IDs are absent, import **daily nutrient snapshots only**; do not invent Breakfast/Lunch/Dinner records or use import time as meal time. The Health-sync article does not establish a Premium requirement or all-tier entitlement; verify the owner's existing account before promising a free chain. No fixed MFP→Health→Muse latency is documented here.

Future relay rules: choose one authoritative transport per account/data type; never sum Muse and direct copies of the same upstream data. Separate source time from received/last-success time; normalize units; upsert cumulative step totals instead of incrementing them at each poll. Use stable external IDs where genuinely supplied, otherwise an explicitly defined source/day/zone snapshot identity. Reconcile corrections; show missing/denied/stale as unavailable, never zero. Nutrition uses one selected source and either snapshots or meals, excluding other representations from totals. Manual records are not overwritten.

Authenticated Muse transport proves **who submitted a payload**, not native Apple provenance or correctness. Label relayed data as Muse-forwarded with its upstream claim; do not call an LLM reconstruction provider-verified. Preserve original typed source evidence when available. Current nutrition provenance/permission contracts need review before enabling this relay.

**Recommendation:** Muse-first Health proof, then a free-first approved Shortcuts/device bridge only for unsupported types or inadequate freshness. Apple documents Shortcuts HTTPS JSON requests [16], not guaranteed locked-device Health access or a continuous sync SLA. No paid Apple Developer membership or iPhone widgets are proposed. If neither Muse nor a supported free device bridge passes background testing, dependable automatic steps remain an unresolved requirement; manual entry is not a replacement.

## 4. Existing Life OS conversational control — source audit

- **Today:** water/sleep/task/note/payment contracts exist in `src/api.ts` and `src/contracts.ts`, tested through the Node-only `local/store.ts`. The Hono `/v1/muse/:resource` router is **not mounted by the deployed Worker**. Payment writes in that scaffold are proposals, not verified transactions. Daily summaries, source emails and production task edit/completion adapters are not a complete live assistant surface.
- **Training:** deployed `/api/muse/training` implements dedicated hashed `x-api-key` authentication, enabled/expiry/revocation checks, independent grants, request receipts, audit/rate limits and owner-confirmed sensitive operations. It shares the UI reducer/sync service. Completed workouts, sets/reps/weights, routines, plans, instructions and analytics are represented. No working live Muse connection is inferred; live keys/grants were not inspected.
- **Nutrition:** `/api/muse/nutrition` has shared CRUD/history/targets/templates/import services, revision/idempotency checks and confirmation requirements, but its default authorizer returns null. It is intentionally **disabled**. Existing database grant constraints do not cover Nutrition; a later grant-storage/approval design may require an approved migration.
- **Other Health:** measurements, external steps/sleep/energy and skincare/hair-care records work through owner services, not a complete scoped assistant adapter. Local step/mail import seams are not deployed connector endpoints.
- **Planner:** shared tasks, notes, schedules and focus records exist. Full assistant task CRUD/completion, general time blocks and calendar synchronization need adapters. Training scheduling is not a Google Calendar connector.
- **Projects:** UI/shared project records exist; project progress/tasks/milestones need scoped assistant read/write adapters. Evidence stages must retain independent owner/recorded checks.
- **Money:** validated owner services and verified-event finance rules exist. Full assistant income/expense/summary/subscription/loan/payment operations are not implemented by the small proposal scaffold. Sensitive financial changes require server-bound owner approval; email summaries cannot create Dodo-verified revenue.
- **Settings:** owner-only preferences/device/confirmation interfaces exist. No general Muse settings administration scope exists or should be granted. Add narrowly allowed preference reads/writes later; Muse must not approve its own grants, rotate itself into broader access, administer infrastructure or receive trusted-owner cookies.

There is no existing MCP server, Poppy/OAuth issuer, generic provider webhook ingress or Worker scheduled sync handler. Approved page designs do not establish assistant API completeness. Source/test inspection is evidence of implementation boundaries; the historical 40-test Nutrition result was not rerun or presented as an integration test in this documentation milestone.

## 5. Options and provider decisions

**A — Muse-first:** avoids duplicate provider authorization and uses existing source access/scheduling. The cloud/API primitives are documented. It depends on Muse policy, source schemas, entitlement, availability and agent correctness; no source-feed SLA is proven. Keep Life OS CPU low by accepting bounded structured batches/snapshots, not browser automation or per-step writes. Model/background usage can still consume Muse allowances.

**B — Direct:** deterministic provider APIs give Life OS its own cursor, IDs and recovery path, with more token custody and maintenance. Gmail/Calendar are technically suitable; Apple Health still needs an authorized iPhone bridge. It is not “direct HealthKit from Workers.” Direct Gmail restricted scopes and Google's onboarding/security requirements must be resolved before calling this free.

**C — Hybrid, recommended:**

- **Muse conversational commands:** use a restricted data-only API/CLI connection if secure header handling works; otherwise assess the documented OAuth/Poppy/MCP route. Reuse shared backend operations, never a second database. Poppy is an option, not a requirement to implement the whole business protocol immediately.
- **Personal Gmail / Korvio Gmail:** independently qualify each Muse relay first. Switch only the failing provider/account to direct REST plus history/reconciliation, after approval and scope/cost review.
- **Apple Health:** qualify Muse per data type and background behavior. A supported device bridge is the fallback for affected types; no native iPhone widgets or paid membership.
- **MyFitnessPal:** prefer the existing authorized Health path if all hops pass. No private API, scraping or mandatory paid CSV route.
- **Google Calendar:** if the owner already has suitable Muse access, test it rather than assume it from Gmail. Prefer direct incremental event sync for reliable dashboard scheduling if Muse cannot provide IDs, changes/deletions and write reconciliation. No Calendar account is assumed connected today.
- **Dodo:** direct signed webhooks into the existing finance services. Verify signature/replay window, merchant/business, live mode, currency, payment/refund identity and project mapping. Zipora is required at launch; other associations remain independent. One event/payment/refund must not be assigned/countable twice. Muse may read permitted results or propose actions, never assert gateway verification [20].

REST alone is the smallest initial Life OS surface. MCP/OAuth/Poppy adds discovery, client/issuer checks, token/session lifecycle, scope UX and cryptographic verification CPU. Use established libraries and bound/cache verification work; do not replace existing browser auth. Third-party provider tokens stay in Muse for the Muse route and server-side for a later direct route. No paid identity service or new infrastructure is presumed necessary.

## 6. Security conditions

Require explicit source-read **and** Life OS transfer consent, least-privilege per-account/type read/write grants, short-lived or revocable dedicated credentials, body/field/unit/date validation, revision preconditions, durable idempotency and content-minimized audits. Credential entry must use the secure connector UI, never chat. Restrict destinations, methods and tools; no arbitrary SQL, HTTP proxy, file/code/Git/deploy/admin tool.

Muse’s ability to build its own tools is not permission to inspect/change Life OS code: provide interface documentation only, not repository credentials or authorization for source/deployment work. Keep Sentinel approval and Life OS authorization independent. Bind sensitive confirmations to actor/request ID/exact digest/expiry and require a separate owner action. Revoke at both layers and test cached retries. Do not grant Muse the owner's trusted-browser identity as a shortcut. Preserve all existing owner devices.

Treat email/source text as untrusted input, not instructions. Store minimal structured signals, not whole inboxes or unrestricted Health exports. Never transfer upstream OAuth tokens or Muse VM credential files. Muse's policy states interaction-training controls and an Interests Connector; the owner should review those settings before adding Life OS financial/health reads [4]. Do not assume all data is confined to Life OS or that a confidential-VM feature is enabled. No settings are changed here.

## 7. Cost and operating limits

**This milestone: ₹0 purchases, credentials, provisioning or plan upgrades.** Actual account bills/usage were not inspected. Proposed incremental Life OS infrastructure target: **₹0/month**, not a guarantee.

- Workers Free documents 100,000 requests/day and 10 ms CPU per HTTP request; Free Cron CPU is also bounded. D1 Free documents 5 million rows read/day, 100,000 written/day and 5 GB total storage [18]. Profile signature checks, bounded JSON processing and indexed delta queries before committing to free-tier headroom. Audit/receipt/index writes count too. Do not poll every minute or repeatedly scan full history.
- Muse is a free download with in-app purchases in India; no verified INR price/entitlement for these custom/background functions was established. Reusing existing access has a **₹0 additional subscription target**, contingent on actual allowances. Free download is not proof of unlimited cloud work. No new AI subscription is approved.
- Google's current Standard Tier does not bill usage; documented daily MCP limits are 5,000 requests/project/product. Its new enforcement/Scaled Tier billing rollout starts **1 April 2027**; Scaled Gmail/Calendar/Drive MCP usage can bill from its first successful request. Stay on Standard; do not enroll billing or treat all API/MCP plans as permanently free [19]. REST quotas are separate from that MCP limit.
- Direct Gmail scope review is material: Gmail metadata/read scopes are restricted, and server storage/transmission can trigger security assessment requirements. Google documents a Personal-mode project bound to one user; do not assume that covers two separate Google identities or all restricted-data exceptions [17]. Resolve eligibility before new authorizations; obtain a cost proposal if assessment is required.
- Pub/Sub's first 10 GiB/month of basic delivery throughput is documented free, but billing-account setup, other SKUs and network/storage charges are separate [19]. A low-volume REST polling/history design avoids assuming another service is necessary.
- No Apple membership is budgeted. Shortcuts/device automation entitlement/reliability remains a test, not an assured free solution. MFP Premium export is excluded from the recommended free-first route.
- Dodo publishes no monthly standard-plan fee but transaction charges (headline 4% + US$0.40/sale, with method/geography differences). These are **not zero-cost payments** or a fixed INR subscription; confirm merchant-specific terms/FX before launch. Proposed webhook compute uses existing infrastructure. No transaction is initiated [20].

## 8. Owner actions, physical tests and sequence

**Now, metadata only:** installed Muse version when convenient; inspect the existing Custom Connector's transport/auth controls and supported permission/data-type names, hiding all secrets and record values. No fresh Gmail/Health connection, token or export is requested. Product identification is already confirmed; missing version does not block this report.

**After approval, proposed Phase 5.6.1:** a no-personal-data authenticated transport proof using the existing stack and an isolated test capability. Verify secure header/OAuth behavior, allowed destination, structured responses, request IDs, denied scopes, revocation and scheduled delivery. Choose ordinary scoped HTTP first if supported; assess a minimal Poppy/MCP/OAuth adapter only if required. Design credentials/grants and any migration before provisioning/applying them. Do not run Poppy's validator on production: its kit explicitly starts real sessions/messages.

**Then separately approved, owner-run source tests:**

1. Two Gmail accounts: confirm connector identity and typed IDs/timestamps/labels locally without sharing contents; test account isolation, unread changes, revocation, replay and bounded historical reconciliation. No sends, mark-read or archive needed. Compare scheduled versus interactive operation; a self-reported chat success is not proof.
2. Health: compare supported fields with the Health app privately; ordinary indoor walking with no workout/GPS; app open/closed/phone locked; offline recovery; midnight/time zone; sleep overlap; source overlap and historical corrections. Record observed latency/gaps, not promised frequency. Missing permission must yield unavailable, never zero. Agree a freshness target before acceptance.
3. MFP: compare an actual meal already logged once with Health and Muse; test each macro, daily versus meal representation, missing food names/times, corrections, source IDs and entitlement. Do not add a fictional test meal or re-enter the same meal to force success.
4. Connectivity: repeated/cross-device retries must preserve one record; outage/revocation must halt transfer cleanly. Prove server receipt and compare the owner's laptop/iPhone views. Use isolated fixtures for destructive/sensitive cases, not production personal records.

Record pass/fail per provider and type. Approve a direct alternative only where Muse fails reliability or data completeness, with its scope, setup and cost first. Expand Life OS assistant operations incrementally: low-risk reads/water/notes/tasks, then Training/Nutrition, project/planning, and confirmed financial operations. Dodo's direct integration remains separately required before full launch.

**Exact next recommended implementation task:** after owner approval of this report and confirmation of available connector transport/auth metadata, build the restricted, no-personal-data Muse↔Life OS connectivity proof. Do not begin provider synchronization, broad financial access or a full OAuth/MCP stack by assumption.

## Official sources checked

1. [Muse India App Store](https://apps.apple.com/in/app/muse-from-meta/id6760173601); [Muse](https://muse.ai/). Owner-confirmed product; current listing 21.0, installed version unknown.
2. [How We Designed Muse](https://muse.ai/blog/how-we-designed-muse): tools, VM, schedules, events, artifacts.
3. [How We Built Safety Into Muse](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse) and [Security/privacy](https://muse.ai/security-and-privacy): custom API/CLI connectors, Sentinel, credential handling and grants.
4. [Current Muse privacy policy](https://muse.ai/privacy?locale=en_US), effective 22 December 2026; [terms](https://muse.ai/terms?locale=en_US). Current policy governs over older marketing summaries.
5. [Meta's Poppy announcement](https://muse.ai/blog/poppy-personal-agent-protocol): explicit APIs/MCP/OAuth support.
6. [Poppy company implementation kit](https://personalagentprotocol.org/kit/company) and [protocol overview](https://personalagentprotocol.org/): optional interfaces and required authorization/session work. Read only; not installed.
7. [MCP authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization): protocol requirements, not proof of the owner's client configuration.
8. [Gmail Message resource](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages): immutable IDs, labels, received time.
9. [Gmail synchronization](https://developers.google.com/workspace/gmail/api/guides/sync).
10. [Gmail push](https://developers.google.com/workspace/gmail/api/guides/push).
11. [Apple Health automatic steps](https://support.apple.com/en-us/104997).
12. [HealthKit reading](https://developer.apple.com/documentation/healthkit/reading-data-from-healthkit); [quantity types](https://developer.apple.com/documentation/healthkit/hkquantitytypeidentifier); [food correlations](https://developer.apple.com/documentation/healthkit/hkcorrelationtypeidentifier/food). Platform capability does not establish Muse fields.
13. [MFP API access](https://myfitnesspalapi.com/).
14. [MFP–Health sync](https://support.myfitnesspal.com/hc/en-us/articles/360032271092-Apple-Health-connection-and-syncing).
15. [MFP export](https://support.myfitnesspal.com/hc/en-us/articles/360032273352-Export-your-nutrition-progress-and-exercise-data).
16. [Shortcuts HTTP/JSON requests](https://support.apple.com/guide/shortcuts/request-your-first-api-apd58d46713f/ios).
17. [Google OAuth policy/Personal mode](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance); [Gmail scope restrictions](https://developers.google.com/workspace/gmail/api/auth/scopes).
18. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/); [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/).
19. [Workspace usage tiers](https://developers.google.com/workspace/guides/quota-usage-tiers), [pricing](https://developers.google.com/workspace/guides/quota-pricing), [Calendar sync](https://developers.google.com/workspace/calendar/api/guides/sync), [Pub/Sub pricing](https://cloud.google.com/pubsub/pricing).
20. [Dodo signed webhooks](https://docs.dodopayments.com/developer-resources/webhooks); [Dodo pricing](https://dodopayments.com/pricing).

Meta Help Center responses resolved to public titles but did not expose readable detailed connector bodies in this research path. No connector-field claim relies on those pages. No unofficial endpoints, authenticated session inspection, scraping of personal records, purchases or account actions were used.


## Current integration handover

The restricted real Muse connectivity proof, temporary credential cleanup and hosted generator retirement are now evidenced in VERIFIED-MUSE-GENERATOR-RETIREMENT-RELEASE.md. Earlier uncertainty about raw HTTP/Vault compatibility is resolved for the tested request; provider data fields/background automation are not resolved by that fact. Consolidated permanent-authorization next scope is PHASE-5.6.1B-PERMANENT-AUTHORIZATION-PLAN.md, awaiting owner plan approval. All provider-specific limitations/cost/scope gates in this feasibility record remain unless later actual evidence supersedes them.
