// Disposable local D1 only. Imported exclusively by tests/browser-host.ts.
import type { D1Database } from "@cloudflare/workers-types";
import { serve, type Env } from "../src/hosted.ts";
export async function seedFilters(db: D1Database) {
  await db.prepare("UPDATE loan SET outstanding_paise=10000000,next_paise=250000,next_due='2030-01-15',source='fixture' WHERE id='canara'").run();
  const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10),
    previous = new Date(
      Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 2, 15),
    )
      .toISOString()
      .slice(0, 10);
  async function save(
    entry: unknown,
    id: string = crypto.randomUUID(),
    old?: Record<string, unknown>,
  ) {
    const item = {
      kind: "finance",
      id,
      day: today,
      created: Date.now(),
      revision: 0,
      ...old,
      confirmed: true,
      entry,
    };
    item.revision = Number(item.revision) + 1;
    const r = await serve(
      new Request("https://fixture.test/api/today", {
        method: "POST",
        headers: {
          Origin: "https://fixture.test",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: crypto.randomUUID(), items: [item] }),
      }),
      { DB: db } as Env,
      async () => true,
    );
    if (r.status !== 201) throw Error("fixture write failed " + r.status);
    return item;
  }
  const common = { notes: "", attachment: "", project: "Zipora" };
  const transaction = (
    name: string,
    scope: string,
    amount: number,
    flow: string,
    date = today,
    loan: string | null = null,
  ) =>
    save({
      ...common,
      type: "transaction",
      name,
      scope,
      amount,
      flow,
      date,
      loan,
      category: "Fixture",
    });
  const pi = await transaction(
    "Personal income fixture",
    "Personal",
    100000,
    "Incoming",
  );
  const bi = await transaction(
    "Business income fixture",
    "Business",
    300000,
    "Incoming",
  );
  await transaction("Personal expense fixture", "Personal", 10000, "Outgoing");
  await transaction("Business expense fixture", "Business", 30000, "Outgoing");
  await transaction(
    "Personal historic expense",
    "Personal",
    8000,
    "Outgoing",
    previous,
  );
  await transaction(
    "Business historic expense",
    "Business",
    9000,
    "Outgoing",
    previous,
  );
  await transaction(
    "Personal repayment fixture",
    "Personal",
    20000,
    "Outgoing",
    today,
    "canara",
  );
  const second = await db
    .prepare("SELECT id,day,created,revision FROM finance_record WHERE id='finance-loan-second'")
    .first<{ id: string; day: string; created: number; revision: number }>();
  await save(
    {
      type: "loan",
      loanId: "second",
      name: "Business lender fixture",
      loanKind: "Business loan",
      amount: 5000000,
      next: 50000,
      due: today,
      scope: "Business",
      project: "Zipora",
    },
    "finance-loan-second",
    second!,
  );
  await transaction(
    "Business repayment fixture",
    "Business",
    40000,
    "Outgoing",
    today,
    "second",
  );
  for (const scope of ["Personal", "Business"]) {
    await save({
      ...common,
      type: "payment",
      name: scope + " pending fixture",
      scope,
      amount: scope === "Personal" ? 5000 : 15000,
      flow: scope === "Personal" ? "Outgoing" : "Incoming",
      due: today,
      remind: "",
    });
    const income = scope === "Personal" ? pi : bi;
    const p = await save({
      ...common,
      type: "payment",
      name: scope + " income fixture",
      scope,
      amount: scope === "Personal" ? 100000 : 300000,
      flow: "Incoming",
      due: today,
      remind: "",
    });
    await save(
      { type: "settlement", payment: p.id, transaction: income.id },
      "settlement-" + p.id,
    );
    await save({
      ...common,
      type: "subscription",
      name: scope + " subscription fixture",
      scope,
      amount: scope === "Personal" ? 1000 : 24000,
      cycle: scope === "Personal" ? "Monthly" : "Yearly",
      due: today,
      active: "Active",
    });
  }
  await save({
    ...common,
    type: "subscription",
    name: "Personal cancelled fixture",
    scope: "Personal",
    amount: 9900,
    cycle: "Monthly",
    due: today,
    active: "Cancelled",
  });
  const now = Date.now();
  await db
    .prepare(
      "INSERT INTO dodo_product VALUES('live','fixture','fixture','zipora',1),('test','fixture','fixture','zipora',1)",
    )
    .run();
  for (const [mode, event, verified] of [
    ["live", "paid", now],
    ["live", "refund", now],
    ["live", "unverified", 0],
    ["test", "test-paid", now],
  ] as const)
    await db
      .prepare("INSERT INTO dodo_event VALUES(?,?,?,?)")
      .bind(mode, "fixture", event, verified)
      .run();
  await db
    .prepare(
      "INSERT INTO dodo_payment VALUES('live','fixture','paid','fixture','zipora','paid',100000,'INR',?)",
    )
    .bind(now)
    .run();
  await db
    .prepare(
      "INSERT INTO dodo_refund VALUES('live','fixture','refund','paid','refund',10000,?)",
    )
    .bind(now)
    .run();
  await db
    .prepare(
      "INSERT INTO dodo_payment VALUES('live','fixture','unverified','fixture','zipora','unverified',99999999,'INR',?)",
    )
    .bind(now)
    .run();
  await db
    .prepare(
      "INSERT INTO dodo_payment VALUES('test','fixture','test-paid','fixture','zipora','test-paid',99999999,'INR',?)",
    )
    .bind(now)
    .run();
}
