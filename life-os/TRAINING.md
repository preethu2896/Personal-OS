# Advanced Training — implementation and acceptance

## Shared records

Migration `0011_training.sql` adds Training records, indexed session children and history, a unique unfinished-session constraint, revision preconditions, owner/API audit entries, and disabled-by-default assistant key/grant/confirmation/receipt tables. It seeds no personal workouts, routines, schedules, keys or grants. Existing tables and saved records remain intact.

Training uses the existing `/api/today` change stream, IndexedDB journal, offline queue, receipts and server readback. Sets have individual stable IDs/revisions. Session snapshots preserve the exercise name, mode and muscle mapping used at the time. Edits recompute statistics from source records. A start/finish is an atomic multi-record batch, with checked revisions for its dependencies; a 200-set routine uses bounded SQL statements rather than one statement per set.

Only one unfinished workout is permitted. Independent set edits can merge; editing the same record requires review. Concurrent session starts retain the losing device's local progress in the existing review archive rather than combining two sessions. Local writes must be acknowledged before closing; a browser cannot guarantee an unfinished IndexedDB transaction survives immediate process termination. Offline data is not a remote backup until server-verified sync completes.

## Interface

Health → Training has Dashboard, Workout, Routines, Exercises, Schedule, History and Progress. Training starts paused. Restart/pause is explicit. Optional templates are reviewable and never assigned automatically. Current logging supports load, added bodyweight, assistance, time and distance; individual set types, RPE/RIR, notes, exercise ordering/replacement and configurable rest. Rest timestamps persist, including paused remaining duration. Background audible alarms are not promised by a PWA.

Finished workouts preserve skipped sets; corrections require confirmation. Volume is external load × repetitions for completed non-warm-up weight/bodyweight sets. It excludes assistance and unmeasured body mass. Epley estimated 1RM uses completed non-warm-up loaded sets of 1–12 repetitions. It is labelled an estimate. Primary/secondary muscle counts are set involvements, not growth, readiness or recovery estimates. Earlier simple health exercise logs remain intact and are listed separately without invented session times.

Today, Planner and Health consume these same records; weekly plans and dated overrides do not duplicate schedule blocks. The existing anatomical geometry, textures, material settings and attribution remain; only data-driven primary/secondary highlighting and range inspection were added. Physical-device rendering performance and comprehensive anatomical validation remain pending acceptance requirements. Windows widgets will consume these records in their own phase; native iPhone widgets remain excluded.

## Restricted Muse API

`GET /api/muse/training?resource=exercise|routine|schedule|session|rest|control|analytics`

`POST /api/muse/training`, JSON operation plus `Idempotency-Key` UUID. Authentication is `x-api-key`; only hashes are stored. No keys or grants are provisioned in this release. Enabled, expiry, revocation and independent per-resource read/write grants are checked on every request, including retries. The rate limit is 60 requests/minute/client. Responses to write-only clients contain record IDs/revisions, not unrelated records.

The strict `trainingOperation` schema in `src/training-domain.ts` is the executable API contract and shared UI/server business logic. Supported actions:

- `control.set`
- `exercise.save`, `exercise.delete`
- `routine.save`, `routine.duplicate`, `routine.delete`, `routine.fromSession`
- `schedule.save`, `plan.save`
- `session.start`, `session.pause`, `session.resume`, `session.finish`, `session.discard`, `session.notes`, `session.correct`
- `session.exercise.add`, `.remove`, `.replace`, `.reorder`, `.configure`
- `set.add`, `set.edit`, `set.remove`
- `rest.start`, `rest.adjust`, `rest.pause`, `rest.resume`, `rest.cancel`

Example operation: `{"action":"set.edit","id":"WORKOUT_UUID","setId":"SET_UUID","patch":{"weight":40,"reps":10,"state":"complete"}}`.

Sensitive assistant changes carrying `confirm:true` return 202 awaiting owner confirmation. The owner reviews the proposal in Settings → Review assistant training requests. A separate trusted-browser endpoint approves or denies it; Muse cannot approve itself. Approval is bound to the exact request digest and expires after 15 minutes. Retrying the same approved request records the change and its receipt atomically. Changed contents with a reused key are rejected. Audit entries contain action, actor, IDs, revision and outcome, never API keys or complete note bodies. There are no code, Git, deployment, infrastructure or unrestricted database operations.

## Infrastructure

No new service, paid plan, database or external integration is required. No per-second timer writes occur. Indexed queries restrict write validation to metadata and relevant session children. `/api/training/usage` provides owner-only D1 query metadata; actual account quota consumption and Worker CPU must be checked in Cloudflare analytics. Query duration and rows read are not Worker CPU measurements. Free-tier headroom is not guaranteed as history grows.

## Verification

Use Node 24.12+, `npm run build:training`, then `npm run check`. For the isolated responsive suite, run `node tests/browser-host.ts --devices` in one terminal and `python tests/training_ui.py` in another. Fixtures never target production. Live verification must remain read-only for workout data. Physical iPhone/laptop Training synchronization, device GPU/battery use and live Muse behavior require the owner's later tests; existing physical page sync confirmations do not verify these new features.
