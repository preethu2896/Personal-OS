import { test } from "node:test";
import assert from "node:assert/strict";
import { Miniflare } from "miniflare";
import { readFileSync, readdirSync } from "node:fs";
import worker, { type Env } from "../src/hosted.ts";
import {
  connectivityRequest,
  ConnectivityAttemptLimit,
  connectivityPath,
  connectivityProtocol,
} from "../src/muse-connectivity.ts";
const origin = "https://test.invalid",
  now = Date.now();
async function fixture() {
  const token =
    "los_probe_" +
    Buffer.from(crypto.getRandomValues(new Uint8Array(48))).toString(
      "base64url",
    );
  const config = {
    version: 1,
    credentialId: crypto.randomUUID(),
    tokenSha256: Buffer.from(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
    ).toString("hex"),
    enabled: true,
    issuedAt: now - 1000,
    expiresAt: now + 3600000,
  };
  return { token, config };
}
function request(
  token?: string,
  body: unknown = {
    operation: "connectivity.check",
    protocol: connectivityProtocol,
    requestId: crypto.randomUUID(),
  },
  options: RequestInit = {},
) {
  return new Request(origin + connectivityPath, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      "CF-Connecting-IP": crypto.randomUUID(),
    },
    body: JSON.stringify(body),
    ...options,
  });
}
const poisonDB = {
  prepare() {
    throw Error("Unexpected database access");
  },
} as unknown as D1Database;
import type { D1Database } from "@cloudflare/workers-types";
test("connectivity rejects missing, invalid, expired, revoked, rotated or malformed verifier before database access", async () => {
  const { token, config } = await fixture();
  const call = (req: Request, c: unknown = config) =>
    connectivityRequest(
      req,
      poisonDB,
      JSON.stringify(c),
      now,
      new ConnectivityAttemptLimit(),
    );
  for (const req of [
    request(),
    request("incorrect"),
    request(token.replace(/.$/, "!")),
    request("los_probe_" + "b".repeat(64)),
  ])
    assert.equal((await call(req)).status, 401);
  for (const c of [
    null,
    { ...config, enabled: false },
    { ...config, expiresAt: now },
    { ...config, issuedAt: now + 60000 },
    { ...config, expiresAt: now + 86400001 },
    { ...config, scope: "admin" },
    { ...config, tokenSha256: "invalid" },
  ])
    assert.equal((await call(request(token), c)).status, 401);
  assert.equal(
    (
      await connectivityRequest(
        request(token),
        poisonDB,
        "malformed",
        now,
        new ConnectivityAttemptLimit(),
      )
    ).status,
    401,
  );
  const rotated = await fixture();
  assert.equal((await call(request(token), rotated.config)).status, 401);
});
test("probe credential never reaches personal authorization, even with owner cookies or x-api-key", async () => {
  const { token } = await fixture(),
    env = {
      DB: poisonDB,
      ASSETS: {
        fetch() {
          throw Error("Unexpected assets access");
        },
      },
    } as unknown as Env;
  for (const path of [
    "/api/today",
    "/api/muse/nutrition",
    "/api/muse/training",
    "/v1/muse/water",
    "/v1/muse/sleep",
    "/v1/muse/tasks",
    "/v1/muse/notes",
    "/v1/muse/payments",
    "/api/training/confirmations",
    "/api/training/usage",
    "/health",
    "/planner",
    "/projects",
    "/money",
    "/settings",
    "/auth/device",
    "/auth/prove",
    "/auth/revoke",
    "/today.js",
  ])
    for (const method of ["GET", "POST"])
      for (const header of ["Authorization", "x-api-key"]) {
        const r = await worker.fetch(
          new Request(origin + path, {
            method,
            headers: {
              [header]: header === "Authorization" ? "Bearer " + token : token,
              Cookie: "__Host-life=fixture-owner-session",
            },
          }),
          env,
          {} as ExecutionContext,
        );
        assert.equal(r.status, 403, path);
        assert.deepEqual(await r.json(), { error: "connectivity_scope_only" });
      }
});
import type { ExecutionContext } from "@cloudflare/workers-types";
test("strict payload, operation, content type, query and streaming byte limits; errors never echo input", async () => {
  const { token, config } = await fixture();
  const call = (req: Request) =>
    connectivityRequest(
      req,
      poisonDB,
      JSON.stringify(config),
      now,
      new ConnectivityAttemptLimit(),
    );
  assert.equal(
    (
      await call(
        new Request("http://test.invalid" + connectivityPath, {
          method: "POST",
          headers: { Authorization: "Bearer " + token },
        }),
      )
    ).status,
    426,
  );
  for (const body of [
    {
      operation: "tasks.read",
      protocol: connectivityProtocol,
      requestId: crypto.randomUUID(),
    },
    {
      operation: "connectivity.check",
      protocol: "wrong",
      requestId: crypto.randomUUID(),
    },
    {
      operation: "connectivity.check",
      protocol: connectivityProtocol,
      requestId: "invalid",
    },
    {
      operation: "connectivity.check",
      protocol: connectivityProtocol,
      requestId: crypto.randomUUID(),
      secret: "do-not-echo",
    },
    null,
    [],
  ]) {
    const r = await call(request(token, body));
    assert.equal(r.status, 400);
    assert.doesNotMatch(await r.text(), /do-not-echo|database|SQL|stack/);
  }
  assert.equal((await call(request(token, {}, { body: "{bad" }))).status, 400);
  assert.equal(
    (
      await call(
        new Request(origin + connectivityPath, {
          method: "GET",
          headers: { Authorization: "Bearer " + token },
        }),
      )
    ).status,
    405,
  );
  assert.equal(
    (
      await call(
        request(
          token,
          {},
          {
            headers: {
              Authorization: "Bearer " + token,
              "Content-Type": "text/plain",
            },
          },
        ),
      )
    ).status,
    415,
  );
  assert.equal(
    (
      await call(
        new Request(origin + connectivityPath + "?token=forbidden", {
          method: "POST",
          headers: { Authorization: "Bearer " + token },
        }),
      )
    ).status,
    400,
  );
  assert.equal(
    (await call(request(token, {}, { body: " ".repeat(513) }))).status,
    413,
  );
  assert.equal(
    (
      await call(
        request(
          token,
          {},
          {
            headers: {
              Authorization: "Bearer " + token,
              "Content-Type": "application/json",
              "Content-Length": "10000",
            },
          },
        ),
      )
    ).status,
    413,
  );
  assert.equal(
    (await call(request(token, {}, { body: new Uint8Array([255, 254]) })))
      .status,
    400,
  );
  let cancelled = false;
  const stream = new ReadableStream({
    start(c) {
      c.enqueue(new Uint8Array(300));
      c.enqueue(new Uint8Array(300));
    },
    cancel() {
      cancelled = true;
    },
  });
  const req = new Request(origin + connectivityPath, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: stream,
    duplex: "half",
  } as RequestInit);
  assert.equal((await call(req)).status, 413);
  assert.ok(cancelled);
});
test("memory pre-auth limiter is bounded and windowed; it does not claim distributed enforcement", () => {
  const limit = new ConnectivityAttemptLimit();
  for (let i = 0; i < 60; i++) assert.ok(limit.allow("one", now));
  assert.equal(limit.allow("one", now), false);
  assert.ok(limit.allow("one", now + 60000));
  const full = new ConnectivityAttemptLimit();
  for (let i = 0; i < 256; i++) assert.ok(full.allow("ip" + i, now));
  assert.equal(full.allow("extra", now), false);
  assert.ok(full.allow("extra", now + 60000));
});
test("ephemeral D1 only audit metadata, atomic rate cap, concurrent idempotent replay, redaction, expiry and failure closure", async () => {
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
      .filter((x) => x.endsWith(".sql"))
      .sort())
      await db.batch(
        readFileSync("migrations/" + f, "utf8")
          .replace(/^--.*$/gm, "")
          .split(/;[ \t]*\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => db.prepare(s)),
      );
    // Capture every non-SQLite table, including auth, finance, health and training: only the audit table may change.
    const tables = (
      await db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'",
        )
        .all<{ name: string }>()
    ).results.map((r) => r.name);
    const snapshot = async () =>
      Object.fromEntries(
        await Promise.all(
          tables
            .filter((t) => t !== "training_assistant_audit")
            .map(async (t) => [
              t,
              (await db.prepare('SELECT * FROM "' + t + '"').all()).results,
            ]),
        ),
      );
    const before = await snapshot();
    const queries: string[] = [];
    const audited = {
      prepare(sql: string) {
        queries.push(sql);
        assert.match(
          sql,
          /^(INSERT INTO training_assistant_audit|SELECT at_ms FROM training_assistant_audit)/,
        );
        return db.prepare(sql);
      },
    } as unknown as D1Database;
    const { token, config } = await fixture(),
      limit = new ConnectivityAttemptLimit();
    const call = (id = crypto.randomUUID(), time = now, c = config) =>
      connectivityRequest(
        request(token, {
          operation: "connectivity.check",
          protocol: connectivityProtocol,
          requestId: id,
        }),
        audited,
        JSON.stringify(c),
        time,
        limit,
      );
    const id = crypto.randomUUID();
    const same = await Promise.all(Array.from({ length: 8 }, () => call(id)));
    assert.ok(same.every((r) => r.status === 200));
    const replies = await Promise.all(same.map((r) => r.json()));
    assert.ok(
      replies.every((r) => JSON.stringify(r) === JSON.stringify(replies[0])),
    );
    const result = replies[0];
    assert.deepEqual(Object.keys(result).sort(), [
      "capabilities",
      "protocol",
      "requestId",
      "serverTime",
      "status",
    ]);
    assert.deepEqual(result, {
      status: "connected",
      protocol: connectivityProtocol,
      capabilities: ["connectivity.check"],
      requestId: id,
      serverTime: new Date(now).toISOString(),
    });
    const rest = await Promise.all(Array.from({ length: 18 }, () => call()));
    assert.equal(rest.filter((r) => r.status === 200).length, 9);
    assert.equal(rest.filter((r) => r.status === 429).length, 9);
    assert.equal((await call(id)).status, 200);
    assert.equal((await call(crypto.randomUUID(), now + 60001)).status, 200);
    const revoked = await call(id, now, { ...config, enabled: false });
    assert.equal(revoked.status, 401);
    const expired = await call(id, config.expiresAt);
    assert.equal(expired.status, 401);
    const audit = (
      await db.prepare("SELECT * FROM training_assistant_audit").all()
    ).results;
    assert.equal(audit.length, 11);
    assert.doesNotMatch(
      JSON.stringify(audit),
      new RegExp(token + "|" + config.tokenSha256),
    );
    assert.deepEqual(await snapshot(), before);
    assert.ok(queries.length > 0);
    const env = {
      DB: audited,
      MUSE_CONNECTIVITY_CONFIG: JSON.stringify(config),
    } as Env;
    const liveHandler = await worker.fetch(
      request(token, {
        operation: "connectivity.check",
        protocol: connectivityProtocol,
        requestId: id,
      }),
      env,
      {} as ExecutionContext,
    );
    assert.equal(liveHandler.status, 200);
    assert.equal(liveHandler.headers.get("set-cookie"), null);
    assert.match(liveHandler.headers.get("Cache-Control")!, /no-store/);
    assert.equal(
      (
        await connectivityRequest(
          request(token),
          poisonDB,
          JSON.stringify(config),
          now,
          new ConnectivityAttemptLimit(),
        )
      ).status,
      503,
    );
  } finally {
    await mf.dispose();
  }
});
