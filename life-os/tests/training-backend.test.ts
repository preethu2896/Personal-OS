import { test } from "node:test";
import assert from "node:assert/strict";
import { Miniflare } from "miniflare";
import { readFileSync, readdirSync } from "node:fs";
import { serve, type Env } from "../src/hosted.ts";
import { trainingAssistant, tokenHash } from "../src/training-assistant.ts";
import { trainingRows } from "../src/training-db.ts";
import {
  planTrainingOperation,
  sessionSets,
  trainingState,
  emptyPrescription,
} from "../src/training-domain.ts";
test("training D1 atomic sessions, receipts, stale edits, readback, Muse scopes, revocation and audit", async () => {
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
      .sort())
      await db.batch(
        readFileSync("migrations/" + f, "utf8")
          .replace(/^--.*$/gm, "")
          .split(/;[ \t]*\r?\n/)
          .map((x) => x.trim())
          .filter(Boolean)
          .map((s) => db.prepare(s)),
      );
    const origin = "https://test.invalid",
      env = { DB: db } as Env;
    async function post(items: unknown[], id: string = crypto.randomUUID()) {
      return serve(
        new Request(origin + "/api/today", {
          method: "POST",
          headers: { Origin: origin, "Content-Type": "application/json" },
          body: JSON.stringify({ id, items }),
        }),
        env,
        async () => true,
      );
    }
    async function apply(op: unknown) {
      const items = planTrainingOperation(await trainingRows(db), op).map(
        (r) => ({ ...r, revision: r.revision + 1 }),
      );
      const result = await post(items);
      assert.equal(
        result.status,
        201,
        JSON.stringify(await result.clone().json()),
      );
      return items;
    }
    await apply({ action: "control.set", paused: false, confirm: true });
    const routine = await apply({
      action: "routine.save",
      routine: {
        name: "Isolated 200-set stress fixture",
        split: "Custom",
        archived: false,
        notes: "",
        exercises: Array.from({ length: 10 }, () => ({
          exerciseId: "barbell-bench-press",
          restSeconds: 90,
          notes: "",
          sets: Array.from({ length: 20 }, () => ({
            ...emptyPrescription(),
            weight: 40,
            reps: 10,
          })),
        })),
      },
    });
    const pending = planTrainingOperation(await trainingRows(db), {
        action: "session.start",
        routineId: routine[0]!.id,
      }).map((r) => ({ ...r, revision: r.revision + 1 })),
      key = crypto.randomUUID();
    assert.equal(pending.length, 202);
    assert.equal((await post(pending, key)).status, 201);
    assert.equal((await post(pending, key)).status, 200);
    assert.equal(
      await db
        .prepare('SELECT COUNT(*) n FROM training_record WHERE type="set"')
        .first<number>("n"),
      200,
    );
    const s = trainingState(await trainingRows(db)).active!,
      set = sessionSets(await trainingRows(db), s.id)[0]!;
    const edits = planTrainingOperation(await trainingRows(db), {
      action: "set.edit",
      id: s.id,
      setId: set.id,
      patch: { state: "complete" },
    }).map((r) => ({ ...r, revision: r.revision + 1 }));
    assert.equal((await post(edits)).status, 201);
    assert.equal((await post(edits)).status, 409);
    let after = 0,
      found = 0;
    for (let i = 0; i < 10; i++) {
      const res = await serve(
          new Request(origin + "/api/today?after=" + after),
          env,
          async () => true,
        ),
        data = await res.json();
      assert.equal(res.status, 200);
      found += data.items.filter((x: any) => x.kind === "training").length;
      after = data.cursor;
      if (!data.more) break;
    }
    assert.equal(found, 204);
    const retrospective = await apply({
      action: "workout.record",
      workout: {
        name: "Isolated past session",
        date: "2026-01-02",
        durationMinutes: null,
        notes: "",
        exercises: [
          {
            exerciseId: "barbell-bench-press",
            notes: "",
            sets: [
              {
                ...emptyPrescription(),
                weight: 25,
                reps: 8,
                state: "complete",
              },
            ],
          },
        ],
      },
    });
    const logged = (await trainingRows(db)).find(
      (r) => r.id === retrospective[0]!.id,
    )!;
    assert.equal(logged.entry.type, "session");
    assert.equal(logged.day, "2026-01-02");
    assert.equal(trainingState(await trainingRows(db)).active?.id, s.id);
    const token = "isolated-fixture-token-not-a-real-credential-123456";
    await db
      .prepare("INSERT INTO muse_client(id,enabled) VALUES('test',1)")
      .run();
    await db
      .prepare(
        "INSERT INTO training_api_key(id,client,token_hash,enabled) VALUES('key','test',?,1)",
      )
      .bind(await tokenHash(token))
      .run();
    const request = (
      body?: unknown,
      id = crypto.randomUUID(),
      resource = "analytics",
    ) =>
      new Request(origin + "/api/muse/training?resource=" + resource, {
        method: body ? "POST" : "GET",
        headers: {
          "x-api-key": token,
          "Content-Type": "application/json",
          "Idempotency-Key": id,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    assert.equal((await trainingAssistant(request(), db)).status, 403);
    await db
      .prepare("INSERT INTO training_grant VALUES('test','session','write')")
      .run();
    const reqId = crypto.randomUUID(),
      op = { action: "set.edit", id: s.id, setId: set.id, patch: { reps: 8 } };
    assert.equal((await trainingAssistant(request(op, reqId), db)).status, 201);
    assert.equal((await trainingAssistant(request(op, reqId), db)).status, 200);
    assert.equal(
      (
        await trainingAssistant(
          request({ ...op, patch: { reps: 9 } }, reqId),
          db,
        )
      ).status,
      409,
    );
    assert.equal(
      (
        await trainingAssistant(
          request({ action: "session.discard", id: s.id }),
          db,
        )
      ).status,
      400,
    );
    assert.equal(
      (await trainingAssistant(request({ action: "deploy" }), db)).status,
      400,
    );
    assert.equal(
      (await trainingAssistant(request(undefined, undefined, "session"), db))
        .status,
      403,
    );
    const recordId = crypto.randomUUID(),
      recordOp = {
        action: "workout.record",
        workout: {
          name: "Muse completed fixture",
          date: "2026-01-04",
          durationMinutes: null,
          notes: "Private fixture note",
          exercises: [
            {
              exerciseId: "barbell-bench-press",
              notes: "",
              sets: [
                {
                  ...emptyPrescription(),
                  weight: 35,
                  reps: 6,
                  state: "complete",
                },
              ],
            },
          ],
        },
      };
    const recorded = await trainingAssistant(request(recordOp, recordId), db);
    assert.equal(recorded.status, 201);
    assert.equal(
      (await trainingAssistant(request(recordOp, recordId), db)).status,
      200,
    );
    await db
      .prepare("INSERT INTO training_grant VALUES('test','exercise','read')")
      .run();
    await db
      .prepare("INSERT INTO training_grant VALUES('test','analytics','read')")
      .run();
    const instructions = await trainingAssistant(
      new Request(
        origin +
          "/api/muse/training?resource=exercise&exerciseId=barbell-bench-press",
        { headers: { "x-api-key": token } },
      ),
      db,
    );
    const instructionsBody = await instructions.json();
    assert.equal(instructionsBody.data.length, 1);
    assert.ok(instructionsBody.data[0].instructions);
    const analytics = await trainingAssistant(
      new Request(
        origin +
          "/api/muse/training?resource=analytics&exerciseId=barbell-bench-press",
        { headers: { "x-api-key": token } },
      ),
      db,
    );
    const analyticsBody = await analytics.json();
    assert.ok(analyticsBody.data.prs["barbell-bench-press"]);
    assert.ok(!JSON.stringify(analyticsBody).includes("Private fixture note"));
    assert.ok(analyticsBody.data.history.every((h: any) => !("record" in h)));
    const confirmId = crypto.randomUUID(),
      destructive = { action: "session.discard", id: s.id, confirm: true };
    const awaiting = await trainingAssistant(
      request(destructive, confirmId),
      db,
    );
    assert.equal(awaiting.status, 202);
    const pendingConfirmation = await awaiting.json();
    assert.equal(
      (await trainingAssistant(request(destructive, confirmId), db)).status,
      202,
    );
    assert.equal(trainingState(await trainingRows(db)).active?.id, s.id);
    const approve = await serve(
      new Request(origin + "/api/training/confirmations", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ id: pendingConfirmation.id, approve: true }),
      }),
      env,
      async () => true,
    );
    assert.equal(approve.status, 200);
    assert.equal(
      (await trainingAssistant(request(destructive, confirmId), db)).status,
      201,
    );
    assert.equal(trainingState(await trainingRows(db)).active, undefined);
    for (let i = 0; i < 65; i++) await trainingAssistant(request(), db);
    assert.equal((await trainingAssistant(request(), db)).status, 429);
    await db
      .prepare("UPDATE training_api_key SET revoked_ms=?")
      .bind(Date.now())
      .run();
    assert.equal((await trainingAssistant(request(op, reqId), db)).status, 401);
    assert.ok(
      (await db
        .prepare("SELECT COUNT(*) n FROM training_audit")
        .first<number>("n"))! >= 205,
    );
    assert.equal(
      await db
        .prepare("SELECT COUNT(*) n FROM training_assistant_receipt")
        .first<number>("n"),
      3,
    );
  } finally {
    await mf.dispose();
  }
});
