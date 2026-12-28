import type { DatabaseSync } from "node:sqlite";
import { stepReading, mailSignal, taskEdit } from "../src/contracts.ts";
// Internal import seams only. No Muse route can assert provider provenance.
export function importSteps(
  db: DatabaseSync,
  input: unknown,
  received: number,
  consent: "apple.steps.ingest" | null,
) {
  // Local qualification only. A future Worker must derive consent and
  // aggregate provenance from trusted server state, never request fields.
  if (consent !== "apple.steps.ingest") throw Error("not authorized");
  const r = stepReading.parse(input);
  const time = Date.parse(r.measuredAt);
  if (time > received) throw Error("future measurement");
  if (
    !Number.isSafeInteger(received) ||
    r.zone !== "Asia/Kolkata" ||
    new Date(time + 330 * 60000).toISOString().slice(0, 10) !== r.day
  )
    throw Error("invalid step interval");
  return db
    .prepare(
      `INSERT INTO steps VALUES(?,?,'apple',?,?,?)
 ON CONFLICT(day,zone,source) DO UPDATE SET total=excluded.total,measured_ms=excluded.measured_ms,synced_ms=excluded.synced_ms
 WHERE excluded.measured_ms>steps.measured_ms`,
    )
    .run(r.day, r.zone, r.total, time, received).changes;
}
export function importMail(db: DatabaseSync, input: unknown) {
  const r = mailSignal.parse(input);
  return db
    .prepare(
      `INSERT INTO mailbox_item VALUES(?,?,?,?,?)
 ON CONFLICT(account,message_id) DO UPDATE SET category=excluded.category,priority=excluded.priority,updated_ms=excluded.updated_ms
 WHERE excluded.updated_ms>mailbox_item.updated_ms`,
    )
    .run(
      r.account,
      r.messageId,
      r.category,
      r.priority,
      Date.parse(r.updatedAt),
    ).changes;
}
export function completeTask(db: DatabaseSync, input: unknown) {
  const t = taskEdit.parse(input);
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = db
      .prepare(
        "UPDATE tasks SET completed=?,revision=revision+1 WHERE id=? AND revision=?",
      )
      .run(Number(t.completed), t.id, t.revision);
    if (result.changes)
      db.prepare(
        "INSERT INTO changes(resource,record_id,revision) VALUES('tasks',?,?)",
      ).run(t.id, t.revision + 1);
    db.exec("COMMIT");
    return result.changes ? "saved" : "conflict";
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
