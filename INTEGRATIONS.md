# External integrations — scope and approval gates

This is documentation only. No new accounts, keys, grants, costs, migrations, or external services are authorized. All connection controls belong in Settings and all private values remain outside Git.

| Integration | Existing evidence / state | Remaining gate |
|---|---|---|
| Dodo Payments (Zipora first) | Verified-event revenue views and safeguards in source; no live connection verified | Approve permissions/architecture and verify signatures, ownership, idempotency/refunds and genuine live behavior |
| Apple Health (steps) | Manual record model; approved requirement addendum describes read-only HealthKit proposal | iOS/architecture approval; real-device day-zone, stale/offline, permissions and deduplication tests |
| Gmail | Disconnected per prior release record | Exact account scopes, priority display requirements and owner approval; no mail access assumed |
| Muse | Restricted Training operation API implemented and tested; no key/grant provisioned; anonymous call rejected | Verify owner-approved live contract, data/resource scopes, key lifecycle, confirmation, audit and revocation; never grant code/Git/deploy/infrastructure access |
| Other integrations (including nutrition providers if requested) | No approval/implementation assumed | Owner supplies exact scope and architecture, including free limits and costs |

See [requirements addendum](Today/Requirements.md), [application README](life-os/README.md) and [Training contract](life-os/TRAINING.md). Do not start this phase as part of deployment continuity. Establish least privilege, authenticate, verify with genuine authorized records, and record implementation/local/production/physical evidence separately.
