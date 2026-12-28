import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { runInNewContext } from "node:vm";
import worker from "../src/hosted.ts";
import { ownerRouteFixture } from "./owner-route-fixture.ts";
const path = "/settings/muse-credential-generator";
test("retired setup is owner-only HTTPS JSON 410, with no scripts, caching, redirects or new state", async () => {
  const f = await ownerRouteFixture();
  try {
    const call = (
      headers: HeadersInit = {},
      method = "GET",
      suffix = "",
      scheme = "https:",
    ) =>
      worker.fetch(
        new Request(scheme + "//local.invalid" + path + suffix, {
          headers,
          method,
        }),
        f.env,
        {} as any,
      );
    const count = async () =>
      JSON.stringify(
        (
          await f.db
            .prepare(
              "SELECT (SELECT count(*) FROM session) sessions,(SELECT count(*) FROM passkey) devices,(SELECT count(*) FROM training_assistant_audit) audit,(SELECT count(*) FROM changes) changes",
            )
            .all()
        ).results,
      );
    const before = await count();
    for (const headers of [{}, { cookie: "__Host-life=invalid" }] as HeadersInit[]) {
      const r = await call(headers);
      assert.equal(r.status, 401);
      assert.deepEqual(await r.json(), { error: "owner_required" });
      assert.match(r.headers.get("Cache-Control")!, /no-store/);
    }
    const r = await call({ cookie: f.cookie });
    assert.equal(r.status, 410);
    assert.deepEqual(await r.json(), { error: "setup_retired" });
    assert.match(r.headers.get("Content-Type")!, /application\/json/);
    assert.match(r.headers.get("Cache-Control")!, /private, no-store/);
    assert.equal(r.headers.get("CDN-Cache-Control"), "no-store");
    assert.equal(r.headers.get("Set-Cookie"), null);
    assert.equal(r.headers.get("Location"), null);
    assert.equal(
      r.headers.get("Content-Security-Policy"),
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'",
    );
    assert.equal(r.headers.get("X-Frame-Options"), "DENY");
    assert.equal(r.headers.get("Referrer-Policy"), "no-referrer");
    for (const method of ["POST", "PUT", "DELETE", "OPTIONS", "HEAD"]) {
      const r = await call({ cookie: f.cookie }, method);
      assert.equal(r.status, 405);
      assert.equal(r.headers.get("Allow"), "GET");
      assert.match(r.headers.get("Cache-Control")!, /no-store/);
      assert.equal((await call({}, method)).status, 401);
    }
    const q = await call({ cookie: f.cookie }, "GET", "?untrusted=do-not-echo");
    assert.equal(q.status, 400);
    assert.ok(!(await q.text()).includes("do-not-echo"));
    assert.equal((await call({}, "GET", "", "http:")).status, 426);
    for (const key of ["Authorization", "x-api-key"])
      assert.equal(
        (
          await call({
            cookie: f.cookie,
            [key]: "Bearer los_probe_" + "a".repeat(64),
          })
        ).status,
        403,
      );
    assert.equal(await count(), before);
    await f.db.prepare("UPDATE session SET expires_ms=0").run();
    assert.equal((await call({ cookie: f.cookie })).status, 401);
    await f.db
      .prepare("UPDATE session SET expires_ms=?")
      .bind(Date.now() + 60000)
      .run();
    await f.db.prepare("UPDATE passkey SET revoked_ms=1").run();
    assert.equal((await call({ cookie: f.cookie })).status, 401);
  } finally {
    await f.dispose();
  }
});
test("retired route never reaches shell/assets; preserved connectivity still fails closed", async () => {
  const f = await ownerRouteFixture();
  let assets = 0;
  f.env.ASSETS = {
    fetch: async () => {
      assets++;
      throw Error("No retired asset allowed");
    },
  };
  try {
    const r = await worker.fetch(
      new Request("https://local.invalid" + path, {
        headers: { cookie: f.cookie },
      }),
      f.env,
      {} as any,
    );
    assert.equal(r.status, 410);
    assert.equal(assets, 0);
    const probe = await worker.fetch(
      new Request("https://local.invalid/api/muse/connectivity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: "connectivity.check",
          protocol: "life-os-connectivity/1",
          requestId: crypto.randomUUID(),
        }),
      }),
      f.env,
      {} as any,
    );
    assert.equal(probe.status, 401);
    assert.deepEqual(await probe.json(), { error: "unauthorized" });
  } finally {
    await f.dispose();
  }
});
test("service worker bypasses retired setup even with queries, without shell/cache/network interception", () => {
  const self: any = {
    registration: { scope: "https://local.invalid/" },
    location: { origin: "https://local.invalid" },
  };
  runInNewContext(readFileSync("web/sw.js", "utf8"), { self, URL, Promise });
  for (const suffix of ["", "?anything=1"]) {
    let intercepted = false;
    self.onfetch({
      request: new Request("https://local.invalid" + path + suffix),
      respondWith() {
        intercepted = true;
        throw Error("Must remain network-only");
      },
    });
    assert.equal(intercepted, false);
  }
  assert.equal(existsSync("src/muse-generator.ts"), false);
  const src = readFileSync("src/hosted.ts", "utf8");
  assert.ok(!src.includes("generatorResponse"));
  assert.ok(!src.includes("generatorScript"));
});
