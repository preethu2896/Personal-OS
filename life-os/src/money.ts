import { z } from "zod";
import type { D1Database } from "@cloudflare/workers-types";
const name = z.string().trim().min(1).max(150),
  amount = z.int().positive().max(9999999999900),
  scope = z.enum(["Personal", "Business"]),
  project = z.enum([
    "",
    "Korvio",
    "Zipora",
    "SubmitFarm",
    "CareerRadar",
    "InkLayer",
    "Jobs",
  ]),
  flow = z.enum(["Incoming", "Outgoing"]);
const date = z.iso.date(),
  day = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const receipt = z.union([
  z.literal(""),
  z
    .url()
    .max(2000)
    .refine((s) => /^https?:\/\//i.test(s)),
]);
const common = {
  name,
  amount,
  scope,
  project,
  notes: z.string().max(2000),
  attachment: receipt,
};
export const finance = z
  .strictObject({
    kind: z.literal("finance"),
    id: z.string().max(100),
    day: date,
    created: z.int().nonnegative().max(8640000000000000),
    revision: z.int().positive(),
    confirmed: z.literal(true),
    entry: z.discriminatedUnion("type", [
      z
        .strictObject({
          ...common,
          type: z.literal("payment"),
          flow,
          due: date,
          remind: z.union([z.literal(""), date]),
        })
        .refine((e) => !e.remind || e.remind <= e.due),
      z.strictObject({
        ...common,
        type: z.literal("transaction"),
        flow,
        date: date.refine((d) => d <= day()),
        category: z.string().max(100),
        loan: z.enum(["canara", "second"]).nullable(),
      }),
      z.strictObject({
        type: z.literal("settlement"),
        payment: z.uuid(),
        transaction: z.uuid(),
      }),
      z
        .strictObject({
          ...common,
          type: z.literal("subscription"),
          cycle: z.enum(["Monthly", "Quarterly", "Yearly"]),
          due: z.union([z.literal(""), date]),
          active: z.enum(["Active", "Cancelled"]),
        })
        .refine((e) => e.active === "Cancelled" || !!e.due),
      z
        .strictObject({
          type: z.literal("loan"),
          scope: scope.optional(),
          project: project.optional(),
          loanId: z.enum(["canara", "second"]),
          name: z.string().max(150).nullable(),
          loanKind: z.string().max(150),
          amount: amount.or(z.literal(0)).nullable(),
          next: amount.nullable(),
          due: date.nullable(),
        })
        .refine((e) => !!e.name?.trim()),
    ]),
  })
  .refine((x) =>
    x.entry.type === "loan"
      ? x.id === "finance-loan-" + x.entry.loanId
      : x.entry.type === "settlement"
        ? x.id === "settlement-" + x.entry.payment && x.revision === 1
        : z.uuid().safeParse(x.id).success,
  );
type Finance = z.infer<typeof finance>;
export function financePair(a: unknown, b: unknown) {
  const x = finance.safeParse(a),
    y = finance.safeParse(b);
  if (!x.success || !y.success) return false;
  return (
    x.data.entry.type === "transaction" &&
    ((y.data.entry.type === "settlement" &&
      y.data.entry.transaction === x.data.id) ||
      (y.data.entry.type === "loan" &&
        x.data.entry.loan === y.data.entry.loanId))
  );
}
export function financeWrites(db: D1Database, x: Finance) {
  const { id, day, created, revision, entry: e } = x;
  const sql = (s: string, ...v: unknown[]) => db.prepare(s).bind(...v);
  const before = [];
  if (e.type === "settlement")
    before.push(
      sql(
        `INSERT INTO settlement(payment,transaction_id,paid_ms)
 SELECT p.id,t.id,CAST(strftime('%s',json_extract(t.payload,'$.date')||'T12:00:00+05:30') AS INTEGER)*1000
 FROM payments p JOIN finance_record pr ON pr.id=p.id JOIN finance_record t ON t.id=? AND t.type='transaction'
 WHERE p.id=? AND pr.type='payment' AND p.paise=json_extract(t.payload,'$.amount')
 AND p.direction=CASE json_extract(t.payload,'$.flow') WHEN 'Incoming' THEN 'in' ELSE 'out' END
 AND coalesce((SELECT name FROM project WHERE id=p.project),'')=json_extract(t.payload,'$.project')
 AND lower(trim(p.party))=lower(trim(json_extract(t.payload,'$.name')))
 AND json_extract(pr.payload,'$.scope')=json_extract(t.payload,'$.scope')
 AND json_extract(t.payload,'$.loan') IS NULL`,
        e.transaction,
        e.payment,
      ),
    );
  const payload =
    e.type === "payment"
      ? {
          type: e.type,
          scope: e.scope,
          notes: e.notes,
          attachment: e.attachment,
          remind: e.remind,
        }
      : e.type === "loan"
        ? {
            type: e.type,
            loanId: e.loanId,
            loanKind: e.loanKind,
            scope: e.scope ?? "Personal",
            project: e.project ?? "",
          }
        : e;
  const guard = e.type === "settlement" ? e.payment : null;
  const statements = [
    ...before,
    sql(
      `INSERT INTO finance_record VALUES(?,?,?,CASE WHEN (?=1 OR EXISTS(SELECT 1 FROM finance_record WHERE id=?)) AND (? IS NULL OR EXISTS(SELECT 1 FROM settlement WHERE payment=?)) THEN ? ELSE 0 END,?,?)
 ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,
 revision=CASE WHEN excluded.revision=finance_record.revision+1 AND excluded.type=finance_record.type AND excluded.created=finance_record.created THEN excluded.revision ELSE 0 END`,
      id,
      day,
      created,
      revision,
      id,
      guard,
      guard,
      revision,
      e.type,
      JSON.stringify(payload),
    ),
  ];
  if (e.type === "payment")
    statements.push(
      sql(
        `INSERT INTO payments VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET party=excluded.party,paise=excluded.paise,direction=excluded.direction,due=excluded.due,project=excluded.project`,
        id,
        e.name,
        e.amount,
        e.flow === "Incoming" ? "in" : "out",
        e.due,
        e.project.toLowerCase() || null,
      ),
    );
  if (e.type === "loan")
    statements.push(
      sql(
        "UPDATE loan SET name=?,outstanding_paise=?,next_paise=?,next_due=? WHERE id=?",
        e.name,
        e.amount,
        e.next,
        e.due,
        e.loanId,
      ),
    );
  statements.push(
    sql(
      "INSERT INTO changes(resource,record_id,revision,deleted) VALUES('finance',?,?,0)",
      id,
      revision,
    ),
  );
  return statements;
}
export const financeRead = `SELECT c.seq,f.id,'finance',f.day,f.created,f.revision,0,NULL,json_object('confirmed',json('true'),'entry',json(CASE f.type
 WHEN 'payment' THEN (SELECT json_patch(f.payload,json_object('name',party,'amount',paise,'flow',CASE direction WHEN 'in' THEN 'Incoming' ELSE 'Outgoing' END,'due',due,'project',coalesce((SELECT name FROM project WHERE id=p.project),''))) FROM payments p WHERE p.id=f.id)
 WHEN 'loan' THEN (SELECT json_patch(f.payload,json_object('name',name,'amount',outstanding_paise,'next',next_paise,'due',next_due)) FROM loan WHERE id=json_extract(f.payload,'$.loanId'))
 ELSE f.payload END)) FROM changes c JOIN finance_record f ON c.resource='finance' AND c.record_id=f.id AND c.revision=f.revision`;

// Read-only. Manual financial commands cannot create these records.
export const verifiedRevenueRead = `SELECT c.seq,c.record_id,'dodo',date(p.paid_ms/1000,'unixepoch','+330 minutes'),p.paid_ms,1,0,NULL,
 json_object('entry',json_object('type','dodo','name','Dodo payment','scope','Business','project',(SELECT name FROM project WHERE id=p.project),'amount',p.minor,'currency',p.currency,'flow','Incoming','date',date(p.paid_ms/1000,'unixepoch','+330 minutes'),'loan',NULL,'category','Verified Dodo payment','notes','','attachment',''))
 FROM changes c JOIN dodo_payment p ON c.resource='dodo' AND c.record_id='dodo-payment:'||json_array(p.business,p.payment) JOIN dodo_event e USING(mode,business,event) WHERE p.mode='live' AND e.verified_ms>0
 UNION ALL SELECT c.seq,c.record_id,'dodo',date(r.refunded_ms/1000,'unixepoch','+330 minutes'),r.refunded_ms,1,0,NULL,
 json_object('entry',json_object('type','dodo','name','Dodo refund','scope','Business','project',(SELECT name FROM project WHERE id=p.project),'amount',-r.minor,'currency',p.currency,'flow','Incoming','date',date(r.refunded_ms/1000,'unixepoch','+330 minutes'),'loan',NULL,'category','Verified Dodo refund','notes','','attachment',''))
 FROM changes c JOIN dodo_refund r ON c.resource='dodo' AND c.record_id='dodo-refund:'||json_array(r.business,r.refund) JOIN dodo_payment p USING(mode,business,payment) JOIN dodo_event e ON e.mode=r.mode AND e.business=r.business AND e.event=r.event WHERE r.mode='live' AND e.verified_ms>0`;
