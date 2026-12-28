// Local-only browser harness; synthetic owner session, ephemeral D1, no operator config.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import worker from "../src/hosted.ts";
import { ownerRouteFixture } from "./owner-route-fixture.ts";
const fixture = await ownerRouteFixture();
fixture.env.ASSETS = {
  fetch: async (req: Request) => {
    const p = new URL(req.url).pathname;
    let data;
    try {
      data = readFileSync("web" + (p === "/" ? "/index.html" : p));
    } catch {
      return new Response(null, { status: 404 });
    }
    const type = p.endsWith(".js")
      ? "text/javascript"
      : p.endsWith(".css")
        ? "text/css"
        : p.endsWith(".svg")
          ? "image/svg+xml"
          : p.endsWith(".webmanifest")
            ? "application/manifest+json"
            : "text/html";
    return new Response(data, { headers: { "Content-Type": type } });
  },
};
const server = createServer(async (req, res) => {
  if (req.headers.host !== "localhost:4571") {
    res.writeHead(403);
    res.end();
    return;
  }
  if (req.url === "/landing") {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(
      '<title>Local test navigation</title><a href="/settings/muse-credential-generator">Generator</a>',
    );
    return;
  }
  const chunks: Buffer[] = [];
  for await (const data of req) chunks.push(data);
  const headers = { ...req.headers } as Record<string, string>;
  if (headers.origin === "http://localhost:4571")
    headers.origin = "https://localhost:4571";
  const r = new Request("https://localhost:4571" + req.url, {
    method: req.method,
    headers,
    ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
  });
  const out = await worker.fetch(r, fixture.env, {} as any);
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
});
server.listen(4571, "127.0.0.1", () => console.log("Ready"));
process.on("SIGTERM", async () => {
  server.close();
  await fixture.dispose();
  process.exit();
});
