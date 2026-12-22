import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import {
  inputs,
  parseCommand,
  page,
  type Resource,
  type Command,
} from "./contracts.ts";

export type Operation =
  | { action: "read"; limit: number }
  | { action: "write"; key: string; digest: string; command: Command };
export type Result = {
  status: 200 | 201 | 202 | 403 | 404 | 409 | 429;
  body: unknown;
};
export interface Gateway {
  run(
    client: string,
    resource: Resource,
    op: Operation,
  ): Result | Promise<Result>;
}
// No default credentials or identity headers. The live authenticator must verify
// a dedicated Muse credential and resolve its client ID server-side.
export function museApi(
  store: Gateway,
  authenticate: (req: Request) => Promise<string | null>,
) {
  const api = new Hono();
  api.use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });
  api.onError((err, c) =>
    err instanceof z.ZodError
      ? c.json({ error: "invalid_input" }, 400)
      : c.json({ error: "unavailable" }, 503),
  );
  api.use(
    "*",
    bodyLimit({
      maxSize: 24576,
      onError: (c) => c.json({ error: "body_too_large" }, 413),
    }),
  );
  api.on(["GET", "POST"], "/v1/muse/:resource", async (c) => {
    const client = await authenticate(c.req.raw);
    if (!client) return c.json({ error: "unauthorized" }, 401);
    const name = c.req.param("resource");
    if (!Object.hasOwn(inputs, name))
      return c.json({ error: "unknown_resource" }, 404);
    const resource = name as Resource;
    let op: Operation;
    if (c.req.method === "GET") {
      op = { action: "read", ...page.parse(c.req.query()) };
    } else {
      if (Object.keys(c.req.query()).length)
        return c.json({ error: "invalid_query" }, 400);
      if (
        c.req.header("content-type")?.split(";")[0]?.trim() !==
        "application/json"
      )
        return c.json({ error: "json_required" }, 415);
      const key = z.uuid().parse(c.req.header("Idempotency-Key"));
      const command = parseCommand(
        resource,
        await c.req.json().catch(() => null),
      );
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(JSON.stringify(command)),
      );
      const digest = Array.from(new Uint8Array(hash), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      op = { action: "write", key, digest, command };
    }
    const result = await store.run(client, resource, op);
    return c.json(result.body as object, result.status);
  });
  return api;
}
