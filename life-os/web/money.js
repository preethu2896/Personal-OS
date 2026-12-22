const key = "life-os-money-hidden";
let memory = null;
export function concealed() {
  if (memory !== null) return memory;
  try {
    return localStorage.getItem(key) !== "0";
  } catch {
    return memory ?? true;
  }
}
export const inr = (n) =>
  n == null
    ? "—"
    : concealed()
      ? "••••"
      : (n < 0 ? "−" : "") +
        "₹" +
        (Math.abs(n) / 100).toLocaleString("en-IN", {
          minimumFractionDigits: n % 100 ? 2 : 0,
          maximumFractionDigits: 2,
        });
const escape = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function financeState(records) {
  const rows = records.filter((r) => r.kind === "finance"),
    byId = new Map(rows.map((r) => [r.id, r]));
  const settlements = rows.filter((r) => r.entry.type === "settlement");
  return {
    rows,
    byId,
    settlements,
    payments: rows.filter(
      (r) =>
        r.entry.type === "payment" &&
        !settlements.some((s) => s.entry.payment === r.id),
    ),
    verified: records.filter((r) => r.kind === "dodo"),
    transactions: [
      ...rows.filter((r) => r.entry.type === "transaction"),
      ...records.filter((r) => r.kind === "dodo" && r.entry.currency === "INR"),
    ],
    subscriptions: rows.filter((r) => r.entry.type === "subscription"),
    loans: rows.filter((r) => r.entry.type === "loan"),
  };
}
export function financialSummary(records, project) {
  const state = financeState(records),
    paid = state.transactions.filter(
      (r) => r.entry.project === project && r.entry.scope === "Business",
    ),
    pending = state.payments.filter(
      (r) => r.entry.project === project && r.entry.scope === "Business",
    );
  let html = "<p>Completed manual transactions · INR</p>";
  for (const flow of ["Incoming", "Outgoing"]) {
    const set = paid.filter((r) => r.entry.flow === flow && r.kind !== "dodo");
    html +=
      "<div class=stat><span>" +
      (flow === "Incoming" ? "Manual income" : "Expenses") +
      "</span><strong>" +
      inr(set.length ? set.reduce((a, r) => a + r.entry.amount, 0) : null) +
      "</strong></div>";
  }
  const verified = paid.filter((r) => r.kind === "dodo");
  if (verified.length)
    html +=
      "<div class=stat><span>Verified Dodo revenue, after refunds</span><strong>" +
      inr(verified.reduce((sum, r) => sum + r.entry.amount, 0)) +
      "</strong></div>";
  html += pending
    .map(
      (r) =>
        '<button class=slab onclick="moneyUI.openRecord(&quot;' +
        r.id +
        '&quot;)">' +
        escape(r.entry.name) +
        " · " +
        inr(r.entry.amount) +
        " · Due " +
        r.entry.due +
        "</button>",
    )
    .join("");
  html += paid
    .map(
      (r) =>
        '<button class=slab onclick="moneyUI.openRecord(&quot;' +
        r.id +
        '&quot;)">' +
        escape(r.entry.name) +
        " · " +
        inr(r.entry.amount) +
        " · " +
        r.entry.date +
        "</button>",
    )
    .join("");
  return (
    html +
    '<p>Dodo Payments · Disconnected</p><a class=slab href="#money">Open Money</a>'
  );
}
export function moneyAttention(records) {
  const state = financeState(records),
    today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  return [
    ...state.payments,
    ...state.subscriptions.filter(
      (r) => r.entry.active === "Active" && r.entry.due <= today,
    ),
    ...state.loans.filter((r) => r.entry.due && r.entry.due <= today),
  ];
}
export function createMoney(api, root, icons) {
  const $ = (s) => root.querySelector(s),
    esc = escape,
    ic = (n) => '<i data-lucide="' + n + '"></i>',
    btn = (t, fn, c = "", icon = "", label = t) =>
      '<button type=button class="' +
      c +
      '" onclick="moneyUI.' +
      fn +
      '" aria-label="' +
      esc(label) +
      '" title="' +
      esc(label) +
      '">' +
      (icon ? ic(icon) : "") +
      t +
      "</button>",
    round = (n, fn, l) => btn("", fn, "round", n, l);
  const day = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10),
    mins = () => Math.floor((Date.now() / 60000 + 330) % 1440),
    at = (d) => new Date(d + "T00:00Z"),
    add = (d, n) => new Date(+at(d) + 864e5 * n).toISOString().slice(0, 10),
    fmt = (d, f) =>
      at(d).toLocaleDateString("en-GB", { ...f, timeZone: "UTC" }),
    num = (n) => String(n).padStart(2, "0"),
    hm = (n) => num(Math.floor(n / 60)) + ":" + num(n % 60),
    start = (d) => add(d, -((at(d).getUTCDay() + 6) % 7)),
    month = (d) => d.slice(0, 7) + "-01",
    arr = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const heading = (n, t, act = "") =>
      `<div class=between><div class=row><span class=badge>${ic(n)}</span><h2>${t}</h2></div>${act}</div>`,
    empty = (n, t, h = "") =>
      `<div class=empty>${ic(n)}<strong>${t}</strong>${h ? "<br>" + h : ""}</div>`;
  const tabs = [
      "Overview",
      "Payments",
      "Transactions",
      "Subscriptions",
      "Loans",
      "Projects",
    ],
    projects = [
      "Unassigned",
      "Korvio",
      "Zipora",
      "SubmitFarm",
      "CareerRadar",
      "InkLayer",
      "Jobs",
    ],
    types = ["Personal", "Business"],
    flows = ["Incoming", "Outgoing"];
  let tab = 0,
    period = month(day()),
    scope = ["All", "Personal", "Business"].includes(history.state?.moneyScope)
      ? history.state.moneyScope
      : "All",
    hidden = true,
    payments = [],
    ledger = [],
    subs = [],
    loans = [],
    selected = "All projects",
    direction = "All",
    source;
  const stable = new Map();
  function index(id) {
    if (!stable.has(id)) stable.set(id, stable.size + 1);
    return stable.get(id);
  }
  const loanName = (i) => loans[i].name || "Second loan",
    sum = (xs) => xs.reduce((n, x) => n + x.amount, 0),
    money = (n) =>
      n == null
        ? "—"
        : concealed()
          ? "••••"
          : (n < 0 ? "−" : "") +
            "₹" +
            (Math.abs(n) / 100).toLocaleString("en-IN", {
              minimumFractionDigits: n % 100 ? 2 : 0,
              maximumFractionDigits: 2,
            }),
    amt = (n) =>
      `<b class="amount ${n != null && Math.abs(n) > 99999999 ? "long" : ""}">${money(n)}</b>`;
  const date = (d) =>
      d
        ? fmt(d, { day: "numeric", month: "long", year: "numeric" })
        : "Not set",
    mn = () => fmt(period, { month: "long", year: "numeric" }),
    applies = (x) => scope === "All" || scope === x.scope,
    live = () =>
      payments
        .filter((x) => !x.tx && applies(x))
        .sort((a, b) => a.due.localeCompare(b.due)),
    entries = () =>
      ledger
        .filter((x) => applies(x) && month(x.date) === period)
        .sort((a, b) => b.date.localeCompare(a.date)),
    arrow = (n, l) => round("arrow-up-right", "go(" + n + ")", l),
    plus = (fn, l) => btn(l, fn, "soft", "plus");
  function segment(opts, which) {
    return (
      "<div class=seg>" +
      opts
        .map((o) =>
          btn(
            o,
            "filter('" + which + "','" + o + "')",
            o === (which === "scope" ? scope : direction) ? "active" : "",
          ),
        )
        .join("") +
      "</div>"
    );
  }
  function render() {
    refresh();
    $("main").innerHTML =
      `<header><h1>Money</h1><div class=tabs>${tabs.map((n, i) => btn(n, "go(" + i + ")", i === tab ? "active" : "")).join("")}</div><div class=privacy>${btn("", "toggle()", "round", hidden ? "eye-off" : "eye", hidden ? "Show amounts" : "Hide amounts")}</div>${btn("Add", "quick()", "primary", "plus")}</header>
 <div class="between toolbar">${[0, 2, 5].includes(tab) ? `<div class=period>${round("chevron-left", "shift(-1)", "Previous month") + btn(mn(), "shift(0)", "monthName", "", "Return to current month") + round("chevron-right", "shift(1)", "Next month")}</div>` : `<h2>${tabs[tab]}</h2>`}${segment(["All", ...types], "scope")}</div>
 ${[overview, () => pending(false), () => transactions(false), () => subscriptions(false), () => debt(false), () => business(false)][tab]()}
 <footer>INR · ${source.verified.length ? "Manual and verified records" : "Manual records"} · Dodo Payments disconnected</footer>`;
    for (const button of root.querySelectorAll(".toolbar .seg button"))
      button.setAttribute("aria-pressed", String(button.textContent === scope));
    icons();
  }
  function overview() {
    return `<div class=dashboard><div class=leftcol>${summary() + pending(true) + transactions(true)}</div><aside>${debt(true)}${subscriptions(true) + business(true)}</aside></div>`;
  }
  function summary() {
    let xs = entries(),
      inc = xs.filter((x) => x.flow === "Incoming"),
      exp = xs.filter((x) => x.flow === "Outgoing");
    return `<section class="box summary"><div class=coast><div class=eyebrow>${ic("chart-no-axes-combined")} Net cash flow</div>${amt(xs.length ? sum(inc) - sum(exp) : null)}<p>${xs.length ? "Completed only" : "No entries yet"}</p></div>
 <div class=totals>${[inc, exp].map((set, i) => `<button onclick="moneyUI.go(2);moneyUI.direction='${flows[i]}';moneyUI.render()" class="${i ? "out" : "in"}"><span class=badge>${ic(i ? "arrow-up-right" : "arrow-down-left")}</span><span>${i ? "Expenses" : "Income"}${amt(set.length ? sum(set) : null)}</span></button>`).join("")}</div></section>`;
  }
  function pending(short) {
    let rows = live();
    return (
      `<section class="box pending">${heading("clock-3", "Pending payments", short ? arrow(1, "View payments") : plus("payment()", "Payment"))}
 <div class=between><span class=sub>All due dates · Excluded from cash flow</span>${btn("How it works", "explain()", "text", "circle-help")}</div>
 <div class=split>${flows
   .map((f, j) => {
     let a = rows.filter((x) => x.flow === f);
     return `<div class="stream ${j ? "out" : "in"}"><div class=between><strong>${ic(j ? "arrow-up-right" : "arrow-down-left")}${f}</strong>${round("plus", "payment(" + j + ")", "Add " + f.toLowerCase() + " payment")}</div>${a.length ? (short ? a.slice(0, 2) : a).map((x) => row(x, "pay")).join("") : "<p>Nothing pending</p>"}</div>`;
   })
   .join("")}</div></section>` +
      (short
        ? ""
        : `<section class="box settled">${heading("circle-check", "Settled payments")}<p class=sub>Each payment links to one completed transaction.</p>${
            payments
              .filter((x) => x.tx && applies(x))
              .map((x) => row(x, "paid"))
              .join("") || "<p class=muted>No settled payments.</p>"
          }</section>`)
    );
  }
  function row(x, kind) {
    let isPay = kind === "pay",
      isSub = kind === "sub",
      isDone = kind === "paid",
      attached = payments.find((y) => y.tx === x.id),
      tx = isDone ? ledger.find((t) => t.id === x.tx) : x;
    let action = isPay
      ? "settle(" + x.id + ")"
      : isSub
        ? "subscription(" + x.id + ")"
        : "detail(" + tx.id + ")";
    let label = isPay
      ? (x.due < day() ? "Overdue · " : "Due ") + date(x.due)
      : isSub
        ? x.cycle +
          " · " +
          (x.active === "Active" ? "Renews " + date(x.due) : "Cancelled")
        : date(tx.date) +
          " · " +
          (isDone || attached
            ? "Paid · Linked"
            : x.flow === "Incoming"
              ? "Income"
              : "Expense");
    return `<div class=record><button class=entry onclick="moneyUI.${action}"><span>${esc(x.name)}<small class="${isPay && x.due < day() ? "late" : ""}">${label}</small><small>${esc([x.scope, x.project === "Unassigned" ? "" : x.project, x.category].filter(Boolean).join(" · "))}</small></span>${amt(x.amount)}</button>${isPay ? btn(x.flow === "Incoming" ? "Mark received" : "Mark paid", action, "soft", "check") : ""}</div>`;
  }
  function transactions(short) {
    let a = entries().filter(
      (x) =>
        (direction === "All" || x.flow === direction) &&
        (selected === "All projects" || x.project === selected),
    );
    return `<section class="box tx">${heading("receipt-text", "Transactions", short ? arrow(2, "View transactions") : plus("transaction()", "Transaction"))}
 ${short ? "" : `<div class="between filters">${segment(["All", ...flows], "direction")}<select aria-label="Filter by project" onchange="moneyUI.selected=this.value;moneyUI.render()">${options(["All projects", ...projects], selected)}</select></div>`}
 ${a.length ? (short ? a.slice(0, 4) : a).map((x) => row(x, "tx")).join("") : `<div class=blank>${ic("receipt")}<span>No completed transactions<small>${mn()} · Payments appear here once settled.</small></span></div>`}</section>`;
  }
  function debt(short) {
    if (!loans.some((x) => applies(x))) {
      if (short) return "";
      return (
        '<section class="box loans">' +
        heading("landmark", "Loans") +
        "<p class=muted>No " +
        scope.toLowerCase() +
        " loans recorded.</p>" +
        (scope === "Business" && !loans[1].name
          ? btn("Add business loan details", "editLoan(1)", "soft", "plus")
          : "") +
        "</section>"
      );
    }
    return `<section class="box loans">${heading("landmark", short ? "Loans" : "Loan details", short ? arrow(4, "View loans") : "")}
 ${loans
   .map((x, i) => {
     if (!applies(x)) return "";
     if (!x.name)
       return `<button class=unknown onclick="moneyUI.editLoan(1)"><span class=badge>${ic("plus")}</span><span>Second loan<small>Details not provided</small></span>${ic("chevron-right")}</button>`;
     let history = ledger.filter((t) => t.loan === i && applies(t));
     return `<article class=loan><div class=between><div><h3>${esc(x.name)}</h3><small>${esc(x.kind)}</small></div>${round("pencil", "editLoan(" + i + ")", "Edit " + esc(x.name))}</div><div class=outstanding>Outstanding balance${amt(x.amount)}</div>
 <div class=inst><span>Next installment${amt(x.next)}</span><span>Due date<strong>${date(x.due)}</strong></span></div></article>
 ${short ? "" : `<div class=history><div class=between><h3>Repayment history</h3>${plus("repay(" + i + ")", "Repayment")}</div>${history.map((t) => row(t, "tx")).join("") || "<p class=muted>No repayments recorded.</p>"}</div>`}`;
   })
   .join("")}</section>`;
  }
  function subscriptions(short) {
    let a = subs.filter(applies),
      active = a.filter((x) => x.active === "Active"),
      annual = active.reduce(
        (s, x) =>
          s + x.amount * { Monthly: 12, Quarterly: 4, Yearly: 1 }[x.cycle],
        0,
      );
    return `<section class="box recurring">${heading("repeat-2", short ? "Subscriptions" : "Recurring costs", short ? arrow(3, "View subscriptions") : plus("subscription()", "Add"))}
 <p class=sub>Monthly equivalent and annual cost · Active subscriptions only</p>${!short || a.length ? `<div class=split><div>Monthly${amt(active.length ? Math.round(annual / 12) : null)}</div><div>Annual${amt(active.length ? annual : null)}</div></div>` : ""}
 ${a.length ? (short ? a.slice(0, 2) : a).map((x) => row(x, "sub")).join("") : "<p class=muted>No subscriptions recorded.</p>"}</section>`;
  }
  function foreignRevenue() {
    const rows = source.verified.filter(
      (r) => r.entry.currency !== "INR" && month(r.entry.date) === period,
    );
    return rows.length
      ? "<div class=foreign><p>Other verified currencies · excluded from INR totals</p>" +
          rows
            .map(
              (r) =>
                "<p>" +
                esc(r.entry.project) +
                " · " +
                esc(r.entry.currency) +
                " · " +
                (concealed()
                  ? "••••"
                  : r.entry.amount.toLocaleString("en-IN") + " minor units") +
                "</p>",
            )
            .join("") +
          "</div>"
      : "";
  }
  function business(short) {
    if (scope === "Personal")
      return short
        ? ""
        : '<section class="box linked">' +
            heading("layers", "Project finances") +
            "<p class=muted>Project finances and verified Dodo revenue belong to Business.</p></section>";
    let a = entries().filter(
      (x) => x.scope === "Business" && x.project !== "Unassigned",
    );
    return `<section class="box linked">${heading("layers", "Project finances", short ? arrow(5, "View project finances") : plus("transaction()", "Transaction"))}<p class=sub>Manual records · ${mn()}</p>
 ${projects
   .slice(1)
   .map((n) => {
     let list = a.filter((x) => x.project === n);
     return list.length
       ? `<button class=project onclick="moneyUI.go(2);moneyUI.selected='${n}';moneyUI.render()"><strong>${n}</strong>${flows
           .map((f, j) => {
             let z = list.filter(
               (x) => x.flow === f && x.record.kind !== "dodo",
             );
             return `<span>${j ? "Expenses" : "Manual income"}${amt(z.length ? sum(z) : null)}</span>`;
           })
           .join(
             "",
           )}${list.some((x) => x.record.kind === "dodo") ? "<span>Verified Dodo revenue" + amt(sum(list.filter((x) => x.record.kind === "dodo"))) + "</span>" : ""}</button>`
       : "";
   })
   .join("")}
 ${a.length ? "" : "<p class=muted>No linked transactions.</p>"}${scope === "Personal" ? "" : "<p class=muted>Dodo Payments · Disconnected. Automatic revenue requires verified events.</p>"}${foreignRevenue()}</section>`;
  }

  const options = (list, v) =>
      list
        .map(
          (n) =>
            "<option " +
            (n === v ? "selected" : "") +
            ">" +
            esc(n) +
            "</option>",
        )
        .join(""),
    sel = (l, n, list, v) =>
      "<label>" +
      l +
      '<select name="' +
      n +
      '">' +
      options(list, v) +
      "</select></label>";
  const field = (l, n, v = "", type = "text", extra = "required") =>
      "<label>" +
      l +
      '<input type="' +
      type +
      '" name="' +
      n +
      '" value="' +
      esc(v ?? "") +
      '" ' +
      extra +
      "></label>",
    pair = (a, b) => "<div class=pair>" + a + b + "</div>",
    amount = (l = "Amount", n = "amount", v, required = true) =>
      field(
        l + " (₹)",
        n,
        v == null ? "" : v / 100,
        "number",
        (required ? "required " : "") +
          "min=" +
          (l === "Outstanding" ? "0" : "0.01") +
          " step=0.01 max=99999999999 inputmode=decimal",
      ),
    dateInput = (l, n, v = "", extra = "") => field(l, n, v, "date", extra);
  function paise(v) {
    if (v === "") return null;
    if (!/^\d+(\.\d{1,2})?$/.test(v))
      throw Error("Enter a valid INR amount with up to two decimal places.");
    const [whole, fraction = ""] = v.split(".");
    const n = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    if (!Number.isSafeInteger(n) || n > 9999999999900)
      throw Error("Amount is too large.");
    return n;
  }
  function modal(title, body, action, fn) {
    const confirm = action
      ? "<label class=check><input type=checkbox name=confirm required>I confirm these financial changes.</label>"
      : "";
    api.modal(
      title,
      body + confirm,
      action,
      fn
        ? async (values) => {
            if (!values.confirm) throw Error("Confirm this financial change.");
            for (const k of Object.keys(values))
              values[k] = String(values[k]).trim();
            return fn(values);
          }
        : undefined,
    );
  }
  function refresh() {
    source = financeState(api.snapshot().records);
    for (const r of source.verified) source.byId.set(r.id, r);
    hidden = concealed();
    const wrap = (r) => ({
      ...r.entry,
      record: r,
      id: index(r.id),
      project: r.entry.project || "Unassigned",
    });
    ledger = source.transactions.map((r) => ({
      ...wrap(r),
      loan:
        r.entry.loan == null ? undefined : r.entry.loan === "canara" ? 0 : 1,
    }));
    payments = source.rows
      .filter((r) => r.entry.type === "payment")
      .map((r) => ({
        ...wrap(r),
        tx: source.settlements.find((s) => s.entry.payment === r.id)
          ? index(
              source.settlements.find((s) => s.entry.payment === r.id).entry
                .transaction,
            )
          : null,
      }));
    subs = source.subscriptions.map(wrap);
    loans = ["canara", "second"].map((id) => {
      const r = source.byId.get("finance-loan-" + id);
      return r
        ? {
            ...r.entry,
            scope: r.entry.scope ?? "Personal",
            project: r.entry.project || "Unassigned",
            record: r,
            kind: r.entry.loanKind,
          }
        : { scope: "Personal" };
    });
  }
  function rememberScope() {
    history.replaceState({ ...history.state, moneyScope: scope }, "");
  }
  function go(i) {
    api.dismiss();
    tab = i;
    selected = "All projects";
    direction = "All";
    history.replaceState({ ...history.state, moneyTab: i }, "");
    render();
    scrollTo(0, 0);
  }
  function shift(n) {
    period = n
      ? new Date(Date.UTC(+period.slice(0, 4), +period.slice(5, 7) - 1 + n, 1))
          .toISOString()
          .slice(0, 10)
      : month(day());
    render();
  }
  function guard() {
    if (concealed()) {
      api.modal(
        "Amounts hidden",
        "<p>Show amounts before viewing or changing financial details.</p>" +
          btn("Show amounts", "toggle()", "soft", "eye"),
      );
      return true;
    }
    return false;
  }
  function toggle() {
    memory = !concealed();
    try {
      localStorage.setItem(key, memory ? "1" : "0");
      memory = null;
    } catch {}
    api.dismiss();
    window.dispatchEvent(new Event("life-privacy"));
    render();
  }
  function quick() {
    if (guard()) return;
    modal(
      "Add entry",
      [
        ["Transaction", "receipt", "transaction()"],
        ["Pending payment", "clock-3", "payment()"],
        ["Subscription", "repeat-2", "subscription()"],
        ["Loan details", "landmark", "go(4)"],
      ]
        .map(([n, i, f]) => btn(n, f, "slab", i))
        .join(""),
    );
  }
  function explain() {
    modal(
      "From pending to paid",
      "<p>Pending payments do not enter cash flow. Confirming settlement either creates one transaction or links an existing match. Each payment and transaction can be linked only once.</p>" +
        btn("View payments", "go(1)", "soft", "arrow-right"),
    );
  }
  function common(x = {}) {
    return pair(
      sel(
        "Scope",
        "scope",
        types,
        x.scope || (scope === "Business" ? "Business" : "Personal"),
      ),
      sel(
        "Project",
        "project",
        projects,
        x.project || (selected === "All projects" ? "Unassigned" : selected),
      ),
    );
  }
  function extra(x = {}) {
    return (
      field("Category", "category", x.category, "text", "maxlength=100") +
      "<label>Notes<textarea name=notes maxlength=2000>" +
      esc(x.notes) +
      "</textarea></label>" +
      field(
        "Receipt or invoice URL",
        "attachment",
        x.attachment,
        "url",
        "maxlength=2000",
      ) +
      "<small>Attach a link to an existing receipt or invoice.</small>"
    );
  }
  const same = (a, b) =>
    a.scope === b.scope &&
    a.project === b.project &&
    a.amount === b.amount &&
    a.flow === b.flow &&
    a.name.trim().toLowerCase() === b.name.trim().toLowerCase();
  function make(entry, record) {
    return { ...(record ?? api.make("finance")), confirmed: true, entry };
  }
  function commonEntry(v) {
    return {
      name: v.name.trim(),
      amount: paise(v.amount),
      scope: v.scope,
      project: v.project === "Unassigned" ? "" : v.project,
      notes: v.notes || "",
      attachment: v.attachment || "",
    };
  }
  function payment(j = 0, id) {
    if (guard()) return;
    const x = payments.find((x) => x.id === id) || {};
    if (x.tx) return detail(x.tx);
    modal(
      id ? "Edit pending payment" : "Pending payment",
      field(
        "Person or company",
        "name",
        x.name,
        "text",
        "required maxlength=150",
      ) +
        pair(
          sel("Direction", "flow", flows, x.flow || flows[j]),
          amount("Amount", "amount", x.amount),
        ) +
        pair(
          dateInput("Due date", "due", x.due, "required"),
          dateInput("Reminder in Needs You", "remind", x.remind),
        ) +
        common(x) +
        extra(x),
      "Save pending payment",
      (v) => {
        if (v.remind && v.remind > v.due)
          throw Error("Reminder must be on or before the due date.");
        return api
          .commit(
            make(
              {
                ...commonEntry(v),
                type: "payment",
                flow: v.flow,
                due: v.due,
                remind: v.remind || "",
              },
              x.record,
            ),
          )
          .then(() => {
            tab = 1;
            rememberScope();
            render();
          });
      },
    );
  }
  function transaction(id) {
    if (guard()) return;
    const x = ledger.find((t) => t.id === id) || {};
    if (x.record?.kind === "dodo" || payments.some((p) => p.tx === id))
      return detail(id);
    modal(
      id ? "Edit transaction" : "Completed transaction",
      field(
        "Person or company",
        "name",
        x.name,
        "text",
        "required maxlength=150",
      ) +
        pair(
          sel("Direction", "flow", flows, x.flow),
          amount("Amount", "amount", x.amount),
        ) +
        dateInput(
          "Payment date",
          "date",
          x.date || day(),
          'required max="' + day() + '"',
        ) +
        common(x) +
        extra(x),
      "Record transaction",
      async (v) => {
        const entry = {
          ...commonEntry(v),
          type: "transaction",
          flow: v.flow,
          date: v.date,
          category: v.category || "",
          loan: x.record?.entry.loan ?? null,
        };
        const match =
          !id &&
          payments.find(
            (p) => !p.tx && same(p, { ...entry, project: v.project }),
          );
        if (match)
          throw Error(
            "A matching pending payment exists. Settle it from Payments so it stays linked.",
          );
        await api.commit(make(entry, x.record));
        period = month(v.date);
        rememberScope();
        tab = 2;
        render();
      },
    );
  }
  function settle(id, draft, separate = false) {
    if (guard()) return;
    const x = payments.find((p) => p.id === id);
    if (!x) return;
    if (x.tx) return detail(x.tx);
    const matches = separate
      ? []
      : ledger.filter(
          (t) =>
            same(t, x) &&
            !payments.some((p) => p.tx === t.id) &&
            t.loan == null &&
            t.record.kind !== "dodo",
        );
    const fields = matches.length
      ? "<label>Matching transaction<select name=existing required>" +
        matches
          .map(
            (t) =>
              '<option value="' +
              t.id +
              '">' +
              date(t.date) +
              " · " +
              money(t.amount) +
              "</option>",
          )
          .join("") +
        "</select></label><p>Linking preserves cash flow. The existing transaction is counted once.</p>" +
        btn("Different payment date", "settle(" + id + ",null,true)", "text")
      : dateInput(
          "Payment date",
          "date",
          day(),
          'required max="' + day() + '"',
        ) +
        "<p>This creates one completed transaction and links it to the pending payment.</p>";
    modal(
      x.flow === "Incoming" ? "Mark received" : "Mark paid",
      "<div class=match>" +
        esc(x.name) +
        amt(x.amount) +
        "<small>Due " +
        date(x.due) +
        " · " +
        esc(x.scope) +
        " · " +
        esc(x.project) +
        "</small></div>" +
        fields,
      matches.length ? "Link transaction" : "Create transaction",
      async (v) => {
        const existing = matches.find((t) => t.id === Number(v.existing));
        let tx = existing?.record;
        if (!tx) {
          if (ledger.some((t) => same(t, x) && t.date === v.date))
            throw Error(
              "A matching transaction exists. Reopen this payment to link it.",
            );
          tx = make({
            type: "transaction",
            ...x.record.entry,
            date: v.date,
            category: "",
            loan: null,
          });
          tx.entry.type = "transaction";
          delete tx.entry.due;
          delete tx.entry.remind;
          // Same payment produces the same transaction ID on every offline device.
          tx.id =
            (parseInt(x.record.id[0], 16) ^ 8).toString(16) +
            x.record.id.slice(1);
        }
        const link = make({
          type: "settlement",
          payment: x.record.id,
          transaction: tx.id,
        });
        link.id = "settlement-" + x.record.id;
        await api.commit(...(existing ? [link] : [tx, link]));
        period = month(tx.entry.date);
        rememberScope();
        tab = 1;
        render();
      },
    );
    if (!matches.length)
      document.querySelector("dialog form").append(
        Object.assign(document.createElement("button"), {
          type: "button",
          textContent: "Edit pending payment",
          onclick: () => payment(0, id),
        }),
      );
  }
  function detail(id) {
    if (guard()) return;
    const t = ledger.find((t) => t.id === id);
    if (!t) return;
    const linked = payments.find((p) => p.tx === id);
    modal(
      t.record.kind === "dodo" ? "Verified Dodo record" : "Transaction details",
      "<div class=match>" +
        esc(t.name) +
        amt(t.amount) +
        "<small>" +
        t.flow +
        " · " +
        date(t.date) +
        " · " +
        esc(t.scope) +
        " · " +
        esc(t.project) +
        "</small></div>" +
        (linked
          ? "<p>Linked payment settled · Counted once in " +
            fmt(t.date, { month: "long", year: "numeric" }) +
            ". Financial details are fixed after settlement.</p>"
          : "") +
        "<p>" +
        esc([t.category, t.notes].filter(Boolean).join(" · ")) +
        "</p>" +
        (t.attachment
          ? '<a target=_blank rel="noopener noreferrer" href="' +
            esc(t.attachment) +
            '">Receipt or invoice</a>'
          : "") +
        (!linked && t.record.kind !== "dodo"
          ? btn("Edit transaction", "transaction(" + id + ")", "soft", "pencil")
          : "") +
        btn("View transactions", "go(2)", "soft", "arrow-right"),
    );
  }
  function subscription(id) {
    if (guard()) return;
    const x = subs.find((s) => s.id === id) || {};
    modal(
      id ? "Edit subscription" : "New subscription",
      field(
        "Subscription name",
        "name",
        x.name,
        "text",
        "required maxlength=150",
      ) +
        pair(
          amount("Amount", "amount", x.amount),
          sel(
            "Billing cycle",
            "cycle",
            ["Monthly", "Quarterly", "Yearly"],
            x.cycle,
          ),
        ) +
        pair(
          dateInput("Next renewal", "due", x.due),
          sel("Status", "active", ["Active", "Cancelled"], x.active),
        ) +
        common(x) +
        extra(x),
      "Save subscription",
      async (v) => {
        if (v.active === "Active" && !v.due)
          throw Error("Enter the next renewal date.");
        await api.commit(
          make(
            {
              ...commonEntry(v),
              type: "subscription",
              cycle: v.cycle,
              due: v.due,
              active: v.active,
            },
            x.record,
          ),
        );
        rememberScope();
        tab = 3;
        render();
      },
    );
  }
  function editLoan(i) {
    if (guard()) return;
    const x = loans[i];
    modal(
      i ? "Second loan" : "Edit loan",
      "<p>User-reported values. Update only details you know. No interest rate or repayment schedule is assumed.</p>" +
        field("Lender", "name", x.name, "text", "required maxlength=150") +
        field("Loan type", "kind", x.kind, "text", "maxlength=150") +
        common({
          ...x,
          scope: !x.name && scope === "Business" ? "Business" : x.scope,
        }) +
        amount("Outstanding", "amount", x.amount, false) +
        amount("Next installment", "next", x.next, false) +
        dateInput("Next installment date", "due", x.due),
      "Save details",
      (v) =>
        api.commit(
          make(
            {
              type: "loan",
              loanId: i ? "second" : "canara",
              name: v.name.trim(),
              loanKind: v.kind,
              scope: v.scope,
              project: v.project === "Unassigned" ? "" : v.project,
              amount: paise(v.amount),
              next: paise(v.next),
              due: v.due || null,
            },
            x.record,
          ),
        ),
    );
  }
  function repay(i) {
    if (guard()) return;
    const x = loans[i];
    if (!x.name) return editLoan(i);
    modal(
      "Record repayment",
      "<p>" +
        esc(x.name) +
        "</p>" +
        amount() +
        dateInput(
          "Payment date",
          "date",
          day(),
          'required max="' + day() + '"',
        ) +
        amount("Outstanding", "amountAfter", undefined, false) +
        "<p>Optional updated balance. No principal or interest split is calculated.</p>",
      "Record repayment",
      async (v) => {
        const entry = {
          type: "transaction",
          name: x.name,
          amount: paise(v.amount),
          flow: "Outgoing",
          date: v.date,
          scope: x.scope,
          project: x.record.entry.project || "",
          loan: i ? "second" : "canara",
          notes: "",
          attachment: "",
          category: "Loan repayment",
        };
        const txn = make(entry);
        const items = [txn];
        if (v.amountAfter !== "")
          items.push(
            make({ ...x.record.entry, amount: paise(v.amountAfter) }, x.record),
          );
        await api.commit(...items);
        period = month(v.date);
        rememberScope();
        render();
      },
    );
  }
  function openRecord(uuid) {
    const show = () => {
      refresh();
      const r = source.byId.get(uuid);
      if (!r) return;
      if (r.entry.type === "loan") {
        go(4);
        return;
      }
      if (guard()) return;
      if (r.entry.type === "payment") settle(index(r.id));
      else if (r.entry.type === "subscription") subscription(index(r.id));
      else detail(index(r.id));
    };
    api.dismiss();
    if (location.hash === "#money") return show();
    window.addEventListener("hashchange", show, { once: true });
    location.hash = "money";
  }
  window.moneyUI = {
    go,
    shift,
    toggle,
    render,
    quick,
    explain,
    payment,
    transaction,
    settle,
    detail,
    subscription,
    editLoan,
    repay,
    openRecord,
    filter: (key, value) => {
      if (key === "scope") {
        if (!types.includes(value) && value !== "All") return;
        scope = value;
        rememberScope();
      } else direction = value;
      render();
    },
    set selected(v) {
      selected = v;
    },
    set direction(v) {
      direction = v;
    },
  };
  window.addEventListener("storage", (e) => {
    if (e.key === key) {
      memory = null;
      if (concealed()) api.dismiss();
      window.dispatchEvent(new Event("life-privacy"));
    }
  });
  return {
    render,
    init: () => {
      tab = history.state?.moneyTab ?? 0;
      scope = ["All", "Personal", "Business"].includes(
        history.state?.moneyScope,
      )
        ? history.state.moneyScope
        : scope;
      period = month(day());
    },
  };
}
