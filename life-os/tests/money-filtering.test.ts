import { test } from "node:test";
import assert from "node:assert/strict";
import { Miniflare } from "miniflare";
import { readdirSync, readFileSync } from "node:fs";
import { seedFilters } from "./filter-fixtures.ts";
import { serve, type Env } from "../src/hosted.ts";
test("Financial classifications persist and only verified live Dodo payments/refunds enter INR revenue", async () => {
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
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => db.prepare(s)),
      );
    }
    await seedFilters(db);
    const r = await serve(
      new Request("https://fixture.test/api/today"),
      { DB: db } as Env,
      async () => true,
    );
    assert.equal(r.status, 200);
    const { items } = await r.json();
    const verified = items.filter((r: { kind: string }) => r.kind === "dodo");
    assert.equal(verified.length, 2);
    assert.equal(
      verified.reduce(
        (s: number, r: { entry: { amount: number } }) => s + r.entry.amount,
        0,
      ),
      90000,
    );
    for (const row of verified) assert.equal(row.entry.scope, "Business");
    assert.equal(
      items.find((r: { id: string }) => r.id === "finance-loan-second").entry
        .scope,
      "Business",
    );
    assert.equal(
      items.find((r: { id: string }) => r.id === "finance-loan-canara").entry
        .amount,
      10000000,
    );
    const v = await db
      .prepare(
        "SELECT json_extract(payload,'$.scope') AS scope FROM finance_record WHERE id='finance-loan-second'",
      )
      .first("scope");
    assert.equal(v, "Business");
    const item = items.find((r: { kind: string }) => r.kind === "dodo");
    const write = await serve(
      new Request("https://fixture.test/api/today", {
        method: "POST",
        headers: {
          Origin: "https://fixture.test",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: crypto.randomUUID(),
          items: [{ ...item, revision: 2 }],
        }),
      }),
      { DB: db } as Env,
      async () => true,
    );
    assert.equal(write.status, 400);
  } finally {
    await mf.dispose();
  }
});
