import { financialSummary } from "./money.js";
export function createProjects(api, root, icons) {
  const $ = (s) => root.querySelector(s),
    esc = (v) =>
      String(v ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;"),
    ic = (n) => '<i data-lucide="' + n + '"></i>',
    btn = (t, fn, c = "", icon = "", label = t) =>
      '<button type=button class="' +
      c +
      '" onclick="projectUI.' +
      fn.replace(/\bp\b/g, String(p)) +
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
  const names = [
      "Korvio",
      "Zipora",
      "SubmitFarm",
      "CareerRadar",
      "InkLayer",
      "Jobs",
    ],
    tones = ["#b33c2d", "#087367", "#347329", "#5048ab", "#71618e", "#a56815"],
    light = ["#ffebe1", "#dcf6f3", "#ebf5d9", "#eae8ff", "#f0ebfa", "#fff1d2"];
  const groups = [
    [
      "Clients",
      "Creators",
      "Campaigns",
      "Approvals",
      "Creator replies",
      "Deliverables",
    ],
    ["Product", "SEO", "Growth", "Marketing", "Improvements"],
    ["Product", "Feature checklist", "Launch", "Marketing", "Growth"],
    ["Product", "Engineering", "Infrastructure", "Testing", "Launch"],
    [],
    ["Applications", "Interviews", "Preparation", "Follow-ups"],
  ];
  const tools = [
      "users",
      "contact",
      "megaphone",
      "stamp",
      "messages-square",
      "package-check",
    ],
    stages = ["Implemented", "Locally tested", "Production verified"];
  const kinds = ["Tasks", "Milestones", "Notes", "Links"],
    categories = [
      "All work",
      "Tasks",
      "Milestones",
      "Notes",
      "Links",
      "Activity",
      "Finances",
    ];
  const titles = {
    Tasks: "Task",
    Milestones: "Milestone",
    Notes: "Note",
    Links: "Link",
    Features: "Feature",
    Clients: "Client",
    Creators: "Creator",
    Campaigns: "Campaign",
    Approvals: "Approval",
    "Creator replies": "Creator reply",
    Deliverables: "Deliverable",
    Applications: "Application",
    Interviews: "Interview",
    Preparation: "Preparation",
    "Follow-ups": "Follow-up",
  };
  let p = -1,
    tab = "Portfolio",
    rows = [],
    logs = [],
    info = [],
    source = [],
    number = 0;
  const stable = new Map(),
    index = (id) => {
      if (!stable.has(id)) stable.set(id, ++number);
      return stable.get(id);
    };
  const style = (i) =>
      `style="--accent:${tones[i]};--tint:${light[i]};--scene:url(/${i}.svg)"`,
    soft = (i) => `style="--accent:${tones[i]};--tint:${light[i]}"`,
    date = (d) =>
      fmt(d, {
        day: "numeric",
        month: "short",
        ...(d.slice(0, 4) === day().slice(0, 4) ? {} : { year: "numeric" }),
      });
  const modal = api.modal;
  function go(i, t = i < 0 ? "Portfolio" : "Overview") {
    api.dismiss();
    p = i;
    tab = i === 4 ? "Overview" : t;
    history.replaceState({ ...history.state, project: i, projectTab: tab }, "");
    render();
    scrollTo(0, 0);
  }
  const own = (i) => rows.filter((x) => i === -1 || i === x.p),
    actions = (i) =>
      own(i).filter(
        (x) =>
          !x.done &&
          !["Notes", "Links", "Clients", "Creators", "Applications"].includes(
            x.kind,
          ),
      ),
    dead = (i) =>
      own(i)
        .filter((x) => x.due && !x.done)
        .sort((a, b) => a.due.localeCompare(b.due)),
    projectTitle = (i) =>
      `<span class=pname>${names[i]}</span><span class=status><i></i>${info[i].status === "Not set" ? "Status not set" : esc(info[i].status)}</span>`;
  function tile(i) {
    const a = actions(i),
      d = dead(i)[0],
      data = info[i];
    return `<article class="tile box" ${style(i)}>
 <button class=picture onclick="projectUI.go(${i})" aria-label="Open ${names[i]}">${projectTitle(i)}<span class=jump>${ic("arrow-up-right")}</span></button>
 <div class=base><button class=next onclick="projectUI.profile(${i})"><span>${data.next ? "<small>Next step</small><strong>" + esc(data.next) + "</strong>" : "<strong>Set next step</strong>"}</span>${ic(data.next ? "pencil" : "plus")}</button>
 <div class=facts><button onclick="projectUI.go(${i},'Actions')">${ic("list-checks")}${a.length ? a.length + " open action" + (a.length > 1 ? "s" : "") : "No open actions"}</button>
 <button onclick="projectUI.go(${i},'Deadlines')" class="${d && d.due < day() ? "late" : ""}">${ic("calendar-days")}${d ? date(d.due) : "No deadline"}</button></div></div></article>`;
  }
  function mini(i) {
    let d = dead(i)[0],
      a = actions(i);
    return `<button class="mini box" ${soft(i)} onclick="projectUI.go(${i})"><span class=badge>${ic(i === 4 ? "pen-tool" : "briefcase-business")}</span><span><h2>${names[i]}</h2><small>${esc(info[i].status === "Not set" ? "Status not set" : info[i].status)}</small>${info[i].next ? "<small>" + esc(info[i].next) + "</small>" : ""}${a.length || d ? "<small>" + [a.length ? a.length + " open" : "", d ? date(d.due) : ""].filter(Boolean).join(" · ") + "</small>" : ""}</span>${ic("arrow-up-right")}</button>`;
  }
  function agenda(i) {
    let list = dead(i);
    return `<section class="agenda box">${heading("calendar-clock", "Deadlines", round("arrow-up-right", `go(${i},'Deadlines')`, "View deadlines"))}
 ${list.length ? list.slice(0, 3).map(item).join("") : empty("calendar-days", "No deadlines set", "Dated tasks and milestones will appear here.")}
 ${btn("Add milestone", `quick('Milestones')`, "slab", "flag")}</section>`;
  }
  function portfolio() {
    return `<div class=portfolio><div class=tiles>${arr(4, tile)}</div><aside>${agenda(-1)}<div class=minor><div class=eyebrow>Other projects</div>${mini(4)}<div class=eyebrow>Career</div>${mini(5)}</div></aside></div>`;
  }
  function navs(list, cls) {
    return `<div class="${cls}">${list.map((n) => btn(n, `go(${p},'${n}')`, tab === n ? "active" : "")).join("")}</div>`;
  }
  function render() {
    let home = p === -1;
    $("main").innerHTML =
      `<header>${home ? "<h1>Projects</h1>" + navs(["Portfolio", "Actions", "Deadlines", "Activity"], "tabs") : btn("Projects", "go(-1)", "crumb", "arrow-left") + `<select class=switch aria-label="Switch project" onchange="projectUI.go(+this.value)">${names.map((n, i) => `<option value=${i} ${i === p ? "selected" : ""}>${n}</option>`).join("")}</select>`}<div class=sub>${ic("calendar-days")} ${fmt(day(), { weekday: "short", day: "numeric", month: "short" })}</div>${p === 4 ? "" : btn(home ? "Add entry" : "Add", "quick()", "primary", "plus")}</header>
 ${home ? (tab === "Portfolio" ? portfolio() : listPanel(tab)) : space()}`;
    icons();
  }
  function space() {
    if (p === 4)
      return `<section class="ink box" ${soft(4)}><div class=inkHeader><span class=badge>${ic("pen-tool")}</span><div>${projectTitle(4)}</div></div><div class=inkBody>${heading("notebook-pen", "Notes", btn("Note", "edit('Notes',4)", "soft", "plus"))}${own(4).map(item).join("") || "<p class=muted>No notes yet.</p>"}</div></section>`;
    let data = info[p],
      d = dead(p)[0],
      a = actions(p),
      software = p >= 1 && p <= 3;
    return `<div class=detail ${p < 4 ? style(p) : soft(p)}>
 <section class="summary box"><div class="picture ${p > 3 ? "plain" : ""}">${projectTitle(p)}</div><div class=objective>
 <div class=between><span class=eyebrow>Current objective</span>${btn("Edit", "profile(p)", "text", "pencil")}</div><h3>${esc(data.objective) || "No objective set"}</h3>
 <button class=next onclick="projectUI.profile(${p})"><span>${data.next ? "<small>Next step</small><strong>" + esc(data.next) + "</strong>" : "<strong>Set next step</strong>"}</span>${ic("chevron-right")}</button></div>
 <div class=summaryFacts>${btn("Open actions <b>" + (a.length || "None") + "</b>", "go(p,'Actions')", "", "list-checks") + btn("Nearest deadline <b>" + (d ? date(d.due) : "None") + "</b>", "go(p,'Deadlines')", "", "calendar-days")}</div></section>
 ${navs(["Overview", "Tasks", "Milestones", ...(software ? ["Features"] : []), "Notes", "Links", "Activity", "Finances"], "subnav")}
 ${tab === "Overview" ? `<div class=work><div class=stack>${p === 0 || p === 5 ? operations() : software ? features() : ""}${listPanel("Tasks", true)}${listPanel("Milestones", true)}</div><aside>${listPanel("Notes", true)}${listPanel("Activity", true)}${listPanel("Finances", true)}${listPanel("Links", true)}</aside></div>` : listPanel(tab)}</div>`;
  }
  function operations() {
    return `<section class="box ops">${heading(p ? "briefcase" : "panels-top-left", p ? "Job search" : "Campaign desk")}<div class=opgrid>${groups[p].map((n, j) => `<button onclick="projectUI.go(${p},'${n}')">${ic(p ? ["send", "messages-square", "book-open", "calendar-check"][j] : tools[j])}<span>${n}<small>${own(p).filter((x) => x.kind === n).length || "No entries"}</small></span>${ic("chevron-right")}</button>`).join("")}</div></section>`;
  }
  const checks = ["Implementation", "Local testing", "Production verification"];
  function evidence(x) {
    return (
      "<div class=proof>" +
      checks
        .map((name, j) => {
          const ref = x?.["e" + j],
            check = x?.checks?.[j],
            pass = check?.result === "Passed",
            state = !ref
              ? "missing"
              : !check
                ? "pending"
                : pass
                  ? "passed"
                  : "failed";
          return `<div class="${state}"><span>${ic({ missing: "circle-dashed", pending: "clock", passed: "circle-check", failed: "circle-x" }[state])}${name}</span>
  <small>${!ref ? "No evidence" : !check ? "Evidence awaiting review" : pass ? stages[j] : "Check failed"}</small>
  ${ref ? `<p>${esc(ref)}</p>${check ? `<p>Owner-recorded check · ${new Date(check.when).toLocaleString("en-GB")}</p><p>${esc(check.details)}</p>` : ""}${btn(check ? "Recheck" : "Record check", `reviewStage(${x.id},${j})`, "reviewBtn", "clipboard-check")}` : ""}</div>`;
        })
        .join("") +
      "</div>"
    );
  }
  function features() {
    const f = own(p).filter((x) => x.kind === "Features");
    return `<section class="box features">${heading("git-branch", "Feature evidence", btn("Feature", "edit('Features',p)", "soft", "plus"))}
 <p class=sub>${groups[p].join(" · ")}</p>${f.length ? f.map(item).join("") : "<p class=muted>No features recorded.</p>" + evidence()}</section>`;
  }
  function item(x) {
    let can = [
      "Tasks",
      "Milestones",
      "Approvals",
      "Creator replies",
      "Deliverables",
      "Interviews",
      "Follow-ups",
      "Preparation",
    ].includes(x.kind);
    let line = [
      p === -1 ? names[x.p] : "",
      titles[x.kind],
      x.category,
      x.state,
      x.due ? date(x.due) : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return `<div class="record ${x.done ? "finished" : ""}" ${soft(x.p)}><div class=row>${can ? round(x.done ? "circle-check" : "circle", `toggle(${x.id})`, x.done ? "Reopen" : "Mark done") : ""}<button class=details onclick="projectUI.change(${x.id})"><strong>${esc(x.name)}</strong><small class="${x.due < day() && x.due && !x.done ? "late" : ""}">${esc(line)}</small>${x.body ? "<small>" + esc(x.body) + "</small>" : ""}</button>${x.url ? `<a target=_blank rel="noopener noreferrer" href="${esc(x.url)}" aria-label="Visit link">${ic("external-link")}</a>` : round("pencil", `change(${x.id})`, "Edit record")}</div>${x.kind === "Features" ? evidence(x) : ""}</div>`;
  }
  function listPanel(n, short = false) {
    if (n === "Features") return features();
    let title =
        n === "Actions"
          ? "Open actions"
          : n === "Finances"
            ? "Linked finances"
            : n,
      icon =
        {
          Tasks: "list-checks",
          Milestones: "flag",
          Activity: "history",
          Finances: "indian-rupee",
          Notes: "notebook-pen",
          Links: "link",
          Deadlines: "calendar-days",
        }[n] || "layers";
    let data =
      n === "Actions"
        ? actions(p)
        : n === "Deadlines"
          ? dead(p)
          : n === "Activity"
            ? logs.filter((l) => p < 0 || p === l.p)
            : own(p).filter((x) => x.kind === n);
    let head = heading(
      icon,
      title,
      short && data.length
        ? round("arrow-up-right", `go(p,'${n}')`, "View all " + n)
        : titles[n]
          ? btn(titles[n], `quick('${n}')`, "soft", "plus")
          : n === "Actions" || n === "Deadlines"
            ? btn("Task", "quick('Tasks')", "soft", "plus")
            : "",
    );
    let content =
      n === "Finances"
        ? financial()
        : data.length
          ? data
              .slice(0, short ? 3 : undefined)
              .map((x) =>
                n === "Activity"
                  ? `<p class=log>${esc(x.label)}<small>${names[x.p]} · ${x.time}</small></p>`
                  : item(x),
              )
              .join("")
          : `<p class=muted>${n === "Activity" ? "No activity recorded yet." : n === "Deadlines" ? "No deadlines set." : "No " + title.toLowerCase() + " recorded."}</p>`;
    let back =
      p >= 0 &&
      ![
        "Tasks",
        "Milestones",
        "Notes",
        "Links",
        "Activity",
        "Finances",
      ].includes(n)
        ? btn("Overview", "go(p)", "text", "arrow-left")
        : "";
    return `<section class="box records ${short ? "brief" : "long"} ${n}">${back + head + content}</section>`;
  }
  const find = (id) => rows.find((x) => x.id === +id);
  const input = (l, n, v = "", type = "text", attrs = "") =>
    "<label>" +
    l +
    '<input name="' +
    n +
    '" type="' +
    type +
    '" value="' +
    esc(v) +
    '" ' +
    attrs +
    "></label>";
  const select = (l, n, opts, v) =>
    "<label>" +
    l +
    '<select name="' +
    n +
    '">' +
    opts
      .map(
        (t) => "<option " + (t === v ? "selected" : "") + ">" + t + "</option>",
      )
      .join("") +
    "</select></label>";
  const make = (i, entry, id) => ({
    ...api.make("project"),
    ...(id ? { id } : {}),
    project: names[i],
    entry,
  });
  function refresh() {
    source = api.snapshot().records;
    info = names.map(
      (n, i) =>
        source.find((r) => r.id === "project-" + n.toLowerCase())?.entry || {
          status: i === 4 ? "Undecided" : "Not set",
          next: "",
          objective: "",
        },
    );
    const meta = source.filter(
      (r) => r.kind === "project" && r.entry.type === "meta",
    );
    rows = source
      .filter((r) => r.kind === "task" && r.project && r.project !== "InkLayer")
      .map((r) => {
        const link = meta.find(
          (m) => m.entry.task === r.id && m.project === r.project,
        );
        return {
          record: r,
          meta: link,
          id: index(r.id),
          p: names.indexOf(r.project),
          name: r.title,
          kind: link?.entry.category ?? "Tasks",
          due: r.due,
          done: r.completed,
          body: r.urgent ? "Urgent" : "",
        };
      });
    rows.push(
      ...source
        .filter((r) => r.kind === "note" && r.project)
        .map((r) => ({
          record: r,
          id: index(r.id),
          p: names.indexOf(r.project),
          name: r.body.slice(0, 80),
          body: r.body,
          kind: "Notes",
        })),
    );
    for (const r of source.filter(
      (r) =>
        r.kind === "project" && !["profile", "meta"].includes(r.entry.type),
    )) {
      const e = r.entry;
      const x = {
        ...e,
        record: r,
        p: names.indexOf(r.project),
        id: index(r.id),
        kind: e.type === "feature" ? "Features" : e.type,
      };
      if (e.type === "feature") {
        x.checks = {};
        e.stages.forEach((s, i) => {
          x["e" + i] = s.reference;
          if (s.check) x.checks[i] = s.check;
        });
      }
      rows.push(x);
    }
    logs = source
      .filter((r) => r.kind === "activity")
      .sort((a, b) => b.at - a.at)
      .map((r) => ({
        p: names.indexOf(r.project),
        label: r.label,
        time: new Date(r.at).toLocaleString("en-GB"),
      }));
  }
  function profile(i) {
    const r = source.find((x) => x.id === "project-" + names[i].toLowerCase()),
      d = info[i];
    modal(
      names[i],
      select(
        "Status",
        "status",
        ["Not set", "Planning", "Active", "Paused", "On hold", "Completed"],
        d.status,
      ) +
        input(
          "Current objective",
          "objective",
          d.objective,
          "text",
          "maxlength=500",
        ) +
        input("Immediate next step", "next", d.next, "text", "maxlength=500"),
      "Save changes",
      (v) =>
        api.commit({
          ...(r ?? make(i, {}, "project-" + names[i].toLowerCase())),
          entry: {
            type: "profile",
            status: v.status,
            objective: v.objective.trim(),
            next: v.next.trim(),
          },
        }),
    );
  }
  function quick(kind) {
    if (p === 4) return edit("Notes", 4);
    if (kind && p >= 0) return edit(kind, p);
    if (p < 0)
      return modal(
        "Choose project",
        names
          .map((n, i) =>
            i === 4 && kind && kind !== "Notes"
              ? ""
              : btn(
                  n,
                  kind
                    ? "edit('" + kind + "'," + i + ")"
                    : "pickKind(" + i + ")",
                  "slab",
                ),
          )
          .join(""),
      );
    pickKind(p);
  }
  function pickKind(i) {
    if (i === 4) return edit("Notes", 4);
    modal(
      "Add to " + names[i],
      "<div class=choices>" +
        [...kinds, ...(i === 0 || i === 5 ? groups[i] : ["Features"])]
          .map((n) =>
            btn(titles[n], "edit('" + n + "'," + i + ")", "slab", "plus"),
          )
          .join("") +
        "</div>",
    );
  }
  function change(id) {
    const x = find(id);
    edit(x.kind, x.p, x);
  }
  function toggle(id) {
    const x = find(id);
    api
      .commit({ ...x.record, completed: !x.record.completed })
      .catch((e) => modal("Save unavailable", "<p>" + esc(e.message) + "</p>"));
  }
  function edit(kind, i, x = {}) {
    const shared = [
        "Tasks",
        "Milestones",
        "Approvals",
        "Creator replies",
        "Deliverables",
        "Interviews",
        "Preparation",
        "Follow-ups",
      ].includes(kind),
      isFeature = kind === "Features",
      isNote = kind === "Notes";
    let body =
      "<p>" +
      names[i] +
      "</p>" +
      input(
        isNote ? "Note title" : "Title",
        "name",
        x.name,
        "text",
        "required maxlength=150",
      );
    if (
      !isNote &&
      !isFeature &&
      !["Links", "Clients", "Creators"].includes(kind)
    )
      body += input("Due date", "due", x.due, "date");
    if (shared)
      body +=
        "<label class=check><input type=checkbox name=urgent " +
        (x.record?.urgent ? "checked" : "") +
        ">Show in Needs You</label><label class=check><input type=checkbox name=completed " +
        (x.record?.completed ? "checked" : "") +
        ">Completed</label>";
    if (kind === "Applications")
      body += select(
        "Application status",
        "state",
        ["Draft", "Applied", "Interviewing", "Offer", "Rejected", "Withdrawn"],
        x.state,
      );
    if (kind === "Links")
      body += input("URL", "url", x.url, "url", "required maxlength=2000");
    if (isFeature)
      body +=
        "<p>References await review. Record each check separately after saving.</p>" +
        checks
          .map((n, j) =>
            input(
              n + " reference",
              "e" + j,
              x["e" + j],
              "text",
              "maxlength=1000",
            ),
          )
          .join("");
    else if (!shared)
      body +=
        "<label>" +
        (isNote ? "Note" : "Details") +
        "<textarea name=body maxlength=4000>" +
        esc(x.body) +
        "</textarea></label>";
    modal(
      (x.id ? "Edit " : "New ") + titles[kind].toLowerCase(),
      body,
      "Save " + titles[kind].toLowerCase(),
      async (v) => {
        if (!v.name.trim()) throw Error("Enter a title.");
        if (isNote)
          return api.commit({
            ...(x.record ?? api.make("note")),
            project: names[i],
            body: v.body.trim() || v.name.trim(),
            type: "Thoughts & ideas",
          });
        if (shared) {
          const task = {
            ...(x.record ?? api.make("task")),
            project: names[i],
            title: v.name.trim(),
            urgent: !!v.urgent,
            completed: !!v.completed,
            due: v.due || undefined,
          };
          if (kind === "Tasks" || x.record) return api.commit(task);
          const meta = make(i, { type: "meta", task: task.id, category: kind });
          return api.commit(task, meta);
        }
        if (isFeature) {
          const stages = checks.map((_, j) => {
            const reference = v["e" + j].trim();
            return {
              reference,
              check:
                x.name === v.name && reference === x["e" + j]
                  ? (x.record?.entry.stages[j].check ?? null)
                  : null,
            };
          });
          return api.commit({
            ...(x.record ?? make(i, {})),
            entry: { type: "feature", name: v.name.trim(), stages },
          });
        }
        if (v.url && !/^https?:\/\//i.test(v.url))
          throw Error("Use an HTTP or HTTPS link.");
        return api.commit({
          ...(x.record ?? make(i, {})),
          entry: {
            type: kind,
            name: v.name.trim(),
            body: v.body.trim(),
            state: v.state ?? "",
            due: v.due ?? "",
            url: v.url ?? "",
          },
        });
      },
    );
  }
  function reviewStage(id, j) {
    const x = find(id),
      record = x.record,
      reference = record.entry.stages[j].reference;
    if (!reference) return;
    modal(
      checks[j],
      "<p>" +
        esc(x.name) +
        " · " +
        esc(reference) +
        "</p><p>Record the check you performed. This records your review and does not execute tests.</p>" +
        select("Outcome", "result", ["Choose outcome", "Passed", "Failed"]) +
        "<label>What did you check?<textarea required name=details maxlength=2000></textarea></label>",
      "Record check",
      (v) => {
        if (!["Passed", "Failed"].includes(v.result) || !v.details.trim())
          throw Error("Choose an outcome and enter what was checked.");
        const stages = record.entry.stages.map((s, k) =>
          k === j
            ? {
                ...s,
                check: {
                  reference,
                  result: v.result,
                  details: v.details.trim(),
                  when: Date.now(),
                },
              }
            : s,
        );
        return api.commit({ ...record, entry: { ...record.entry, stages } });
      },
    );
  }
  function financial() {
    return financialSummary(api.snapshot().records, p >= 0 ? names[p] : "");
  }
  function search() {
    modal(
      "Search projects",
      input("Project or entry", "query", "", "search") +
        "<div id=results></div>",
    );
    document.querySelector("dialog input").oninput = (e) =>
      results(e.target.value);
    results("");
  }
  function results(s) {
    const match = (v) => v.toLowerCase().includes(s.toLowerCase());
    document.querySelector("#results").innerHTML =
      names
        .map((n, i) => (match(n) ? btn(n, "go(" + i + ")", "slab") : ""))
        .join("") +
        rows
          .filter((x) => match(x.name))
          .map((x) => btn(esc(x.name), "change(" + x.id + ")", "slab"))
          .join("") || "No matching records";
  }
  function open(name) {
    const i = names.indexOf(name);
    if (i < 0) return;
    api.dismiss();
    if (location.hash === "#projects") return go(i);
    window.addEventListener("hashchange", () => go(i), { once: true });
    location.hash = "projects";
  }
  function openRecord(id) {
    const r =
      source.find((x) => x.id === id) ??
      api.snapshot().records.find((x) => x.id === id);
    if (!r) return;
    const show = () => {
      go(names.indexOf(r.project), r.entry.type);
      change(index(r.id));
    };
    api.dismiss();
    if (location.hash === "#projects") return show();
    window.addEventListener("hashchange", show, { once: true });
    location.hash = "projects";
  }
  window.projectUI = {
    openRecord,
    open,
    go,
    profile,
    quick,
    pickKind,
    edit,
    change,
    toggle,
    reviewStage,
    search,
  };
  const paint = render;
  render = () => {
    refresh();
    paint();
  };
  return {
    render,
    init: () => {
      p = history.state?.project ?? -1;
      tab = history.state?.projectTab ?? "Portfolio";
    },
  };
}
