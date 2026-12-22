import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { Miniflare } from "miniflare";
import { Webhook } from "standardwebhooks";
import { verifyEvent } from "../src/dodo.ts";
test("Standard Webhooks accepts signed bytes only and rejects stale or unsupported events", () => {
  const fixture = Buffer.from("local-only-fixture").toString("base64");
  const signer = new Webhook(fixture);
  const id = "test-event";
  const payload = JSON.stringify({
    timestamp: new Date().toISOString(),
    type: "payment.succeeded",
    business_id: "test",
    data: {},
  });
  function sign(body: string, at = new Date()) {
    return new Headers({
      "webhook-id": id,
      "webhook-timestamp": String(Math.floor(+at / 1000)),
      "webhook-signature": signer.sign(id, at, body),
    });
  }
  const raw = new TextEncoder().encode(payload);
  const headers = sign(payload);
  assert.equal(verifyEvent(raw, headers, fixture).id, id);
  assert.throws(() =>
    verifyEvent(new TextEncoder().encode(payload + " "), headers, fixture),
  );
  assert.throws(() => verifyEvent(raw, sign(payload, new Date(0)), fixture));
  const other = payload.replace("succeeded", "failed");
  assert.throws(() =>
    verifyEvent(new TextEncoder().encode(other), sign(other), fixture),
  );
});
test(
  "ephemeral D1 applies ordered migrations and rolls back a conflicting batch",
  { timeout: 15000 },
  async () => {
    const mf = new Miniflare({
      modules: true,
      script:
        "export default {fetch(){return new Response(null,{status:404})}}",
      host: "127.0.0.1",
      port: 0,
      d1Databases: ["DB"],
      d1Persist: false,
      compatibilityDate: "2026-01-01",
    });
    try {
      const db = await mf.getD1Database("DB");
      const dir = new URL("../migrations/", import.meta.url);
      for (const f of readdirSync(dir)
        .filter((s) => s.endsWith(".sql"))
        .sort()) {
        // Each migration statement ends on its own line, including END of a trigger.
        const sql = readFileSync(new URL(f, dir), "utf8").replace(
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
      assert.equal(
        await db.prepare("SELECT COUNT(*) AS n FROM project").first("n"),
        6,
      );
      const insert = db.prepare(
        "INSERT INTO dodo_event VALUES('test','b','event',1)",
      );
      await assert.rejects(db.batch([insert, insert]), /UNIQUE/);
      assert.equal(
        await db.prepare("SELECT count(*) AS n FROM dodo_event").first("n"),
        0,
      );
      assert.equal(
        await db
          .prepare("SELECT COUNT(*) AS n FROM project_revenue")
          .first("n"),
        0,
      );
    } finally {
      await mf.dispose();
    }
  },
);
