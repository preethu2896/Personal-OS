import { test } from "node:test";
import assert from "node:assert/strict";
import { Miniflare } from "miniflare";
import { readFileSync, readdirSync } from "node:fs";
import { serve, type Env } from "../src/hosted.ts";
import {
  nutritionRequest,
  readNutritionRows,
  type NutritionIdentity,
} from "../src/nutrition-service.ts";
import {
  planNutritionOperation,
  nutritionDay,
} from "../src/nutrition-domain.ts";
test("nutrition D1 atomic persistence, replay, stale edits, source authorization, owner confirmation and restricted API", async () => {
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
          .map((x) => db.prepare(x)),
      );
    await db
      .prepare(
        "INSERT INTO muse_client(id,enabled) VALUES('nutrition-fixture',1)",
      )
      .run();
    const origin = "https://test.invalid",
      env = { DB: db } as Env,
      owner = {
        actor: "owner",
        permissions: [
          "nutrition.read",
          "nutrition.write",
          "nutrition.targets.write",
        ],
      } as const;
    const post = (items: unknown[], id = crypto.randomUUID()) =>
      serve(
        new Request(origin + "/api/today", {
          method: "POST",
          headers: { Origin: origin, "Content-Type": "application/json" },
          body: JSON.stringify({ id, items }),
        }),
        env,
        async () => true,
      );
    const operation = {
      action: "meal.save",
      estimate: false,
      day: nutritionDay(),
      meal: {
        name: "Isolated fixture",
        cal: 400,
        protein: null,
        carbs: 0,
        fat: null,
        notes: "",
      },
    };
    const items = planNutritionOperation([], operation, owner).map((r) => ({
        ...r,
        revision: r.revision + 1,
      })),
      key = crypto.randomUUID();
    assert.equal((await post(items, key)).status, 201);
    assert.equal((await post(items, key)).status, 200);
    assert.equal((await readNutritionRows(db)).length, 1);
    const edits = planNutritionOperation(
      await readNutritionRows(db),
      {
        ...operation,
        id: items[0]!.id,
        meal: { ...operation.meal, protein: 20 },
      },
      owner,
    ).map((r) => ({ ...r, revision: r.revision + 1 }));
    assert.equal((await post(edits)).status, 201);
    assert.equal((await post(edits)).status, 409);
    const denied = await serve(
      new Request(origin + "/api/today"),
      env,
      async () => false,
    );
    assert.equal(denied.status, 401);
    const api = async (
      op: any,
      who: Partial<NutritionIdentity> = {},
      id = crypto.randomUUID(),
    ) =>
      nutritionRequest(
        new Request(origin + "/api/muse/nutrition", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": id,
          },
          body: JSON.stringify(op),
        }),
        db,
        async () => ({
          client: "nutrition-fixture",
          actor: "muse",
          permissions: [
            "nutrition.read",
            "nutrition.write",
            "nutrition.targets.write",
          ],
          ...who,
        }),
      );
    assert.equal(
      (await nutritionRequest(new Request(origin + "/api/muse/nutrition"), db))
        .status,
      401,
    );
    assert.equal((await api(operation, { permissions: [] })).status, 403);
    const requestId = crypto.randomUUID();
    const created = await api(operation, {}, requestId);
    assert.equal(created.status, 201, await created.clone().text());
    assert.equal((await api(operation, {}, requestId)).status, 200);
    assert.equal(
      (
        await api(
          { ...operation, meal: { ...operation.meal, name: "Changed" } },
          {},
          requestId,
        )
      ).status,
      409,
    );
    const target = {
      action: "targets.set",
      cal: 2200,
      protein: 140,
      carbs: null,
      fat: null,
      confirm: true,
    };
    assert.equal((await api(target)).status, 403);
    const approved = crypto.randomUUID();
    assert.equal(
      (
        await api(
          target,
          {
            ownerApprovedDigests: [
              approved +
                ":" +
                Buffer.from(
                  await crypto.subtle.digest(
                    "SHA-256",
                    new TextEncoder().encode(
                      "nutrition-v1:" + JSON.stringify(target),
                    ),
                  ),
                ).toString("hex"),
            ],
          },
          approved,
        )
      ).status,
      201,
    );
    assert.equal((await api({ ...operation, id: items[0]!.id })).status, 409);
    assert.equal(
      (await api({ ...operation, id: items[0]!.id, expectedRevision: 2 }))
        .status,
      201,
    );
    const imported = {
      action: "nutrition.ingest",
      record: {
        provider: "apple-health",
        connectionId: "primary",
        format: "daily-total",
        externalId: "daily:" + nutritionDay(),
        day: nutritionDay(),
        timeZone: "Asia/Kolkata",
        occurredAt: null,
        upstreamUpdatedAt: null,
        sourceBundleId: "fixture.app",
        name: null,
        category: "Uncategorised",
        nutrients: [{ nutrient: "cal", value: 418.4, unit: "kJ" }],
      },
    };
    assert.equal((await api(imported)).status, 403);
    const scope = {
      actor: "importer" as const,
      permissions: ["nutrition.import.write"],
      authorizedSources: ["apple-health:primary"],
    };
    const ingest = await api(imported, scope);
    assert.equal(ingest.status, 201, await ingest.clone().text());
    assert.equal((await api(imported, scope)).status, 200);
    const rows = await readNutritionRows(db),
      external = rows.find((r) => r.entry.type === "nutrition-total")!;
    assert.equal(external.entry.cal, 100);
    const historic = {
      ...imported,
      record: {
        ...imported.record,
        externalId: "prior-day",
        day: nutritionDay(Date.now() - 86400000),
        timeZone: "Pacific/Kiritimati",
      },
    };
    const recovered = await api(historic, scope);
    assert.equal(recovered.status, 201, await recovered.clone().text());
    const state = await readNutritionRows(db);
    assert.equal(
      state.find((r) => r.entry.type === "nutrition-sync")!.day,
      nutritionDay(),
    );

    assert.equal(rows.filter((r) => r.entry.type === "meal").length, 2);
    assert.equal(
      (
        await post([
          {
            ...external,
            revision: external.revision + 1,
            entry: {
              ...external.entry,
              source: {
                kind: "manual",
                quality: "recorded",
                connectionId: null,
                externalId: null,
                receivedAt: null,
                upstreamUpdatedAt: null,
                sourceBundleId: null,
              },
            },
          },
        ])
      ).status,
      400,
    );
    assert.equal(
      await db
        .prepare(
          "SELECT count(*) n FROM training_assistant_audit WHERE client=?",
        )
        .bind("nutrition-fixture")
        .first("n"),
      12,
    );
  } finally {
    await mf.dispose();
  }
});
