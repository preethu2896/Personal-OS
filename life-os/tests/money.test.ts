import { test } from "node:test";
import assert from "node:assert/strict";
import { Miniflare } from "miniflare";
import { readFileSync, readdirSync } from "node:fs";
import { serve, type Env } from "../src/hosted.ts";
test("Money confirmation, canonical loans, atomic settlements, retries, matching, privacy source and stale revisions", async () => {
  const mf = new Miniflare({
    modules: true,
    script: "export default {fetch(){return new Response(null)}}",
    host: "127.0.0.1",
    port: 0,
    d1Databases: ["DB"],
    d1Persist: false,
  });
  try {
    const db = await mf.getD1Database("DB");
    for (const f of readdirSync("migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      const sql = readFileSync("migrations/" + f, "utf8").replace(
        /^--.*$/gm,
        "",
      );
      await db.batch(
        sql
          .split(/;[ \t]*\r?\n/)
          .map((x) => x.trim())
          .filter(Boolean)
          .map((s) => db.prepare(s)),
      );
    }
    const origin = "https://test.invalid";
    async function call(items?: unknown[], id = crypto.randomUUID()) {
      const r = await serve(
        new Request(origin + "/api/today", {
          method: items ? "POST" : "GET",
          headers: { Origin: origin, "Content-Type": "application/json" },
          body: items ? JSON.stringify({ id, items }) : undefined,
        }),
        { DB: db } as Env,
        async () => true,
      );
      return { status: r.status, ...(await r.json()) };
    }
    const base = {
      kind: "finance",
      day: "2026-01-01",
      created: 1000,
      revision: 1,
      confirmed: true,
    };
    const common = {
      name: "Fixture company",
      amount: 100000,
      scope: "Business",
      project: "Zipora",
      notes: "",
      attachment: "",
    };
    const p = {
      ...base,
      id: crypto.randomUUID(),
      entry: {
        ...common,
        type: "payment",
        flow: "Incoming",
        due: "2026-01-01",
        remind: "",
      },
    };
    const t = {
      ...base,
      id: crypto.randomUUID(),
      entry: {
        ...common,
        type: "transaction",
        flow: "Incoming",
        date: "2026-01-01",
        category: "Revenue",
        loan: null,
      },
    };
    const link = {
      ...base,
      id: "settlement-" + p.id,
      entry: { type: "settlement", payment: p.id, transaction: t.id },
    };
    const initial = await call();
    assert.equal(initial.items.length, 2);
    assert.equal(
      initial.items.find((r: { id: string }) => r.id === "finance-loan-canara")
        .entry.amount??null,
      null,
    );
    assert.equal(
      initial.items.find((r: { id: string }) => r.id === "finance-loan-canara")
        .entry.next??null,
      null,
    );
    assert.equal(
      await db
        .prepare("SELECT next_due FROM loan WHERE id='canara'")
        .first("next_due"),
      null,
    );
    assert.equal(
      await db
        .prepare("SELECT outstanding_paise FROM loan WHERE id='second'")
        .first("outstanding_paise"),
      null,
    );
    assert.equal((await call([{ ...p, confirmed: undefined }])).status, 400);
    assert.equal(
      (
        await call([
          { ...t, entry: { ...t.entry, source: "dodo", verified: true } },
        ])
      ).status,
      400,
    );
    assert.equal((await call([p])).status, 201);
    assert.equal(
      await db
        .prepare(
          "SELECT COUNT(*) AS n FROM finance_record WHERE type='transaction'",
        )
        .first("n"),
      0,
    );
    const request = crypto.randomUUID();
    const results = await Promise.all([
      call([t, link], request),
      call([t, link], request),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 201]);
    assert.equal(
      await db.prepare("SELECT COUNT(*) AS n FROM settlement").first("n"),
      1,
    );
    assert.equal(
      await db
        .prepare(
          "SELECT COUNT(*) AS n FROM finance_record WHERE type='transaction'",
        )
        .first("n"),
      1,
    );
    const extra = { ...t, id: crypto.randomUUID() };
    assert.equal(
      (
        await call([
          extra,
          { ...link, entry: { ...link.entry, transaction: extra.id } },
        ])
      ).status,
      409,
    );
    assert.equal(
      await db
        .prepare(
          "SELECT COUNT(*) AS n FROM finance_record WHERE type='transaction'",
        )
        .first("n"),
      1,
    );
    assert.equal(
      (await call([{ ...p, revision: 2, entry: { ...p.entry, amount: 1 } }]))
        .status,
      409,
    );
    assert.equal(
      (await call([{ ...t, revision: 2, entry: { ...t.entry, amount: 1 } }]))
        .status,
      409,
    );
    const existing = { ...t, id: crypto.randomUUID() };
    assert.equal((await call([existing])).status, 201);
    const p2 = { ...p, id: crypto.randomUUID() };
    assert.equal((await call([p2])).status, 201);
    const l2 = {
      ...link,
      id: "settlement-" + p2.id,
      entry: { type: "settlement", payment: p2.id, transaction: existing.id },
    };
    assert.equal((await call([l2])).status, 201);
    assert.equal(
      await db
        .prepare(
          "SELECT COUNT(*) AS n FROM finance_record WHERE type='transaction'",
        )
        .first("n"),
      2,
    );
    const p3 = { ...p, id: crypto.randomUUID() };
    assert.equal((await call([p3])).status, 201);
    assert.equal(
      (
        await call([
          {
            ...l2,
            id: "settlement-" + p3.id,
            entry: { ...l2.entry, payment: p3.id },
          },
        ])
      ).status,
      409,
    );
    const editable = { ...p, id: crypto.randomUUID() };
    assert.equal((await call([editable])).status, 201);
    const update = {
      ...editable,
      revision: 2,
      entry: { ...editable.entry, amount: 900 },
    };
    assert.equal((await call([update])).status, 201);
    assert.deepEqual((await call([update])).current, [update]);
    const wrong = { ...t, id: crypto.randomUUID() };
    const wrongLink = {
      ...link,
      id: "settlement-" + editable.id,
      entry: {
        type: "settlement",
        payment: editable.id,
        transaction: wrong.id,
      },
    };
    const conflict = await call([wrong, wrongLink]);
    assert.equal(conflict.status, 409);
    assert.ok(
      conflict.current.some((r: { id: string }) => r.id === editable.id),
    );
    assert.equal(
      await db
        .prepare("SELECT COUNT(*) AS n FROM finance_record WHERE id=?")
        .bind(wrong.id)
        .first("n"),
      0,
    );
    assert.equal(
      await db.prepare("SELECT COUNT(*) AS n FROM dodo_event").first("n"),
      0,
    );
  } finally {
    await mf.dispose();
  }
});
