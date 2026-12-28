// Disposable local fixture only. Never imports operator config or accesses production.
import { Miniflare } from "miniflare";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import type { Env } from "../src/hosted.ts";
export async function ownerRouteFixture() {
  const mf = new Miniflare({
    modules: true,
    script: "export default {fetch(){return new Response(null)}}",
    host: "127.0.0.1",
    port: 0,
    d1Databases: ["DB"],
    d1Persist: false,
    compatibilityDate: "2026-01-01",
  });
  const db = await mf.getD1Database("DB");
  for (const file of readdirSync("migrations")
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    const statements = readFileSync("migrations/" + file, "utf8")
      .replace(/^--.*$/gm, "")
      .split(/;[ \t]*\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    await db.batch(statements.map((x) => db.prepare(x)));
  }
  const session = "disposable-generator-owner";
  await db
    .prepare(
      "INSERT INTO passkey VALUES('generator-owner','fixture',0,'owner',1,1,NULL)",
    )
    .run();
  await db
    .prepare("INSERT INTO session VALUES(?,1,'generator-owner',?,NULL)")
    .bind(
      createHash("sha256").update(session).digest("base64url"),
      Date.now() + 3600000,
    )
    .run();
  return {
    db,
    cookie: "__Host-life=" + session,
    env: {
      DB: db,
      ASSETS: { fetch: async () => new Response(null, { status: 404 }) },
    } as unknown as Env,
    dispose: () => mf.dispose(),
  };
}
