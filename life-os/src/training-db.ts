import type {
  D1Database,
  D1PreparedStatement,
} from "@cloudflare/workers-types";
import {
  type TrainingRecord,
  validateTrainingBatch,
} from "./training-domain.ts";
export async function trainingRows(
  db: D1Database,
  focus?: { id: string; entry?: unknown }[],
) {
  type Row = {
    id: string;
    day: string;
    created: number;
    revision: number;
    payload: string;
  };
  const map = (results: Row[]) =>
    results.map(({ payload, ...r }) => ({
      kind: "training" as const,
      ...r,
      entry: JSON.parse(payload),
    })) as TrainingRecord[];
  if (!focus) {
    const { results } = await db
      .prepare(
        "SELECT id,day,created,revision,payload FROM training_record ORDER BY created,id",
      )
      .all<Row>();
    return map(results);
  }
  const ids = [
    ...new Set(
      focus.flatMap((r) => [
        r.id,
        ...(r.entry &&
        typeof r.entry === "object" &&
        "sessionId" in r.entry &&
        typeof r.entry.sessionId === "string"
          ? [r.entry.sessionId]
          : []),
      ]),
    ),
  ];
  const [meta, sessions] = await db.batch<Row>([
    db.prepare(
      "SELECT id,day,created,revision,payload FROM training_record WHERE type IN('control','exercise','routine','schedule','plan')",
    ),
    db
      .prepare(
        "SELECT id,day,created,revision,payload FROM training_record WHERE type='session' AND (status IN('active','paused') OR id IN(SELECT value FROM json_each(?)))",
      )
      .bind(JSON.stringify(ids)),
  ]);
  const parents = sessions!.results.map((r) => r.id);
  const children = parents.length
    ? await db
        .prepare(
          "SELECT id,day,created,revision,payload FROM training_record WHERE session_id IN(SELECT value FROM json_each(?))",
        )
        .bind(JSON.stringify(parents))
        .all<Row>()
    : { results: [] };
  return map([...meta!.results, ...sessions!.results, ...children.results]);
}
export const trainingRead = `SELECT c.seq,t.id,'training',t.day,t.created,t.revision,0,NULL,json_object('entry',json(t.payload)) FROM changes c JOIN training_record t ON c.resource='training' AND c.record_id=t.id AND c.revision=t.revision`;
export function trainingWrites(
  db: D1Database,
  items: TrainingRecord[],
  request: string,
  actor = "owner",
): D1PreparedStatement[] {
  const data = JSON.stringify(items);
  return [
    db
      .prepare(
        `INSERT INTO training_record(id,day,created,revision,type,payload)
 SELECT json_extract(value,'$.id'),json_extract(value,'$.day'),json_extract(value,'$.created'),CASE WHEN json_extract(value,'$.revision')=1 OR EXISTS(SELECT 1 FROM training_record WHERE id=json_extract(value,'$.id')) THEN json_extract(value,'$.revision') ELSE 0 END,json_extract(value,'$.entry.type'),json_extract(value,'$.entry') FROM json_each(?) WHERE 1
 ON CONFLICT(id) DO UPDATE SET day=excluded.day,payload=excluded.payload,revision=CASE WHEN excluded.revision=training_record.revision+1 AND excluded.created=training_record.created AND excluded.type=training_record.type THEN excluded.revision ELSE 0 END`,
      )
      .bind(data),
    db
      .prepare(
        `INSERT INTO changes(resource,record_id,revision,deleted) SELECT 'training',json_extract(value,'$.id'),json_extract(value,'$.revision'),0 FROM json_each(?)`,
      )
      .bind(data),
    db
      .prepare(
        `INSERT INTO training_audit(request_id,record_id,revision,resource,actor,at_ms) SELECT ?,json_extract(value,'$.id'),json_extract(value,'$.revision'),json_extract(value,'$.entry.type'),?,? FROM json_each(?)`,
      )
      .bind(request, actor, Date.now(), data),
  ];
}
export { validateTrainingBatch };
