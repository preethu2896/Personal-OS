import { z } from "zod";
import type { D1Database } from "@cloudflare/workers-types";
const name = z.string().trim().min(1).max(150),
  text = z.string().max(4000);
export const projectName = z.enum([
  "Korvio",
  "Zipora",
  "SubmitFarm",
  "CareerRadar",
  "InkLayer",
  "Jobs",
]);
const check = z.strictObject({
  result: z.enum(["Passed", "Failed"]),
  details: z.string().trim().min(1).max(2000),
  reference: z.string().min(1).max(1000),
  when: z
    .int()
    .positive()
    .max(8640000000000000)
    .refine((n) => n <= Date.now() + 60000),
});
const proof = z
  .strictObject({ reference: z.string().max(1000), check: check.nullable() })
  .refine((x) => !x.check || x.reference === x.check.reference);
export const projectRecord = z
  .strictObject({
    kind: z.literal("project"),
    id: z.string().max(100),
    revision: z.int().positive(),
    created: z.int().nonnegative(),
    day: z.iso.date(),
    project: projectName,
    entry: z.discriminatedUnion("type", [
      z.strictObject({
        type: z.literal("profile"),
        status: z.enum([
          "Not set",
          "Planning",
          "Active",
          "Paused",
          "On hold",
          "Completed",
        ]),
        objective: z.string().max(500),
        next: z.string().max(500),
      }),
      z.strictObject({
        type: z.literal("feature"),
        name,
        stages: z.array(proof).length(3),
      }),
      z.strictObject({
        type: z.literal("meta"),
        task: z.uuid(),
        category: z.enum([
          "Milestones",
          "Approvals",
          "Creator replies",
          "Deliverables",
          "Interviews",
          "Preparation",
          "Follow-ups",
        ]),
      }),
      z.strictObject({
        type: z.enum([
          "Clients",
          "Creators",
          "Campaigns",
          "Applications",
          "Links",
        ]),
        name,
        body: text,
        state: z.string().max(100),
        due: z.union([z.iso.date(), z.literal("")]),
        url: z.union([
          z.url().refine((s) => /^https?:\/\//i.test(s)),
          z.literal(""),
        ]),
      }),
    ]),
  })
  .refine(
    (x) =>
      x.project !== "InkLayer" &&
      (x.entry.type !== "feature" ||
        ["Zipora", "SubmitFarm", "CareerRadar"].includes(x.project)) &&
      (!["Clients", "Creators", "Campaigns"].includes(x.entry.type) ||
        x.project === "Korvio") &&
      (x.entry.type !== "Applications" || x.project === "Jobs") &&
      (x.entry.type === "profile"
        ? x.id === "project-" + x.project.toLowerCase()
        : z.uuid().safeParse(x.id).success),
  );
export function projectWrites(
  db: D1Database,
  x: z.infer<typeof projectRecord>,
) {
  const { id, created, day, project, revision, entry } = x;
  const task = entry.type === "meta" ? entry.task : null;
  const statements = [
    db
      .prepare(
        `INSERT INTO project_entry VALUES(?,?,?,CASE WHEN (?=1 OR EXISTS(SELECT 1 FROM project_entry WHERE id=?)) AND (? IS NULL OR EXISTS(SELECT 1 FROM tasks WHERE id=? AND project=?)) THEN ? ELSE 0 END,?,?,?)
 ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,revision=CASE WHEN excluded.revision=project_entry.revision+1 AND excluded.project=project_entry.project AND excluded.type=project_entry.type AND excluded.created=project_entry.created THEN excluded.revision ELSE 0 END`,
      )
      .bind(
        id,
        day,
        created,
        revision,
        id,
        task,
        task,
        project.toLowerCase(),
        revision,
        project.toLowerCase(),
        entry.type,
        JSON.stringify(entry),
      ),
    db
      .prepare(
        "INSERT INTO changes(resource,record_id,revision,deleted) VALUES('project',?,?,0)",
      )
      .bind(id, revision),
    db
      .prepare("INSERT INTO project_activity VALUES(?,?,?,?,?)")
      .bind(
        id,
        revision,
        project.toLowerCase(),
        Date.now(),
        (revision === 1 ? "Added " : "Updated ") + entry.type,
      ),
    db
      .prepare(
        "INSERT INTO changes(resource,record_id,revision,deleted) VALUES('activity',?,1,0)",
      )
      .bind(id + ":" + revision),
  ];
  if (entry.type === "profile")
    statements.push(
      db
        .prepare(
          "UPDATE project SET status=?,objective=?,next_step=? WHERE id=?",
        )
        .bind(entry.status, entry.objective, entry.next, project.toLowerCase()),
    );
  return statements;
}
export const projectRead = `SELECT c.seq,p.id,'project',p.day,p.created,p.revision,0,NULL,json_object('project',(SELECT name FROM project WHERE id=p.project),'entry',json(p.payload)) FROM changes c JOIN project_entry p ON c.resource='project' AND c.record_id=p.id AND c.revision=p.revision`;

export const activityRead = `SELECT c.seq,c.record_id,'activity',date(a.at_ms/1000,'unixepoch','+330 minutes'),a.at_ms,1,0,NULL,json_object('project',(SELECT name FROM project WHERE id=a.project),'label',a.label,'at',a.at_ms) FROM changes c JOIN project_activity a ON c.resource='activity' AND c.record_id=a.record_id||':'||a.revision`;
