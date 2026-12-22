import { test } from "node:test";
import assert from "node:assert/strict";
import { Miniflare } from "miniflare";
import { serve, type Env } from "../src/hosted.ts";
import { readFileSync, readdirSync } from "node:fs";
test("default worker fails closed for static assets, API and spoofed email", async () => {
  for (const path of ["/", "/api/today", "/today.js"]) {
    const r = await serve(
      new Request("https://test.invalid" + path, {
        headers: { "CF-Access-Authenticated-User-Email": "owner@example.org" },
      }),
      {} as Env,
    );
    assert.equal(r.status, 401);
    assert.match(r.headers.get("cache-control")!, /no-store/);
  }
});
test("D1 owner sync, retry, stale revision, atomic priority assignment and tombstones", async () => {
  const mf = new Miniflare({
    modules: true,
    script: "export default {fetch(){return new Response(null)}}",
    host: "127.0.0.1",
    port: 0,
    d1Databases: ["DB"],
    d1Persist: false,
    compatibilityDate: "2026-01-01",
  });
  try {
    const db = await mf.getD1Database("DB");
    const dir = new URL("../migrations/", import.meta.url);
    for (const file of readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      const sql = readFileSync(new URL(file, dir), "utf8").replace(
        /^--.*$/gm,
        "",
      );
      await db.batch(
        sql
          .split(/;[ \t]*\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => db.prepare(s)),
      );
    }
    const origin = "https://test.invalid";
    const call = async (
      items?: unknown[],
      id: string = crypto.randomUUID(),
      after = 0,
      site = origin,
    ) => {
      const r = await serve(
        new Request(origin + "/api/today?after=" + after, {
          method: items ? "POST" : "GET",
          headers: { Origin: site, "Content-Type": "application/json" },
          body: items ? JSON.stringify({ id, items }) : undefined,
        }),
        { DB: db } as unknown as Env,
        async () => true,
      );
      const value = await r.json();
      if (value.items)
        value.items = value.items.filter(
          (x: { kind: string; id: string }) =>
            x.kind !== "activity" && !x.id.startsWith("finance-loan-"),
        );
      return { status: r.status, ...value };
    };
    const day = "2026-01-01";
    const base = { created: 1000, day, revision: 1 };
    const task = {
      ...base,
      id: crypto.randomUUID(),
      kind: "task",
      title: "fixture",
      project: "Zipora",
      urgent: false,
      completed: false,
    };
    const list = {
      ...base,
      id: "priorities-" + day,
      kind: "priorities",
      slots: [null, task.id, null],
    };
    const id = crypto.randomUUID();
    assert.deepEqual((await call()).items, []);
    assert.equal(
      (await call([task], id, 0, "https://example.org")).status,
      403,
    );
    assert.equal((await call([{ ...task, admin: true }])).status, 400);
    assert.equal((await call([task, list], id)).status, 201);
    assert.equal((await call([task, list], id)).status, 200);
    assert.equal((await call([task], id)).status, 409);
    const first = await call();
    assert.deepEqual(first.items, [task, list]);
    const updated = { ...task, revision: 2, title: "new" };
    assert.equal((await call([updated, list])).status, 409);
    assert.deepEqual((await call()).items, [task, list]);
    assert.equal((await call([updated])).status, 201);
    assert.deepEqual((await call([updated])).current, [updated]);
    assert.deepEqual((await call(undefined, undefined, first.cursor)).items, [
      updated,
    ]);
    const water = { ...base, id: crypto.randomUUID(), kind: "water", ml: 250 };
    const note = {
      ...base,
      id: crypto.randomUUID(),
      kind: "note",
      body: "test",
      type: "Thoughts & ideas",
      project: "",
    };
    const block = {
      ...base,
      id: crypto.randomUUID(),
      kind: "block",
      name: "test",
      start: 560,
      finish: 570,
    };
    for (const item of [water, note, block])
      assert.equal((await call([item])).status, 201);
    assert.deepEqual((await call()).items, [list, updated, water, note, block]);
    assert.equal(
      (await call([{ ...water, deleted: true, revision: 2 }])).status,
      201,
    );
    assert.equal((await call()).items.at(-1).deleted, true);
    assert.equal(
      await db.prepare("SELECT COUNT(*) n FROM water").first("n"),
      0,
    );
    const dated = { ...updated, due: "2026-02-02", revision: 3 };
    assert.equal((await call([{ ...dated, due: "2026-02-31" }])).status, 400);
    assert.equal((await call([dated])).status, 201);
    assert.deepEqual((await call()).items.at(-1), dated);
    const moved = { ...block, day: "2026-02-02", revision: 2 };
    assert.equal((await call([moved])).status, 201);
    assert.deepEqual((await call()).items.at(-1), moved);
    const timer = {
      ...base,
      id: "focus-1",
      task: task.id,
      kind: "focus",
      end: 100000,
      remaining: 0,
      duration: 10,
      phase: "running",
    };
    const token = crypto.randomUUID();
    assert.equal((await call([{ ...timer, revision: 2 }])).status, 409);
    assert.equal((await call([timer], token)).status, 201);
    assert.equal((await call([timer], token)).status, 200);
    const pause = {
      ...timer,
      end: 0,
      remaining: 3000,
      phase: "paused",
      revision: 2,
    };
    assert.equal((await call([pause])).status, 201);
    assert.deepEqual((await call([timer])).current, [pause]);
    assert.deepEqual(
      (await call()).items.filter((x: { kind: string }) => x.kind === "focus"),
      [pause],
    );
    const health = (entry: object, id: string = crypto.randomUUID()) => ({
      ...base,
      kind: "health",
      id,
      entry,
    });
    const steps = health({ type: "steps", total: 0 }, "steps-" + day);
    const sid = crypto.randomUUID();
    assert.equal((await call([steps], sid)).status, 201);
    assert.equal((await call([steps], sid)).status, 200);
    assert.deepEqual((await call()).items.at(-1), steps);
    const corrected = {
      ...steps,
      revision: 2,
      entry: { type: "steps", total: 20 },
    };
    assert.equal((await call([corrected])).status, 201);
    assert.deepEqual((await call([steps])).current, [corrected]);
    assert.equal(
      await db
        .prepare("SELECT COUNT(*) AS n FROM steps WHERE source='manual'")
        .first("n"),
      1,
    );
    assert.equal(
      await db
        .prepare("SELECT COUNT(*) AS n FROM steps WHERE source='apple'")
        .first("n"),
      0,
    );
    const bed = Date.parse("2025-12-31T23:45:00+05:30"),
      wake = Date.parse("2026-01-01T08:02:00+05:30");
    const sleep = health({ type: "sleep", bed, wake });
    assert.equal((await call([sleep])).status, 201);
    assert.deepEqual((await call()).items.at(-1), sleep);
    const target = health({ type: "target", ml: 2700 }, "health-target");
    assert.equal((await call([target])).status, 201);
    assert.deepEqual((await call()).items.at(-1), target);
    for (const invalid of [
      health({ type: "sleep", bed: wake, wake: bed }),
      health({ type: "steps", total: 10, source: "apple" }, steps.id),
      health({ type: "body", Weight: -7 }, "body-" + day),
      health({ type: "meal", name: "x", cal: -1, protein: 5, notes: "" }),
      health({
        type: "workout",
        name: "x",
        group: 0,
        reps: 5,
        sets: 1,
        load: 5,
      }),
      health({ type: "hair", items: [2, 2] }, "hair-" + day),
    ])
      assert.equal((await call([invalid])).status, 400);
    const feature = {
      ...base,
      kind: "project",
      id: crypto.randomUUID(),
      project: "Zipora",
      entry: {
        type: "feature",
        name: "Feature fixture",
        stages: [0, 1, 2].map(() => ({
          reference: "Typed reference",
          check: null,
        })),
      },
    };
    const event = crypto.randomUUID();
    assert.equal((await call([feature], event)).status, 201);
    assert.equal((await call([feature], event)).status, 200);
    assert.deepEqual((await call()).items.at(-1), feature);
    const checked = {
      ...feature,
      revision: 2,
      entry: {
        ...feature.entry,
        stages: feature.entry.stages.map((stage, i) =>
          i === 1
            ? {
                ...stage,
                check: {
                  reference: stage.reference,
                  result: "Passed",
                  details: "Ran local tests",
                  when: Date.now(),
                },
              }
            : stage,
        ),
      },
    };
    assert.equal((await call([checked])).status, 201);
    assert.deepEqual((await call([feature])).current, [checked]);
    assert.equal(
      (
        await call([
          { ...feature, id: crypto.randomUUID(), project: "InkLayer" },
        ])
      ).status,
      400,
    );
    assert.equal(
      (
        await call([
          {
            ...feature,
            id: crypto.randomUUID(),
            entry: { ...feature.entry, verified: true },
          },
        ])
      ).status,
      400,
    );
    const task2 = { ...task, id: crypto.randomUUID() };
    const meta = {
      ...base,
      kind: "project",
      id: crypto.randomUUID(),
      project: "Zipora",
      entry: { type: "meta", task: task2.id, category: "Milestones" },
    };
    assert.equal((await call([task2, meta])).status, 201);
    assert.equal(
      (await call([{ ...task2, id: crypto.randomUUID() }, meta])).status,
      400,
    );
    assert.equal(
      await db
        .prepare("SELECT COUNT(*) AS n FROM project_activity WHERE record_id=?")
        .bind(feature.id)
        .first("n"),
      2,
    );
  } finally {
    await mf.dispose();
  }
});
test("trusted browser handler denies missing session regardless of spoofed identity", async () => {
  const { handle } = await import("../src/hosted.ts");
  for (const path of ["/api/today", "/today.js", "/sw.js", "/api/muse/tasks"]) {
    const result = await handle(
      new Request("https://test.invalid" + path, {
        headers: { "CF-Access-Authenticated-User-Email": "owner@example.org" },
      }),
      {} as Env,
      {} as Parameters<typeof handle>[2],
    );
    assert.equal(result.status, 401);
  }
});
