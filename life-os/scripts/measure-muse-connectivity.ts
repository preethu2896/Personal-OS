// Isolated local measurement. No account, actual secret, personal table or deployment.
import { Miniflare } from "miniflare";
import { performance } from "node:perf_hooks";
import {
  connectivityRequest,
  ConnectivityAttemptLimit,
  connectivityProtocol,
  connectivityPath,
  hasConnectivityCredential,
} from "../src/muse-connectivity.ts";
import type { D1Database } from "@cloudflare/workers-types";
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
  await db
    .prepare(
      "CREATE TABLE training_assistant_audit(seq INTEGER PRIMARY KEY,client TEXT NOT NULL,resource TEXT NOT NULL,action TEXT NOT NULL,status INTEGER NOT NULL,at_ms INTEGER NOT NULL,request_id TEXT) STRICT",
    )
    .run();
  await db
    .prepare(
      "CREATE INDEX training_assistant_rate ON training_assistant_audit(client,at_ms)",
    )
    .run();
  const now = Date.now(),
    token =
      "los_probe_" +
      Buffer.from(crypto.getRandomValues(new Uint8Array(48))).toString(
        "base64url",
      ),
    config = JSON.stringify({
      version: 1,
      credentialId: crypto.randomUUID(),
      tokenSha256: Buffer.from(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
      ).toString("hex"),
      enabled: true,
      issuedAt: now,
      expiresAt: now + 3600000,
    }),
    times: number[] = [],
    metadata: any[] = [],
    limit = new ConnectivityAttemptLimit();
  let statements = 0;
  const measured = {
    prepare(sql: string) {
      statements++;
      const statement = db.prepare(sql);
      return {
        bind(...args: any[]) {
          const bound = statement.bind(...args);
          return {
            async run() {
              const r = await bound.run();
              metadata.push(r.meta);
              return r;
            },
            first: bound.first.bind(bound),
          };
        },
      };
    },
  } as unknown as D1Database;
  let requestBytes = 0,
    responseBytes = 0,
    lastBody = "";
  for (let i = 0; i < 25; i++) {
    const body = JSON.stringify({
      operation: "connectivity.check",
      protocol: connectivityProtocol,
      requestId: crypto.randomUUID(),
    });
    lastBody = body;
    const req = new Request("https://local.invalid" + connectivityPath, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body,
    });
    const start = performance.now();
    const response = await connectivityRequest(
      req,
      measured,
      config,
      now + i * 60000,
      limit,
    );
    if (response.status !== 200) throw Error("Measurement failed");
    const text = await response.text();
    if (i >= 5) times.push(performance.now() - start);
    requestBytes = Buffer.byteLength(body);
    responseBytes = Buffer.byteLength(text);
  }
  const prior = statements;
  await connectivityRequest(
    new Request("https://local.invalid" + connectivityPath, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: lastBody,
    }),
    measured,
    config,
    now + 24 * 60000,
    limit,
  );
  const replayStatements = statements - prior;
  const ownerRequest = new Request("https://local.invalid/api/today");
  const start = performance.now();
  for (let i = 0; i < 50000; i++) hasConnectivityCredential(ownerRequest);
  const guardMeanMicroseconds = ((performance.now() - start) * 1000) / 50000;
  times.sort((a, b) => a - b);
  console.log(
    JSON.stringify(
      {
        method:
          "Node 24 + local Miniflare D1; 5 warmup/20 fresh samples; test clock advances; NOT Cloudflare CPU or Muse/physical network timing",
        sampleCount: times.length,
        wallMilliseconds: {
          p50: times[Math.floor(times.length * 0.5)],
          p95: times[
            Math.min(times.length - 1, Math.floor(times.length * 0.95))
          ],
        },
        requestBodyBytes: requestBytes,
        responseBodyBytes: responseBytes,
        newProbeStatements: 1,
        replayProbeStatements: replayStatements,
        newProbeD1Metadata: {
          rowsReadMax: Math.max(...metadata.map((m) => m.rows_read)),
          rowsWrittenMax: Math.max(...metadata.map((m) => m.rows_written)),
        },
        ordinaryRequestGuardMeanMicroseconds: guardMeanMicroseconds,
      },
      null,
      2,
    ),
  );
} finally {
  await mf.dispose();
}
