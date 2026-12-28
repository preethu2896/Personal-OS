import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh } from "../local/store.ts";
import { importMail, importSteps as ingest } from "../local/sync.ts";
import { stepsForDay } from "../src/display.ts";
test("fresh schema has no private financial values, unknowns stay empty", () => {
  const db = fresh();
  assert.equal(
    db.prepare("SELECT status FROM project WHERE id='inklayer'").get()?.status,
    "undecided",
  );
  assert.deepEqual(
    Object.values(
      db
        .prepare(
          "SELECT outstanding_paise,next_paise,next_due FROM loan WHERE id='canara'",
        )
        .get()!,
    ),
    [null, null, null],
  );
  assert.equal(
    db.prepare("SELECT outstanding_paise FROM loan WHERE id='second'").get()
      ?.outstanding_paise,
    null,
  );
  for (const table of [
    "project_revenue",
    "payments",
    "steps",
    "muse_client",
    "dodo_product",
    "tasks",
    "water",
    "mailbox_item",
  ])
    assert.deepEqual(db.prepare("SELECT * FROM " + table).all(), []);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  assert.equal(
    db.prepare("PRAGMA integrity_check").get()?.integrity_check,
    "ok",
  );
});
test("missing vs zero, corrections, offline, midnight and out-of-order steps", () => {
  const db = fresh();
  const day = "2026-01-01",
    zone = "Asia/Kolkata",
    measuredAt = "2026-01-01T10:00:00Z";
  const received = Date.parse("2026-01-01T12:00:00Z");
  const sample = {
    source: "apple-health-merged-day",
    day,
    zone,
    total: 80,
    measuredAt,
  };
  const importSteps = (db: ReturnType<typeof fresh>, r: unknown, n: number) =>
    ingest(db, r, n, "apple.steps.ingest");
  assert.throws(() => ingest(db, sample, received, null));
  for (const change of [
    { source: "watch" },
    { total: null },
    { zone: "UTC" },
    { measuredAt: "2026-01-01T18:30:00Z" },
  ])
    assert.throws(() =>
      importSteps(db, { ...sample, ...change }, received + 86400000),
    );
  assert.throws(() => importSteps(db, sample, received - 86400000));
  assert.equal(stepsForDay(day).value, "Unavailable");
  db.prepare("INSERT INTO steps VALUES(?,?,'manual',10,1,NULL)").run(day, zone);
  assert.equal(importSteps(db, sample, received), 1);
  assert.equal(importSteps(db, sample, received + 1), 0);
  assert.equal(
    importSteps(
      db,
      { ...sample, total: 0, measuredAt: "2026-01-01T11:00:00Z" },
      received + 2,
    ),
    1,
  );
  assert.equal(importSteps(db, sample, received + 3), 0);
  const latest = db
    .prepare("SELECT day,total,synced_ms FROM steps WHERE source='apple'")
    .get() as { day: string; total: number; synced_ms: number };
  assert.deepEqual(stepsForDay(day, latest, true), {
    value: "0",
    lastSync: received + 2,
    stale: true,
  });
  assert.equal(
    db.prepare("SELECT total FROM steps WHERE source='manual'").get()?.total,
    10,
  );
  assert.equal(
    importSteps(
      db,
      { ...sample, day: "2026-01-02", measuredAt: "2026-01-01T18:30:00Z" },
      received + 86400000,
    ),
    1,
  );
  assert.equal(stepsForDay("2026-01-02", latest).value, "Unavailable");
  assert.throws(() => importSteps(db, { ...sample, total: -1 }, received));
});
test("mailbox identity isolates duplicate IDs and stale priority changes", () => {
  const db = fresh();
  const msg = {
    account: "korvio",
    category: "reply",
    priority: "low",
    messageId: "test",
    updatedAt: "2026-01-01T10:00:00Z",
  };
  assert.equal(importMail(db, msg), 1);
  assert.equal(importMail(db, { ...msg, account: "personal" }), 1);
  assert.equal(
    importMail(db, {
      ...msg,
      priority: "high",
      updatedAt: "2026-01-01T11:00:00Z",
    }),
    1,
  );
  assert.equal(importMail(db, msg), 0);
  assert.deepEqual(
    db
      .prepare("SELECT priority FROM mailbox_item ORDER BY account")
      .all()
      .map((r) => r.priority),
    ["high", "low"],
  );
  assert.throws(() => importMail(db, { ...msg, body: "private" }));
});
test("one manual obligation can only settle once", () => {
  const db = fresh();
  db.exec(
    "INSERT INTO payments VALUES('p','fixture',100,'out',NULL,NULL); INSERT INTO settlement VALUES('p','t',1)",
  );
  assert.throws(() => db.exec("INSERT INTO settlement VALUES('p','t2',2)"));
});
test("ledger after verification isolates test mode, owner, currency and partial refunds", () => {
  const db = fresh();
  for (const mode of ["test", "live"]) {
    db.prepare("INSERT INTO dodo_product VALUES(?,'b','x','zipora',1)").run(
      mode,
    );
    for (const id of ["p", "q", "r", "s", "t"])
      db.prepare("INSERT INTO dodo_event VALUES(?,'b',?,1)").run(mode, id);
    db.prepare(
      "INSERT INTO dodo_payment VALUES(?,'b','pid','x','zipora','p',100,'INR',1)",
    ).run(mode);
  }
  const sql = (v: string) => db.exec(v);
  sql("INSERT INTO dodo_product VALUES('live','b','y','korvio',1)");
  assert.throws(() =>
    sql(
      "INSERT INTO dodo_payment VALUES('live','b','pid','y','korvio','q',100,'INR',1)",
    ),
  );
  assert.throws(() =>
    sql(
      "INSERT INTO dodo_payment VALUES('live','b','other','x','korvio','q',100,'INR',1)",
    ),
  );
  assert.throws(() =>
    sql(
      "INSERT INTO dodo_payment VALUES('live','b','other','x','zipora','missing',100,'INR',1)",
    ),
  );
  assert.throws(() => sql("INSERT INTO dodo_event VALUES('live','b','p',1)"));
  const refund = (id: string, event: string, amount: number) =>
    db
      .prepare("INSERT INTO dodo_refund VALUES('live','b',?,'pid',?,?,1)")
      .run(id, event, amount);
  assert.throws(() => refund("a", "p", 1));
  refund("a", "r", 30);
  assert.throws(() => refund("a", "s", 30));
  sql("UPDATE dodo_product SET active=0 WHERE product='x'");
  assert.throws(() =>
    sql(
      "INSERT INTO dodo_payment VALUES('live','b','other','x','zipora','q',100,'INR',1)",
    ),
  );
  refund("b", "s", 20);
  assert.throws(() => refund("c", "t", 51));
  assert.deepEqual(
    db
      .prepare("SELECT * FROM project_revenue")
      .all()
      .map((r) => ({ ...r })),
    [{ project: "zipora", currency: "INR", net_minor: 50 }],
  );
});
import { stepStatus } from "../src/display.ts";
test("step freshness uses source time and failed attempts do not advance sync", () => {
  const day = "2026-12-28",
    row = { day, total: 0, measured_ms: 1, synced_ms: 200 };
  assert.equal(stepStatus(day, undefined, 201, "pending").status, "pending");
  assert.equal(stepStatus(day, row, 201, "available").status, "connected");
  assert.equal(stepStatus(day, row, 1900000, "available").status, "stale");
  assert.equal(stepStatus(day, row, 300, "error").lastSync, 200);
  assert.equal(stepStatus("2026-12-29", row, 300, "available").total, null);
});
