import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { serve, type Env } from "../src/hosted.ts";
import { museDigest } from "../src/muse-authorization.ts";
import { ownerRouteFixture } from "./owner-route-fixture.ts";
const origin = "https://fixture.invalid";
async function fixture() {
  const f = await ownerRouteFixture();
  const env = f.env;
  const owner = async (command?: any, headers: Record<string, string> = {}) => {
    const r = await worker.fetch(
      new Request(origin + "/api/muse/settings", {
        method: command ? "POST" : "GET",
        headers: {
          cookie: f.cookie,
          Origin: origin,
          "Content-Type": "application/json",
          ...headers,
        },
        ...(command ? { body: JSON.stringify(command) } : {}),
      }),
      env,
      {} as any,
    );
    return { status: r.status, body: (await r.json()) as any };
  };
  const key = () =>
    "los_muse_" +
    Buffer.from(crypto.getRandomValues(new Uint8Array(48))).toString(
      "base64url",
    );
  const change = async (operation: string, other: any = {}) => {
    const s = await owner();
    return owner({
      operation,
      requestId: crypto.randomUUID(),
      expectedRevision: s.body.revision,
      confirm: true,
      ...other,
    });
  };
  const enroll = async () => {
    const token = key();
    const r = await change("enroll", {
      credentialId: crypto.randomUUID(),
      verifier: await museDigest(token),
    });
    assert.equal(r.status, 200);
    return token;
  };
  const api = async (
    token: string | undefined,
    path = "/api/muse/v1/status",
    body?: any,
  ) => {
    const r = await worker.fetch(
      new Request(origin + path, {
        method: body ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
      env,
      {} as any,
    );
    return { status: r.status, body: (await r.json()) as any };
  };
  return { ...f, env, owner, key, change, enroll, api };
}
test("persistent Muse owner enrollment, no implicit grants, separated auth, rotation/revocation and truthful status", async () => {
  const f = await fixture();
  try {
    assert.equal((await f.owner()).body.status, "Disconnected");
    assert.equal((await f.api(undefined)).status, 401);
    assert.equal(
      (
        await worker.fetch(
          new Request(origin + "/api/muse/settings"),
          f.env,
          {} as any,
        )
      ).status,
      401,
    );
    const token = await f.enroll();
    assert.equal(
      (await f.owner()).body.status,
      "Configured · Awaiting verification",
    );
    assert.deepEqual((await f.owner()).body.grants, []);
    assert.equal((await f.api(token)).status, 200);
    assert.equal((await f.owner()).body.status, "Connected");
    for (const path of [
      "/api/today",
      "/api/muse/settings",
      "/auth/revoke",
      "/api/muse/training",
      "/api/muse/nutrition",
    ]) {
      const r = await worker.fetch(
        new Request(origin + path, {
          headers: { cookie: f.cookie, Authorization: "Bearer " + token },
        }),
        f.env,
        {} as any,
      );
      assert.equal(r.status, 403);
    }
    assert.equal(
      (
        await f.owner(
          {
            operation: "disable",
            requestId: crypto.randomUUID(),
            expectedRevision: 1,
            confirm: true,
          },
          { Origin: "https://evil.invalid" },
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await f.change("permissions", {
          grants: [{ resource: "payments", action: "write" }],
        })
      ).status,
      400,
    );
    assert.equal((await f.change("disable")).status, 200);
    assert.equal((await f.api(token)).status, 401);
    assert.equal((await f.change("enable")).status, 200);
    assert.equal((await f.api(token)).status, 200);
    const next = f.key();
    assert.equal(
      (
        await f.change("rotate", {
          credentialId: crypto.randomUUID(),
          verifier: await museDigest(next),
        })
      ).status,
      200,
    );
    assert.equal((await f.api(token)).status, 401);
    assert.equal((await f.owner()).body.lastSuccessfulConnection, null);
    assert.equal((await f.api(next)).status, 200);
    assert.equal((await f.change("revoke")).status, 200);
    assert.equal((await f.api(next)).status, 401);
    assert.equal((await f.owner()).body.hasCredential, false);
    assert.ok(!JSON.stringify((await f.owner()).body).includes(next));
    assert.ok(!JSON.stringify((await f.owner()).body).includes("token_hash"));
  } finally {
    await f.dispose();
  }
});
test("persistent Muse shared writes, replay, permissions, conflicts, sanitized audit and scoped reads use Today records", async () => {
  const f = await fixture();
  try {
    const token = await f.enroll(),
      day = "2026-12-28",
      water = {
        id: crypto.randomUUID(),
        kind: "water",
        created: 1,
        day,
        revision: 1,
        ml: 250,
      };
    const op = {
      requestId: crypto.randomUUID(),
      resource: "water",
      action: "write",
      record: water,
    };
    assert.equal(
      (await f.api(token, "/api/muse/v1/operations", op)).status,
      403,
    );
    await f.change("permissions", {
      grants: [
        { resource: "water", action: "write" },
        { resource: "water", action: "read" },
        { resource: "tasks", action: "write" },
        { resource: "notes", action: "write" },
      ],
    });
    const results = await Promise.all(
      Array.from({ length: 3 }, () =>
        f.api(token, "/api/muse/v1/operations", op),
      ),
    );
    assert.ok(results.every((r) => [200, 201].includes(r.status)));
    assert.equal(
      await f.db.prepare("SELECT count(*) n FROM water").first<number>("n"),
      1,
    );
    assert.equal(
      await f.db
        .prepare(
          "SELECT count(*) n FROM training_assistant_audit WHERE resource='water' AND status=201",
        )
        .first<number>("n"),
      1,
    );
    assert.equal(
      (
        await f.api(token, "/api/muse/v1/operations", {
          ...op,
          record: { ...water, ml: 500 },
        })
      ).status,
      409,
    );
    const read = await f.api(token, "/api/muse/v1/operations", {
      requestId: crypto.randomUUID(),
      resource: "water",
      action: "read",
      day,
    });
    assert.equal(read.status, 200);
    assert.equal(read.body.items[0].id, water.id);
    const shared = await serve(
      new Request(origin + "/api/today"),
      f.env,
      async () => true,
    );
    assert.ok(
      ((await shared.json()) as any).items.some((x: any) => x.id === water.id),
    );
    assert.equal(
      (
        await f.api(token, "/api/muse/v1/operations", {
          ...op,
          requestId: crypto.randomUUID(),
          record: { ...water, revision: 3, ml: 500 },
        })
      ).status,
      409,
    );
    assert.equal(
      (
        await f.api(token, "/api/muse/v1/operations", {
          ...op,
          requestId: crypto.randomUUID(),
          record: { ...water, revision: 2, deleted: true },
        })
      ).body.error,
      "owner_confirmation_required",
    );
    for (const [resource, record] of [
      [
        "tasks",
        {
          id: crypto.randomUUID(),
          kind: "task",
          created: 2,
          day,
          revision: 1,
          title: "isolated task",
          urgent: false,
          completed: false,
          project: "",
        },
      ],
      [
        "notes",
        {
          id: crypto.randomUUID(),
          kind: "note",
          created: 3,
          day,
          revision: 1,
          type: "Thoughts & ideas",
          body: "isolated note",
          project: "",
        },
      ],
    ] as const) {
      assert.equal(
        (
          await f.api(token, "/api/muse/v1/operations", {
            requestId: crypto.randomUUID(),
            resource,
            action: "write",
            record,
          })
        ).status,
        201,
      );
    }
    const ownerTask = {
      id: crypto.randomUUID(),
      kind: "task",
      created: 4,
      day,
      revision: 1,
      title: "private owner-only task fixture",
      urgent: false,
      completed: false,
      project: "",
    };
    const ownerSave = await serve(
      new Request(origin + "/api/today", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ id: crypto.randomUUID(), items: [ownerTask] }),
      }),
      f.env,
      async () => true,
    );
    assert.equal(ownerSave.status, 201);
    const collision = await f.api(token, "/api/muse/v1/operations", {
      requestId: crypto.randomUUID(),
      resource: "water",
      action: "write",
      record: { ...water, id: ownerTask.id, created: 4, revision: 2 },
    });
    assert.equal(collision.status, 409);
    assert.ok(!JSON.stringify(collision.body).includes(ownerTask.title));
    assert.ok(!("current" in collision.body));
    await f.change("permissions", { grants: [] });
    assert.equal(
      (await f.api(token, "/api/muse/v1/operations", op)).status,
      403,
    );
    const audit = JSON.stringify(
      (
        await f.db
          .prepare(
            "SELECT resource,action,status,request_id FROM training_assistant_audit",
          )
          .all()
      ).results,
    );
    assert.ok(!audit.includes("isolated note") && !audit.includes(token));
  } finally {
    await f.dispose();
  }
});
test("persistent Muse owner changes have revision/idempotency safeguards and concurrent configuration changes cannot overwrite silently", async () => {
  const f = await fixture();
  try {
    await f.enroll();
    const s = (await f.owner()).body;
    const a = {
      requestId: crypto.randomUUID(),
      expectedRevision: s.revision,
      confirm: true,
      operation: "permissions",
      grants: [{ resource: "water", action: "read" }],
    };
    const b = {
      ...a,
      requestId: crypto.randomUUID(),
      grants: [{ resource: "notes", action: "read" }],
    };
    const r = await Promise.all([f.owner(a), f.owner(b)]);
    assert.deepEqual(r.map((x) => x.status).sort(), [200, 409]);
    const winner = r[0]!.status === 200 ? a : b;
    assert.equal((await f.owner(winner)).status, 200);
    assert.equal(
      (await f.owner({ ...winner, operation: "disable", grants: undefined }))
        .status,
      409,
    );
    assert.equal(
      await f.db
        .prepare("SELECT count(*) n FROM training_precondition")
        .first<number>("n"),
      0,
    );
  } finally {
    await f.dispose();
  }
});

test("persistent Muse rate guard is atomic and owner/settings rejects unknown fields and large payloads", async () => {
  const f = await fixture();
  try {
    const token = await f.enroll();
    await f.change("permissions", {
      grants: [{ resource: "water", action: "write" }],
    });
    await f.db
      .prepare(
        "INSERT INTO training_assistant_audit(client,resource,action,status,at_ms,request_id) SELECT 'muse-permanent','status','read',200,?,value FROM json_each(?)",
      )
      .bind(
        Date.now(),
        JSON.stringify(Array.from({ length: 59 }, () => crypto.randomUUID())),
      )
      .run();
    const make = () => ({
      requestId: crypto.randomUUID(),
      resource: "water",
      action: "write",
      record: {
        id: crypto.randomUUID(),
        kind: "water",
        created: 1,
        day: "2026-12-28",
        revision: 1,
        ml: 250,
      },
    });
    const result = await Promise.all([
      f.api(token, "/api/muse/v1/operations", make()),
      f.api(token, "/api/muse/v1/operations", make()),
    ]);
    assert.equal(result.filter((x) => x.status === 201).length, 1);
    assert.equal(
      await f.db.prepare("SELECT count(*) n FROM water").first<number>("n"),
      1,
    );
    assert.equal((await f.api(token)).status, 429);
    assert.equal(
      (
        await f.owner({
          operation: "revoke",
          requestId: crypto.randomUUID(),
          expectedRevision: 0,
          confirm: true,
          extra: true,
        })
      ).status,
      400,
    );
    const r = await worker.fetch(
      new Request(origin + "/api/muse/settings", {
        method: "POST",
        headers: {
          cookie: f.cookie,
          Origin: origin,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ data: "x".repeat(25000) }),
      }),
      f.env,
      {} as any,
    );
    assert.equal(r.status, 413);
  } finally {
    await f.dispose();
  }
});
test("Muse discovers only granted schemas and reads daily water independently of limit", async () => {
  const f = await fixture();
  try {
    const key = await f.enroll(),
      path = "/api/muse/v1/capabilities",
      ops = "/api/muse/v1/operations",
      day = "2026-12-28";
    assert.equal((await f.api(undefined, path)).status, 401);
    assert.deepEqual((await f.api(key, path)).body.operations.contracts, []);
    const grants = ["water", "tasks", "notes"].flatMap((resource) =>
      ["read", "write"].map((action) => ({ resource, action })),
    );
    await f.change("permissions", { grants });
    const c = (await f.api(key, path)).body.operations.contracts;
    assert.equal(c.length, 6);
    assert.equal(
      c[1].requestSchema.properties.record.properties.ml.maximum,
      5000,
    );
    assert.equal(
      c[1].requestSchema.properties.record.properties.deleted,
      undefined,
    );
    assert.equal((await f.owner()).body.activity[0].resource, "capabilities");
    const read = (resource: string) =>
      f.api(key, ops, {
        resource,
        requestId: crypto.randomUUID(),
        action: "read",
        day,
        limit: 1,
      });
    assert.equal((await read("water")).body.totalMl, null);
    for (const [resource, data] of [
      ["water", { kind: "water", ml: 250 }],
      ["water", { kind: "water", ml: 150 }],
      [
        "tasks",
        {
          kind: "task",
          project: "",
          urgent: false,
          completed: false,
          title: "Fixture",
        },
      ],
      [
        "notes",
        {
          kind: "note",
          project: "",
          body: "Fixture",
          type: "Daily reflection",
        },
      ],
    ] as const) {
      const record = {
        ...data,
        id: crypto.randomUUID(),
        created: 1,
        day,
        revision: 1,
      };
      const write = () =>
        f.api(key, ops, {
          resource,
          requestId: crypto.randomUUID(),
          action: "write",
          record,
        });
      assert.equal((await write()).status, 201);
      if (resource !== "water") {
        record.revision++;
        assert.equal((await write()).status, 201);
        assert.deepEqual((await read(resource)).body.items, [record]);
      }
    }
    const w = (await read("water")).body;
    assert.equal(w.totalMl, 400);
    assert.equal(w.targetMl, 2500);
    assert.equal(w.items.length, 1);
  } finally {
    await f.dispose();
  }
});
test("permanent Muse cannot import Apple steps through current grants", async () => {
  const f = await fixture();
  try {
    const key = await f.enroll();
    await f.change("permissions", {
      grants: [{ resource: "water", action: "write" }],
    });
    for (const resource of ["steps", "apple-health", "water"]) {
      assert.equal(
        (
          await f.api(key, "/api/muse/v1/operations", {
            requestId: crypto.randomUUID(),
            resource,
            action: "write",
            record: { kind: "health", entry: { type: "steps", total: 10 } },
          })
        ).status,
        400,
      );
    }
  } finally {
    await f.dispose();
  }
});
