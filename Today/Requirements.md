# Personal Life OS · Permanent product requirements addendum

This record extends the master brief. Product requirements remain in effect. Routine development/merge/deployment gates are superseded by the standing owner authorization in ../AGENTS.md; new scope and reserved high-risk actions still require approval. Windows desktop widgets are in scope for the first desktop release. Future macOS support is a portability constraint.

## Approval record and roadmap

- 3.1 Today approved. All connection and configuration controls belong exclusively in Settings.
- 3.2 Health approved. Preserve Diego Luján García’s Male Full Body Ecorche, source link, CC BY 4.0 attribution and modification notices, muscle selection, workout mapping and approved responsive layout. Reference anatomy only.
- **Open development acceptance requirements** include physical-device performance on real phones and desktop hardware (frame pacing, load, GPU memory and battery), comprehensive validation of all muscle masks, anatomical labels, seams and workout mappings from every angle, and further rendering optimization with side-by-side quality checks. Software-rendered previews do not clear these requirements.
- 3.3 Planner, 3.4 Projects and 3.5 Money approved. 3.6 Settings approved with multi-project Dodo associations.
- 3.7 Dedicated desktop widget visual design begins only after all core pages and Settings are visually approved. Review all sizes, themes, content states, window placement, tray, Settings and privacy flows before seeking separate widget approval.
- Phase 4 technical architecture, security and costs require approval before Phase 5 development. No database, external account, service, API key or paid resource without explaining need, free limits and expected cost and obtaining consent.

## Full launch requirements

Full launch requires Dodo Payments for Zipora and the private assistant API. Phase 4 must plan architecture, permissions, database, costs and integration flows. Phase 5 must implement and verify both before launch. Settings owns connection setup, permission management and credentials. Zipora is the required initial project, with other associations managed in Settings. Phase 5 must verify signatures and project ownership server-side, uniquely constrain provider payment and refund IDs, inherit refund ownership, reject conflicting mappings and prevent double-counting across Money and Projects. Suppress revenue without verified payments. Neither service is connected in the visual prototype.

## Desktop companion

The companion runs separately from the browser dashboard and operates with the browser closed. Design each of the following in small, medium and large variants. Small exposes the essential value and primary action. Medium adds context. Large adds detail and secondary actions. Preserve the illustrated journal identity and approved type system.

- Daily greeting with local clock and 24-hour day dial. Distinguish elapsed time from planned blocks.
- Current and upcoming activity with time and gaps.
- Top three priorities with completion and project links.
- Water with quick 250 ml logging, undo and progress toward the editable goal.
- Sleep summary using recorded intervals.
- Steps using dated readings.
- Nutrition with calories and protein.
- Skincare and hair care reminders using configured routines and actual usage.
- Needs You with urgent approvals, replies, deadlines and payment actions.
- Project tasks and milestones with due dates.
- Focus timer with selected task, pause, resume and stop.
- Daily expenses and upcoming payments in INR with privacy masking.
- Quick notes with project assignment.
- Quick add for tasks, time blocks, notes, health and money records.

All widget preferences live in Settings → Desktop widgets. Include independent pinning, size bounds and presets, per-display positioning, always-on-top, optional transparency with opaque fallback, light/dark/system, startup with Windows (opt-in), notification categories, quiet hours, redaction and lock behavior. Direct drag and resize update the same Settings layout. Restore visible bounds across DPI, sleep, restart and monitor changes. The tray can temporarily hide/show, pause reminders, lock, open Settings or exit. No separate preferences in the tray or widgets. All external integrations and credentials remain exclusively in Settings.

## Architecture considerations for Phase 4

- Preferred candidate is one Tauri 2 desktop process with separate frameless windows, shared local state and system WebView2 on Windows. Keep presentation and record commands portable. Isolate shell, key storage, startup, tray, notification and positioning adapters for future macOS. Validate transparent windows, keyboard access, scaling and runtime availability on supported Windows versions. No recurring framework fee. Signing, distribution and any runtime deployment remain to be assessed before approval.
- Windows 11 native widgets are hosted in the Widgets Board. They suit glanceable summaries and quick actions. Host placement and lifecycle cannot guarantee an independently positioned persistent overlay. Evaluate as an optional provider only, reusing the same records. Do not require a second implementation for launch.
- One authorized sync coordinator and shared record IDs across dashboard, PWA and widgets. Only send each window permitted fields. Keep secrets out of webviews. Use protected local storage, durable idempotent offline commands, conflict review, last-sync time and visible pending, offline, failed, stale and disconnected states. Deduplicate reminders across windows and devices. Never imply a queued action is synchronized.
- Mask sensitive fields by default in notifications, hide on session lock, support immediate privacy mode and require confirmation for sensitive changes. No automatic payment execution. Preserve manual logging when disconnected.
- Render on changes, use minute boundaries for clocks and a deadline for focus, stop hidden updates, batch sync, unload unused views and avoid polling. Never load or continuously render anatomical 3D in widgets. Profile CPU, working set, startup and energy at idle and during interaction with one, several and all widgets before setting release limits.

### Official research references

- [Windows Widgets Board](https://learn.microsoft.com/en-us/windows/apps/design/widgets/) and [providers](https://learn.microsoft.com/en-us/windows/apps/develop/widgets/widget-service-providers)
- [Tauri window API](https://v2.tauri.app/reference/javascript/api/namespacewindow/), [WebView2 prerequisites](https://v2.tauri.app/start/prerequisites/), [tray](https://v2.tauri.app/learn/system-tray/), [autostart](https://v2.tauri.app/plugin/autostart/) and [notifications](https://v2.tauri.app/plugin/notification/)

## Automatic daily steps · Today and Health

- Use the same dated Apple Health daily total in Today and Health. Include ordinary indoor walking recorded while carrying the iPhone. No walking session, GPS, location permission or workout authorization. Never estimate missing steps.
- Proposed iOS companion requests read-only HealthKit stepCount access through Settings. Use cumulative daily statistics from calendar midnight through now in the configured day zone (IST in the previews). Use the combined HealthKit total to avoid adding overlapping iPhone and watch samples. Verify against the Health app. Requery on foreground and on permitted background updates. Delivery can be delayed.
- Send only the daily total, day, time zone and freshness metadata through the approved authenticated sync path. Replace totals idempotently, account for corrections and reject out-of-order updates. Keep manual fallback separate. Never add it to Apple Health totals. Do not send location, raw samples or routes.
- Show the last successfully synced timestamp, including date and zone, only after a successful transfer. Mark cached results stale when offline. Keep the prior timestamp after failures. Never carry yesterday’s count forward. Missing, unreadable or inaccessible totals show Unavailable. Display zero only for a recorded zero. Show Never synced before the first successful sync.
- Release checks include real-device indoor walking, background delay, offline recovery, permission changes, overlapping sources, genuine zero, day rollover and time zone changes. Live sync remains pending iOS and architecture approval.


## Permanent engineering workflow update

Approved implementation milestones include related testing/fixes, GitHub checkpoints, verified main merge, existing automatic deployment, hosted verification and documentation. No repeated routine approvals. Keep failing work off main, preserve data/auth/infrastructure/designs and distinguish local/hosted/physical evidence. Free-first and the reserved actions in [AGENTS.md](../AGENTS.md) remain binding. A new integration milestone still needs its scope/plan approved before work starts.
