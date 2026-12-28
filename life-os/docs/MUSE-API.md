# Muse HTTP contract · life-os-assistant/1

## Copy to Muse

```text
Use personal-life-os only at https://life-os-today.preethambhandary384.workers.dev with Secure Vault Bearer injection and User-Agent Personal-Life-OS-Muse/1.0. Never display or log credentials, headers or personal response bodies. No redirects. GET /api/muse/v1/capabilities. Check grants and operations.contracts by resource and action. Perform ONLY three reads now. POST separate application/json bodies to /api/muse/v1/operations. Replace day with the current Asia/Kolkata date at execution and use a fresh UUID per request.
{"requestId":"ea231678-260a-460e-a2af-a17cbafce241","resource":"water","action":"read","day":"2026-12-28","limit":50}
{"requestId":"ea231678-260a-460e-a2af-a17cbafce242","resource":"tasks","action":"read","day":"2026-12-28","limit":50}
{"requestId":"ea231678-260a-460e-a2af-a17cbafce243","resource":"notes","action":"read","day":"2026-12-28","limit":50}
Report HTTP statuses, request IDs, totalMl and targetMl (null means unknown), task count and completed count from items[].completed, and note count only. Flag possible truncation at 50. Do not write. For future explicit requests use the discovered write schema, never invent data, reuse an identical body and requestId on retry, and stop on conflicts.
```

## Transport and discovery

HTTPS only, no query, cookies or redirects. Use Authorization with Bearer and a single space before the Vault value. GET /api/muse/v1/status and GET /api/muse/v1/capabilities return status connected, protocol, serverTime ISO UTC, grants [{resource,action}] and capabilities [{resource,pages,implemented,enabled}]. Enabled means at least one grant. Only capabilities adds operations {path,method,contentType,timeZone,createdUnit,retry,contracts:[{resource,action,requestSchema,rules}]}. Schemas describe valid request shapes. Enforce contextual rules below too. Always check the exact grant.

POST /api/muse/v1/operations accepts one strict UTF-8 JSON object up to 24576 bytes. The exact operation is the pair resource (water, tasks, notes) and action (read, write). No operation, protocol, token or confirmation field. Each pair requires its own matching grant. All fields required unless marked optional.

## Reads

Use the three complete examples above. requestId is a UUID, day is YYYY-MM-DD in Asia/Kolkata (UTC+05:30), limit optional integer 1–50 default 20. HTTP 200 returns {requestId:UUID,items:Record[]} where each record has its full write shape below. Filters by record day, not task due date, priorities or overdue state. First N active IDs by creation time then ID, no paging or guaranteed output ordering. Empty items means no matching records. Water adds totalMl (sum for entire day irrespective of limit, null when unlogged) and targetMl (current daily goal in ml, nullable if unavailable, not historical). Never infer zero or a default from missing fields. Reads are fresh, not cached by UUID.

## Writes · examples for isolated fixtures only

Each line is one complete body. Never submit these examples to production.

```jsonl
{"requestId": "33096999-a760-4412-b096-61cf80f4bc73", "resource": "water", "action": "write", "record": {"id": "67f81c31-1f93-4e17-9cba-943cbfed9ef2", "created": 1798439400000, "day": "2026-12-28", "revision": 1, "kind": "water", "ml": 250}}
{"requestId": "7fc905cd-0fdc-4187-a083-f3c0907e5b74", "resource": "tasks", "action": "write", "record": {"id": "7e3dc581-fa0d-4826-9940-3eaff61ac5da", "created": 1798439400000, "day": "2026-12-28", "revision": 1, "kind": "task", "title": "Fixture", "completed": false, "urgent": false, "project": "", "due": "2026-12-29"}}
{"requestId": "33ac95c4-a94d-459f-a95d-7e1adebf30ed", "resource": "tasks", "action": "write", "record": {"id": "7e3dc581-fa0d-4826-9940-3eaff61ac5da", "created": 1798439400000, "day": "2026-12-28", "revision": 2, "kind": "task", "title": "Fixture", "completed": true, "urgent": false, "project": "", "due": "2026-12-29"}}
{"requestId": "8088255b-05da-4eb8-aba9-b8d272786ba8", "resource": "notes", "action": "write", "record": {"id": "57b0f87c-97f0-4357-859f-2708f5162930", "created": 1798439400000, "day": "2026-12-28", "revision": 1, "kind": "note", "type": "Thoughts & ideas", "body": "Fixture", "project": ""}}
{"requestId": "7e51416f-9a4a-4c06-8bb2-b335dfdb3b11", "resource": "notes", "action": "write", "record": {"id": "57b0f87c-97f0-4357-859f-2708f5162930", "created": 1798439400000, "day": "2026-12-28", "revision": 2, "kind": "note", "type": "Thoughts & ideas", "body": "Revised fixture", "project": ""}}
```

- Send the full record. Use a distinct UUID id and revision 1 for a new record. created is integer Unix milliseconds 0–8640000000000000. For edits preserve id, day, created and kind and increment the current revision by exactly one. Never guess the current version.
- water requires kind water and integer ml 1–5000. Append only. No target writes.
- tasks requires kind task, nonblank title up to 150 UTF-16 units, boolean urgent and completed, project and optional due (YYYY-MM-DD, omit to clear). Completion and reopening are ordinary full edits.
- notes requires kind note, nonblank body up to 4000 UTF-16 units, type exactly Thoughts & ideas or Daily reflection, and project.
- project is the empty string or Korvio, Zipora, SubmitFarm, CareerRadar, InkLayer, Jobs. No extra fields, null optionals or credential-like reserved prefixes.
- HTTP 201 {requestId:UUID,replayed:false} commits. HTTP 200 {requestId:UUID,replayed:true} acknowledges an earlier write. Retry the identical logical body including both IDs and created. New intent requires a new requestId. No destructive operation is authorized. Water deleted=true returns 403 owner_confirmation_required with available=false. No in-band confirmation bypass.

## Failures and controlled verification

JSON errors have an error string. 400 invalid_request or invalid_record, 401 unauthorized, 403 permission_denied or authorization_changed, 404 not_found, 405 method_not_allowed, 409 idempotency_conflict or revision_conflict, 413 request_too_large, 415 json_required, 426 https_required, 429 rate_limited, 503 unavailable. Shared service rejections may return operation_rejected with their HTTP status. Respect 60 authenticated calls per minute and additional IP throttling. Back off on 429 or transient errors. Stop on denial. On revision conflict read the latest authorized version and reconcile with the owner. Never blindly rewrite. Edge errors can be non-JSON.

For one intended write, wait for the owner to request an actual drink or note. Check the day first. Save the exact payload for the retry in volatile memory, submit once, retry unchanged and check the same ID once in a fresh read and on both devices. If the list is capped, verify in the UI. No cleanup writes, dummy records or forced credential changes.

## Health boundary

No Apple Health import contract is advertised. Neither steps nor apple-health is authorized. Water write cannot carry a health record. See APPLE-HEALTH-IMPLEMENTATION-PLAN.md for local qualification only.
