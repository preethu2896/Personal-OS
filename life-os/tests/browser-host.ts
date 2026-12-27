// Test only. No public listener or real bindings. Exercise the owner handler
// against an ephemeral D1 instance via isolated browser profiles.
import { createServer } from "node:http";
import { Miniflare } from "miniflare";
import { readFileSync, readdirSync } from "node:fs";
import worker, { type Env, serve } from "../src/hosted.ts";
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
  .filter((f) => f.endsWith(".sql"))
  .sort()) {
  const sql = readFileSync("migrations/" + file, "utf8").replace(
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
await db
  .prepare(
    "UPDATE loan SET outstanding_paise=10000000,next_paise=250000,next_due='2030-01-15',source='fixture' WHERE id='canara'",
  )
  .run();
const origin = process.argv.includes("--devices")
  ? "http://localhost:4567"
  : "http://127.0.0.1:4567";
if (process.argv.includes("--devices")) {
  const { createHash } = await import("node:crypto");
  for (const name of ["phone", "desktop"]) {
    await db
      .prepare("INSERT INTO passkey VALUES(?,?,0,?,1,1,NULL)")
      .bind(name, "fixture", name)
      .run();
    await db
      .prepare("INSERT INTO session VALUES(?,1,?,?,NULL)")
      .bind(
        createHash("sha256").update(name).digest("base64url"),
        name,
        Date.now() + 3600000,
      )
      .run();
  }
}
if (process.argv.includes("--filter-fixtures")) {
  const { seedFilters } = await import("./filter-fixtures.ts");
  await seedFilters(db);
}
let dropped = false;
const app = createServer(async (req, res) => {
  if (req.headers.host !== new URL(origin).host) {
    res.writeHead(403);
    res.end();
    return;
  }
  const chunks: Buffer[] = [];
  for await (const bytes of req) chunks.push(bytes);
  const request = new Request(origin + req.url, {
    method: req.method,
    body: chunks.length ? Buffer.concat(chunks) : undefined,
    headers: req.headers as Record<string, string>,
  });
  const email = "fixture@example.org";
  const env = {
    DB: db,
    OWNER_EMAIL: email,
    ASSETS: {
      fetch: async (r: Request) => {
        const name = new URL(r.url).pathname;
        const file = name === "/" ? "/index.html" : name;
        const type = file.endsWith(".js")
          ? "application/javascript"
          : file.endsWith(".html")
            ? "text/html"
            : file.endsWith(".svg")
              ? "image/svg+xml"
              : file.endsWith(".jpg")
                ? "image/jpeg"
                : file.endsWith(".webp")
                  ? "image/webp"
                  : file.endsWith(".bin")
                    ? "application/octet-stream"
                    : file.endsWith(".json")
                      ? "application/json"
                      : "text/css";
        return new Response(
          file.endsWith(".bin") ||
            file.endsWith(".webp") ||
            file.endsWith(".jpg")
            ? readFileSync("web" + file)
            : readFileSync("web" + file, "utf8")
                .replace('location.hostname==="life.test"', "true")
                .replace('location.hostname === "life.test"', "true"),
          { headers: { "Content-Type": type } },
        );
      },
    },
  } as unknown as Env;
  const output = process.argv.includes("--devices")
    ? await worker.fetch(request, env, {} as Parameters<typeof worker.fetch>[2])
    : await serve(request, env, async () => true);

  if (
    !dropped &&
    req.method === "POST" &&
    output.status === 201 &&
    Buffer.concat(chunks).toString().includes('"kind":"water"')
  ) {
    dropped = true;
    res.writeHead(503);
    res.end();
    return;
  }
  res.writeHead(output.status, Object.fromEntries(output.headers));
  res.end(Buffer.from(await output.arrayBuffer()));
});
app.listen(4567, "127.0.0.1", () => console.log("Ready"));
process.on("SIGTERM", async () => {
  app.close();
  await mf.dispose();
  process.exit();
});
