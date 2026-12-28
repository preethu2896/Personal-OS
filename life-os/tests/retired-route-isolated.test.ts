// In-process HTTP boundaries: no sockets, production config or personal records.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker, { type Env } from "../src/hosted.ts";
const path = "/settings/muse-credential-generator";
test("in-process retired owner route checks real session lookup and fails closed without owner credentials", async () => {
  const key = "isolated-owner-session";
  let queries = 0,
    accepted = true;
  const env = {
    DB: {
      prepare(sql: string) {
        assert.match(sql, /SELECT s.device FROM session/);
        queries++;
        return {
          bind(digest: string, now: number) {
            assert.equal(
              digest,
              createHash("sha256").update(key).digest("base64url"),
            );
            assert.equal(typeof now, "number");
            return {
              first: async () =>
                accepted ? { device: "isolated-owner" } : null,
            };
          },
        };
      },
    },
    ASSETS: {
      fetch() {
        throw Error("Retired route must not serve any assets");
      },
    },
  } as unknown as Env;
  const call = (
    headers: HeadersInit = {},
    method = "GET",
    suffix = "",
    protocol = "https:",
  ) =>
    worker.fetch(
      new Request(protocol + "//fixture.invalid" + path + suffix, {
        headers,
        method,
      }),
      env,
      {} as any,
    );
  const anonymous = await call();
  assert.equal(anonymous.status, 401);
  assert.equal(queries, 0);
  const owner = { cookie: "__Host-life=" + key };
  const r = await call(owner);
  assert.equal(r.status, 410);
  assert.deepEqual(await r.json(), { error: "setup_retired" });
  assert.equal(queries, 1);
  assert.match(r.headers.get("cache-control")!, /no-store/);
  assert.equal(r.headers.get("cdn-cache-control"), "no-store");
  assert.match(r.headers.get("content-type")!, /application\/json/);
  assert.equal(r.headers.get("set-cookie"), null);
  assert.equal(r.headers.get("location"), null);
  assert.match(r.headers.get("content-security-policy")!, /default-src 'none'/);
  assert.equal((await call(owner, "POST")).status, 405);
  assert.equal((await call(owner, "GET", "?value=do-not-echo")).status, 400);
  assert.equal((await call({}, "GET", "", "http:")).status, 426);
  const before = queries;
  assert.equal(
    (
      await call({
        ...owner,
        Authorization: "Bearer los_probe_" + "a".repeat(64),
      })
    ).status,
    403,
  );
  assert.equal(queries, before);
  accepted = false;
  assert.equal((await call(owner)).status, 401);
});
