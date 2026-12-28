import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import worker, { type Env } from "../src/hosted.ts";
import {
  generatorPath,
  generatorResponse,
  generatorScript,
} from "../src/muse-generator.ts";
import {
  connectivityRequest,
  ConnectivityAttemptLimit,
} from "../src/muse-connectivity.ts";
import { generatorFixture } from "./muse-generator-fixture.ts";
function client(options: { failCopy?: boolean; deferDigest?: boolean } = {}) {
  const els = new Map<string, any>();
  for (const id of [
    "generate",
    "verifier",
    "credential",
    "ready",
    "status",
    "expiry",
    "clear",
  ])
    els.set(id, {
      disabled: ["verifier", "credential"].includes(id),
      checked: false,
      textContent: "",
      addEventListener(type: string, fn: any) {
        this[type] = fn;
      },
    });
  const win: any = {},
    doc: any = {
      visibilityState: "visible",
      getElementById: (id: string) => els.get(id),
      addEventListener: (key: string, fn: any) => {
        doc[key] = fn;
      },
    };
  let now = Date.now(),
    tick = 0,
    randomCalls = 0,
    interval: () => void = () => {},
    release: () => void = () => {};
  const clipboard: string[] = [];
  const wc = {
    getRandomValues: (b: Uint8Array) => {
      randomCalls++;
      return crypto.getRandomValues(b);
    },
    randomUUID: () => crypto.randomUUID(),
    subtle: {
      digest: async (...args: Parameters<SubtleCrypto["digest"]>) => {
        if (options.deferDigest)
          await new Promise<void>((resolve) => {
            release = resolve;
          });
        return crypto.subtle.digest(...args);
      },
    },
  };
  win.isSecureContext = true;
  win.addEventListener = (key: string, fn: any) => {
    win[key] = fn;
  };
  runInNewContext(generatorScript, {
    window: win,
    document: doc,
    crypto: wc,
    navigator: {
      clipboard: {
        writeText: (v: string) => {
          if (options.failCopy) return Promise.reject();
          clipboard.push(v);
          return Promise.resolve();
        },
      },
    },
    Date: class extends Date {
      static now() {
        return now;
      }
    },
    performance: { now: () => tick },
    TextEncoder,
    Uint8Array,
    btoa,
    setInterval: (fn: () => void) => {
      interval = fn;
    },
  });
  return {
    els,
    win,
    doc,
    clipboard,
    randomCalls: () => randomCalls,
    interval: () => interval(),
    release: () => release(),
    advance: (ms: number) => {
      now += ms;
      tick += ms;
    },
    clock: (ms: number) => {
      now += ms;
    },
    click: async (id: string) => {
      await els.get(id).click();
      await Promise.resolve();
    },
  };
}
test("mobile generator requires explicit readiness; CSPRNG and clipboard outputs exactly match production verifier", async () => {
  const c = client();
  assert.equal(c.randomCalls(), 0);
  await c.click("generate");
  assert.equal(c.randomCalls(), 0);
  c.els.get("ready").checked = true;
  await c.click("generate");
  assert.equal(c.randomCalls(), 1);
  assert.equal(c.clipboard.length, 0);
  await c.click("verifier");
  await c.click("credential");
  const descriptor = JSON.parse(c.clipboard[0]!),
    token = c.clipboard[1]!;
  assert.ok(/^los_probe_[A-Za-z0-9_-]{64}$/.test(token));
  assert.equal(descriptor.expiresAt - descriptor.issuedAt, 3600000);
  assert.equal(
    descriptor.tokenSha256,
    createHash("sha256").update(token).digest("hex"),
  );
  for (const el of c.els.values()) assert.ok(!el.textContent.includes(token));
  const fakeDB = {
    prepare: () => ({
      bind: () => ({ run: async () => ({ meta: { changes: 1 } }) }),
    }),
  } as any;
  const response = await connectivityRequest(
    new Request("https://test.invalid/api/muse/connectivity", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        operation: "connectivity.check",
        protocol: "life-os-connectivity/1",
        requestId: crypto.randomUUID(),
      }),
    }),
    fakeDB,
    JSON.stringify(descriptor),
    descriptor.issuedAt,
    new ConnectivityAttemptLimit(),
  );
  assert.equal(response.status, 200);
  await c.click("generate");
  assert.equal(c.randomCalls(), 1);
  await c.click("clear");
  assert.equal(c.clipboard.at(-1), "Life OS temporary clipboard cleared");
  assert.equal(c.els.get("credential").disabled, true);
});
test("switching tabs preserves handoff; expiry, clock reversal, navigation and bfcache discard memory", async () => {
  for (const mode of ["expiry", "monotonic", "clock", "pagehide", "bfcache"]) {
    const c = client();
    c.els.get("ready").checked = true;
    await c.click("generate");
    c.doc.visibilityState = "hidden";
    c.doc.visibilitychange();
    c.doc.visibilityState = "visible";
    c.doc.visibilitychange();
    assert.equal(c.els.get("credential").disabled, false);
    if (mode === "expiry") c.advance(3600000);
    if (mode === "monotonic") {
      c.advance(3600000);
      c.clock(-3600000);
    }
    if (mode === "clock") c.clock(-31000);
    if (mode === "pagehide") c.win.pagehide();
    if (mode === "bfcache") c.win.pageshow({ persisted: true });
    c.interval();
    await c.click("credential");
    assert.equal(c.clipboard.length, 0);
    assert.equal(c.els.get("credential").disabled, true);
  }
});
test("clipboard failure has no reveal fallback; cleanup cancels in-flight generation", async () => {
  const c = client({ failCopy: true });
  c.els.get("ready").checked = true;
  await c.click("generate");
  await c.click("credential");
  assert.match(c.els.get("status").textContent, /blocked/);
  assert.equal(c.clipboard.length, 0);
  await c.click("clear");
  assert.match(c.els.get("status").textContent, /blocked/);
  const deferred = client({ deferDigest: true });
  deferred.els.get("ready").checked = true;
  const work = deferred.click("generate");
  await deferred.click("clear");
  deferred.release();
  await work;
  assert.equal(deferred.els.get("credential").disabled, true);
  assert.equal(deferred.clipboard.length, 1);
});
test("owner-only HTTPS route has hash CSP and no-store; probe credentials never authorize the generator", async () => {
  const fixture = await generatorFixture();
  try {
    const call = (
      path = generatorPath,
      headers: HeadersInit = {},
      method = "GET",
      origin = "https://local.invalid",
    ) =>
      worker.fetch(
        new Request(origin + path, { headers, method }),
        fixture.env,
        {} as any,
      );
    assert.equal((await call()).status, 401);
    assert.equal(
      (await call(generatorPath, { cookie: "__Host-life=invalid" })).status,
      401,
    );
    assert.equal(
      (
        await call(generatorPath, {
          Authorization: "Bearer los_probe_" + "a".repeat(64),
          cookie: fixture.cookie,
        })
      ).status,
      403,
    );
    assert.equal(
      (await call(generatorPath, {}, "GET", "http://local.invalid")).status,
      426,
    );
    assert.equal(
      (await call(generatorPath + "?x=1", { cookie: fixture.cookie })).status,
      400,
    );
    assert.equal(
      (await call(generatorPath, { cookie: fixture.cookie }, "POST")).status,
      400,
    );
    const response = await call(generatorPath, { cookie: fixture.cookie });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("Cache-Control")!, /no-store/);
    assert.equal(response.headers.get("CDN-Cache-Control"), "no-store");
    const policy = response.headers.get("Content-Security-Policy")!;
    assert.ok(!policy.includes("unsafe-inline"));
    assert.match(policy, /connect-src 'none'/);
    assert.ok(
      policy.includes(
        "'sha256-" +
          createHash("sha256").update(generatorScript).digest("base64") +
          "'",
      ),
    );
    await fixture.db.prepare("UPDATE session SET revoked_ms=1").run();
    assert.equal(
      (await call(generatorPath, { cookie: fixture.cookie })).status,
      401,
    );
  } finally {
    await fixture.dispose();
  }
});
test("helper includes no persistence/network primitives and SW bypasses helper before cache handling", async () => {
  for (const banned of [
    /fetch\s*\(/,
    /XMLHttpRequest/,
    /sendBeacon/,
    /WebSocket/,
    /localStorage/,
    /sessionStorage/,
    /indexedDB/,
    /document\.cookie/,
    /console\./,
    /history\./,
    /caches\./,
    /clipboard\.read/,
  ])
    assert.ok(!banned.test(generatorScript));
  const response = await generatorResponse(),
    html = await response.text();
  assert.ok(!/<(?:script|link|img)[^>]+(?:src|href)=/.test(html));
  const sw = readFileSync("web/sw.js", "utf8");
  assert.ok(
    sw.indexOf("url.pathname === '/settings/muse-credential-generator'") <
      sw.indexOf("if (e.request.method"),
  );
  assert.ok(!sw.slice(0, sw.indexOf("self.oninstall")).includes(generatorPath));
});
