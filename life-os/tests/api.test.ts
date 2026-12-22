import { test } from "node:test";
import assert from "node:assert/strict";
import { museApi } from "../src/api.ts";
import { fresh, localStore } from "../local/store.ts";
import { completeTask } from "../local/sync.ts";
import type { Scope } from "../src/contracts.ts";

function setup(...grants: Scope[]) {
  const db = fresh();
  db.exec("INSERT INTO muse_client(id,enabled) VALUES('fixture',1)");
  for (const grant of grants)
    db.prepare("INSERT INTO muse_grant VALUES('fixture',?,?)").run(
      ...grant.split(":"),
    );
  let now = 60000;
  const api = museApi(
    localStore(db, () => now),
    async (r) =>
      r.headers.get("Authorization") === "Bearer fixture" ? "fixture" : null,
  );
  function call(
    path: string,
    data?: unknown,
    key: string = crypto.randomUUID(),
  ) {
    return api.request("/v1/muse/" + path, {
      method: data === undefined ? "GET" : "POST",
      headers: {
        Authorization: "Bearer fixture",
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(data),
    });
  }
  return { db, api, call, advance: () => (now += 60001) };
}
const water = { ml: 250, at: "2026-01-01T09:00:00+05:30" };
test("no authentication, no implicit grants, no administrative surface", async () => {
  const { api, call } = setup();
  assert.equal((await api.request("/v1/muse/water")).status, 401);
  assert.equal((await call("water")).status, 403);
  for (const path of [
    "steps",
    "dodo",
    "payments/approve",
    "settings",
    "git",
    "deploy",
    "sql",
    "__proto__",
    "constructor",
  ])
    assert.equal((await call(path, {})).status, 404);
});
test("independent grants and immediate revocation even on retries", async () => {
  const { call, db } = setup("water:write", "tasks:read");
  const key = crypto.randomUUID();
  assert.equal((await call("water", water, key)).status, 201);
  assert.equal((await call("water")).status, 403);
  assert.equal((await call("tasks", { title: "test" })).status, 403);
  const r = await call("tasks");
  assert.deepEqual(await r.json(), { items: [] });
  assert.equal(r.headers.get("Cache-Control"), "no-store");
  db.exec("UPDATE muse_client SET revoked_ms=1");
  assert.equal((await call("water", water, key)).status, 403);
  assert.equal((await call("tasks")).status, 403);
});
test("concurrent replays produce one receipt, one entry and one change", async () => {
  const { call, db } = setup("water:write", "water:read");
  const key = crypto.randomUUID();
  const results = await Promise.all([
    call("water", water, key),
    call("water", water, key),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 201]);
  assert.deepEqual(await results[0]!.json(), await results[1]!.json());
  assert.equal((await call("water", { ...water, ml: 500 }, key)).status, 409);
  assert.equal((await (await call("water")).json()).items.length, 1);
  assert.equal(
    db.prepare("SELECT count(*) n FROM changes WHERE resource!='finance'").get()
      ?.n,
    1,
  );
});
test("unknown fields, impossible dates, malformed IDs, oversize body and unsafe numeric values fail", async () => {
  const { call } = setup("water:write", "tasks:write", "payments:write");
  for (const ml of [-1, 0, 1.1, "250", 10001])
    assert.equal((await call("water", { ...water, ml })).status, 400);
  assert.equal((await call("water", water, "invalid")).status, 400);
  assert.equal(
    (await call("tasks", { title: "t", due: "2026-02-29" })).status,
    400,
  );
  assert.equal(
    (await call("tasks", { title: "t", completed: true })).status,
    400,
  );
  assert.equal((await call("tasks", { title: "x".repeat(26000) })).status, 413);
  assert.equal((await call("tasks?limit=10000")).status, 400);
});
test("payment writes only propose, cannot assert verification or settle", async () => {
  const { db, call } = setup("payments:write", "payments:read");
  const payment = {
    party: "fixture",
    direction: "in",
    paise: 100,
    project: "zipora",
  };
  for (const extra of [
    { verified: true },
    { paid: true },
    { paise: 0.5 },
    { project: "unknown" },
  ])
    assert.equal(
      (await call("payments", { ...payment, ...extra })).status,
      400,
    );
  const res = await call("payments", payment);
  assert.equal(res.status, 202);
  assert.equal((await res.json()).state, "awaiting_confirmation");
  assert.deepEqual(await (await call("payments")).json(), { items: [] });
  assert.equal(
    db.prepare("SELECT count(*) n FROM payment_proposal").get()?.n,
    1,
  );
  assert.deepEqual(db.prepare("SELECT * FROM project_revenue").all(), []);
});
test("overnight sleep permits timezone offsets and rejects reversed time", async () => {
  const { call } = setup("sleep:write", "sleep:read");
  const start = "2026-01-01T23:00:00+05:30",
    end = "2026-01-02T07:00:00+05:30";
  assert.equal((await call("sleep", { start: end, end: start })).status, 400);
  assert.equal((await call("sleep", { start, end })).status, 201);
  const [s] = (await (await call("sleep")).json()).items;
  assert.equal(s.end_ms - s.start_ms, 8 * 3600000);
});
test("audit excludes note content, failed transactions roll back idempotency and writes", async () => {
  const { call, db } = setup("notes:write");
  const key = crypto.randomUUID();
  const note = { day: "2026-01-01", body: "private-fixture" };
  db.exec(
    "CREATE TRIGGER fail BEFORE INSERT ON changes BEGIN SELECT RAISE(ABORT,'test'); END",
  );
  assert.equal((await call("notes", note, key)).status, 503);
  assert.deepEqual(db.prepare("SELECT * FROM notes").all(), []);
  db.exec("DROP TRIGGER fail");
  assert.equal((await call("notes", note, key)).status, 201);
  const audit = db.prepare("SELECT * FROM muse_audit").all();
  assert.equal(audit.length, 1);
  assert.ok(!JSON.stringify(audit).includes(note.body));
});
test("30 operations per minute with recovery", async () => {
  const { call, advance } = setup("notes:read");
  for (let i = 0; i < 30; i++) assert.equal((await call("notes")).status, 200);
  assert.equal((await call("notes")).status, 429);
  advance();
  assert.equal((await call("notes")).status, 200);
});
test("same task revision shared with priorities, stale device cannot overwrite completion", async () => {
  const { db, call } = setup("tasks:write", "tasks:read");
  const { id } = await (
    await call("tasks", { title: "fixture", project: "korvio" })
  ).json();
  db.prepare("INSERT INTO priority VALUES('2026-01-01',1,?)").run(id);
  assert.equal(completeTask(db, { id, revision: 1, completed: true }), "saved");
  assert.equal(
    completeTask(db, { id, revision: 1, completed: false }),
    "conflict",
  );
  assert.equal((await (await call("tasks")).json()).items[0].completed, 1);
  assert.equal(
    db
      .prepare(
        "SELECT completed FROM priority JOIN tasks ON tasks.id=priority.task",
      )
      .get()?.completed,
    1,
  );
  assert.deepEqual(
    db
      .prepare(
        "SELECT revision FROM changes WHERE resource!='finance' ORDER BY seq",
      )
      .all()
      .map((r) => r.revision),
    [1, 2],
  );
});
