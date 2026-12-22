// Node-only reference adapter. D1 will require atomic batches, not BEGIN.
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import type { Gateway, Operation, Result } from "../src/api.ts";
import type { Command, Resource } from "../src/contracts.ts";
export function fresh() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir)
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    db.exec(readFileSync(new URL(file, dir), "utf8"));
  }
  return db;
}
const queries = {
  water: "SELECT id,ml,at_ms FROM water ORDER BY at_ms DESC",
  sleep: "SELECT id,start_ms,end_ms FROM sleep ORDER BY end_ms DESC",
  tasks:
    "SELECT id,title,due,project,completed,revision FROM tasks ORDER BY rowid DESC",
  notes: "SELECT id,body,project,day FROM notes ORDER BY day DESC,rowid DESC",
  payments:
    "SELECT p.id,p.party,p.paise,p.direction,p.due,p.project,s.paid_ms FROM payments p LEFT JOIN settlement s ON s.payment=p.id ORDER BY p.rowid DESC",
};
function insert(db: DatabaseSync, id: string, cmd: Command) {
  switch (cmd.resource) {
    case "water":
      return db
        .prepare("INSERT INTO water VALUES(?,?,?)")
        .run(id, cmd.data.ml, Date.parse(cmd.data.at));
    case "sleep":
      return db
        .prepare("INSERT INTO sleep VALUES(?,?,?)")
        .run(id, Date.parse(cmd.data.start), Date.parse(cmd.data.end));
    case "notes":
      return db
        .prepare("INSERT INTO notes(id,body,project,day) VALUES(?,?,?,?)")
        .run(id, cmd.data.body, cmd.data.project ?? null, cmd.data.day);
    case "tasks":
      return db
        .prepare("INSERT INTO tasks(id,title,project,due) VALUES(?,?,?,?)")
        .run(
          id,
          cmd.data.title,
          cmd.data.project ?? null,
          cmd.data.due ?? null,
        );
    case "payments":
      return db
        .prepare(
          "INSERT INTO payment_proposal(id,party,paise,direction,due,project) VALUES(?,?,?,?,?,?)",
        )
        .run(
          id,
          cmd.data.party,
          cmd.data.paise,
          cmd.data.direction,
          cmd.data.due ?? null,
          cmd.data.project ?? null,
        );
  }
}
export function localStore(db: DatabaseSync, clock = Date.now): Gateway {
  return {
    run(client: string, resource: Resource, op: Operation): Result {
      const now = clock();
      db.exec("BEGIN IMMEDIATE");
      try {
        const finish = (
          status: Result["status"],
          body: unknown,
          id?: string,
        ) => {
          db.prepare(
            "INSERT INTO muse_audit(client,resource,action,status,at_ms,result_id) VALUES(?,?,?,?,?,?)",
          ).run(client, resource, op.action, status, now, id ?? null);
          db.exec("COMMIT");
          return { status, body };
        };
        if (
          db
            .prepare(
              "SELECT 1 FROM muse_audit WHERE client=? AND at_ms>? LIMIT 1 OFFSET 29",
            )
            .get(client, now - 60000)
        )
          return finish(429, { error: "rate_limited" });
        if (
          !db
            .prepare(
              "SELECT 1 FROM muse_client c JOIN muse_grant g ON c.id=g.client WHERE c.id=? AND c.enabled=1 AND c.revoked_ms IS NULL AND g.resource=? AND g.action=?",
            )
            .get(client, resource, op.action)
        )
          return finish(403, { error: "forbidden" });
        if (op.action === "read")
          return finish(200, {
            items: db.prepare(queries[resource] + " LIMIT ?").all(op.limit),
          });
        if (resource !== op.command.resource) throw Error("scope mismatch");
        const previous = db
          .prepare(
            "SELECT digest,result_id,state FROM muse_request WHERE client=? AND request_id=?",
          )
          .get(client, op.key);
        if (previous) {
          if (previous.digest !== op.digest)
            return finish(409, { error: "key_conflict" });
          return finish(
            200,
            { id: previous.result_id, state: previous.state },
            String(previous.result_id),
          );
        }
        const id = crypto.randomUUID();
        const pending = resource === "payments";
        const state = pending ? "awaiting_confirmation" : "recorded";
        db.prepare("INSERT INTO muse_request VALUES(?,?,?,?,?,?)").run(
          client,
          op.key,
          op.digest,
          id,
          state,
          now,
        );
        insert(db, id, op.command);
        db.prepare(
          "INSERT INTO changes(resource,record_id,revision) VALUES(?,?,1)",
        ).run(pending ? "payment_proposals" : resource, id);
        return finish(pending ? 202 : 201, { id, state }, id);
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}
