import { createMuseSettings } from "./muse-settings.js";
import { plannedWorkout } from "./training-core.js";
import { createMoney } from "./money.js";
import { createProjects } from "./projects.js";
import { createHealth } from "./health.js";
export function mount(api) {
  const host = document.createElement("div");
  host.id = "workspacePage";
  document.body.append(host);
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML =
    '<link rel="stylesheet" href="/planner.css"><link rel="stylesheet" href="/routes.css"><link rel="stylesheet" href="/training.css"><link rel="stylesheet" href="/nutrition.css"><link rel="stylesheet" href="/health.css" media="not all"><link rel="stylesheet" href="/projects.css" media="not all"><link rel="stylesheet" href="/money.css" media="not all"><main></main><button id="sync"></button><div id=notice role=status></div>';
  let route = "",
    lastContent = "",
    db = {},
    source = {},
    tm = {},
    drag,
    filter = 0,
    tab = 0,
    msg,
    allDay = false;
  const ids = new Map();
  function index(record) {
    if (!ids.has(record.id)) ids.set(record.id, ids.size + 1);
    return ids.get(record.id);
  }
  function icons() {
    for (const i of root.querySelectorAll("[data-lucide]")) {
      const n = i.dataset.lucide
        .split("-")
        .map((x) => x[0].toUpperCase() + x.slice(1))
        .join("");
      if (lucide.icons[n]) i.replaceWith(lucide.createElement(lucide.icons[n]));
    }
  }
  const $ = (s) => root.querySelector(s),
    esc = (v) =>
      String(v ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;"),
    ic = (n) => `<i data-lucide="${n}"></i>`,
    btn = (t, fn, c = "", icon = "", label = t) =>
      `<button type=button class="${c}" onclick="plan.${fn}" aria-label="${label}" title="${label}">${icon ? ic(icon) : ""}${t}</button>`,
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
  const phone = matchMedia("(max-width:900px)"),
    tabs = ["Calendar", "Tasks", "Focus", "Brain dump"],
    projects = [
      "No project",
      "Korvio",
      "Zipora",
      "SubmitFarm",
      "CareerRadar",
      "InkLayer",
      "Jobs",
    ],
    filters = ["Inbox", "Today", "Upcoming", "Overdue", "Completed"];
  let date = day(),
    last = date,
    mode = phone.matches ? 0 : 1;
  const active = () => db.tasks.filter((x) => !x.done),
    pending = () => active().filter((x) => !x.due),
    find = (kind, i) => db[kind].find((x) => x.id === +i),
    note = (t) => {
      clearTimeout(msg);
      $("#notice").textContent = t;
      msg = setTimeout(() => ($("#notice").textContent = ""), 3100);
    };
  const heading = (n, t, act = "") =>
      `<div class=between><div class=row><span class=badge>${ic(n)}</span><h2>${t}</h2></div>${act}</div>`,
    empty = (n, t, h = "") =>
      `<div class=empty>${ic(n)}<strong>${t}</strong>${h ? "<br>" + h : ""}</div>`;
  function go(n) {
    tab = n;
    history.replaceState({ ...history.state, plannerTab: n }, "");
    render();
    scrollTo(0, 0);
  }
  function view(i) {
    mode = i;
    allDay = false;
    render();
  }
  phone.onchange = () => {
    mode = phone.matches ? 0 : 1;
    if (route === "planner") render();
  };
  function pick(d) {
    date = d;
    view(0);
  }
  function move(n) {
    date = n
      ? mode === 2
        ? new Date(Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1 + n, 1))
            .toISOString()
            .slice(0, 10)
        : add(date, n * (mode ? 7 : 1))
      : day();
    render();
  }
  function banner() {
    let a = mode === 1 ? start(date) : date,
      b = add(a, 6),
      m = (d) => fmt(d, { month: "short" }),
      title =
        mode === 1
          ? Number(a.slice(-2)) +
            (m(a) !== m(b) ? " " + m(a) : "") +
            " – " +
            Number(b.slice(-2)) +
            " " +
            fmt(b, { month: "long" })
          : fmt(
              a,
              mode === 2
                ? { month: "long" }
                : {
                    weekday: "long",
                    day: "numeric",
                    month: phone.matches ? "short" : "long",
                  },
            );
    return `<section class=land><div class=eyebrow>${ic("calendar-days")} ${["Day", "Week", "Month"][mode]} view · ${a.slice(0, 4)}${phone.matches ? " · IST" : ""}</div><h2>${title}</h2><div class=row>${round("chevron-left", "move(-1)", "Previous") + btn("Today", "move(0)") + round("chevron-right", "move(1)", "Next")}</div></section>`;
  }
  function render(keep = false) {
    if (route !== "planner") return;
    let sc = $(".viewport")?.scrollTop,
      draft = $("#thought")?.value;
    $("main").innerHTML =
      `<header><h1>Planner</h1><div class=tabs>${tabs.map((t, i) => btn(t, "go(" + i + ")", tab === i ? "active" : "")).join("")}</div><div class=sub>${ic("calendar-days")} ${fmt(day(), { weekday: "short", day: "numeric", month: "short" })}</div>${btn(["Add block", "Add task", "Timer setup", "New note"][tab], ["block()", "task()", "setup()", "editNote()"][tab], "primary", tab === 2 ? "sliders-horizontal" : "plus")}</header>` +
      [calendar, taskPage, focusPage, brain][tab]();
    icons();
    if (draft && $("#thought")) $("#thought").value = draft;
    if (allDay && $(".viewport")) $(".viewport").style.height = "auto";
    if ($(".viewport"))
      $(".viewport").scrollTop =
        keep && sc != null
          ? sc
          : allDay
            ? 0
            : Math.max(0, (includesToday() ? mins() / 60 - 1.25 : 8) * 62);
    tick();
  }
  function includesToday() {
    return mode === 1 ? start(date) === start(day()) : date === day();
  }
  function occurs(x, d) {
    return x.date === d;
  }
  const events = (d) =>
      db.blocks
        .filter((x) => occurs(x, d))
        .sort((a, b) => a.time.localeCompare(b.time)),
    dead = (d) => [
      ...active().filter((x) => x.due === d),
      ...source.records
        .filter(
          (x) =>
            x.kind === "project" &&
            x.entry.due === d &&
            !["Rejected", "Withdrawn", "Offer"].includes(x.entry.state),
        )
        .map((x) => ({ name: x.entry.name, id: "external", record: x })),
    ],
    minutes = (t) => +t.slice(0, 2) * 60 + +t.slice(-2);
  function due(d) {
    const workout = plannedWorkout(source.records, d);
    return (
      (workout
        ? btn(
            esc(workout.name),
            "training()",
            "due",
            "",
            workout.rest ? "Rest day" : "Planned workout",
          )
        : "") +
      dead(d)
        .map((x) =>
          btn(
            esc(x.name),
            x.id === "external"
              ? "external('" + x.record.id + "')"
              : "task(" + x.id + ")",
            "due",
            "",
            "Deadline · " + esc(x.name),
          ),
        )
        .join("")
    );
  }
  function entries(d, monthView = false) {
    let data = events(d);
    return data
      .map((x) => {
        let a = minutes(x.time),
          dur = minutes(x.end) - a,
          peers = data.filter((y) => y.time < x.end && y.end > x.time),
          w = 100 / peers.length;
        return `<button class="${monthView ? "due" : "event"}" data-kind="${x.kind}" draggable=true ondragstart="plan.drag=[${x.id},'${d}']" onclick="plan.block(${x.id},'${d}')" title="${esc(x.name)} · ${x.time}–${x.end}" style="${monthView ? "" : `top:${(a * 62) / 60}px;height:${Math.max(14, (dur * 62) / 60 - 1)}px;width:${w}%;left:${peers.indexOf(x) * w}%`}">${esc(x.name)}${monthView || dur < 38 ? "" : "<small>" + x.time + " – " + x.end + "</small>"}</button>`;
      })
      .join("");
  }
  function calGrid() {
    let wd = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      first = start(month(date)),
      cls = (d) =>
        (d === day() ? " current" : "") + (d === date ? " picked" : "");
    if (mode === 2)
      return (
        "<div class=month>" +
        wd.map((x) => "<div class=zone>" + x + "</div>").join("") +
        arr(add(first, 35).slice(0, 7) === date.slice(0, 7) ? 42 : 35, (i) => {
          let d = add(first, i);
          return `<div class="${cls(d)} ${d.slice(0, 7) === date.slice(0, 7) ? "" : "faint"}" ondragover="event.preventDefault()" ondrop="plan.dropOn('${d}')"><button onclick="plan.pick('${d}')"><b>${+d.slice(-2)}</b></button>${due(d) + entries(d, true)}</div>`;
        }) +
        "</div>"
      );
    let days = mode ? 7 : 1,
      dates = Array.from({ length: days }, (_, i) =>
        mode ? add(start(date), i) : date,
      );
    return `<div style="--days:${days}"><div class="dates line"><div class=zone>${ic("globe")} IST</div>${arr(
      7,
      (i) => {
        let d = add(start(date), i);
        return `<button class="${cls(d)}" onclick="plan.pick('${d}')"><span>${wd[i]}</span><b>${+d.slice(-2)}</b></button>`;
      },
    )}</div>
 ${dates.some((d) => dead(d).length) ? `<div class="deadlines line ${mode ? "" : "single"}"><div class=zone>Due</div>${dates.map((d) => "<div>" + due(d) + "</div>").join("")}</div>` : ""}
 ${!mode ? `<div class="onlyday line"><span class=sub>${events(date).length ? "Scheduled blocks" : "No blocks scheduled"}</span>${btn("Add block", "block()", "text", "plus")}</div>` : ""}
 <div class="viewport line" tabindex="0" aria-label="24 hour schedule"><div class="daygrid ${mode ? "" : "single"}">
 <div class=hours>${arr(24, (i) => "<div>" + num(i) + ":00</div>")}</div>
 ${dates.map((d) => `<div class="column${cls(d)}">${arr(24, (i) => `<button class=slot onclick="plan.block(0,'${d}',${i})" aria-label="Schedule ${d} ${num(i)}:00" ondragover="event.preventDefault()" ondrop="plan.dropOn('${d}',${i})"></button>`)}${entries(d)}${d === day() ? "<div class=now></div>" : ""}</div>`).join("")}${includesToday() ? "<div class=clock></div>" : ""}</div></div></div>`;
  }
  function calendar() {
    return (
      banner() +
      `<div class=workspace><section class="calendar box"><div class=between><div class=row><span class=badge>${ic("calendar-range")}</span><h2>${["Day", "Week", "Month"][mode]} schedule</h2></div><div class=seg>${["Day", "Week", "Month"].map((t, i) => btn(t, "view(" + i + ")", i === mode ? "active" : "")).join("")}</div></div>
 ${calGrid()}<div class="foot between line"><div class=row>${ic("cloud-off")} Google Calendar <span class=status>· Disconnected</span></div>${mode === 2 ? "" : btn(allDay ? "Compact view" : "Full day", "toggleDay()", "text", allDay ? "clock" : "expand")}</div></section>
 <aside><section class="box inbox">${heading("inbox", "Task inbox", btn("View all", "go(1)", "text", "arrow-up-right"))}${pending().length ? pending().slice(0, 3).map(taskRow).join("") : empty("list-checks", "Inbox is clear", "Tasks without a due date appear here.")}${btn("Add a task", "task()", "slab", "plus")}</section>${priorities() + focusCard()}<section class="box notes">${heading("notebook-pen", "Brain dump", round("arrow-up-right", "go(3)", "Open notes"))}${capture()}</section></aside></div>`
    );
  }
  function toggleDay() {
    allDay = !allDay;
    $(".viewport").style.height = allDay ? "auto" : "";
    $(".viewport").scrollTop = allDay
      ? 0
      : Math.max(0, (mins() / 60 - 1.25) * 62);
    $(".foot button").outerHTML = btn(
      allDay ? "Compact view" : "Full day",
      "toggleDay()",
      "text",
      allDay ? "minimize" : "expand",
    );
    icons();
  }
  function dropOn(d, h) {
    if (!drag) return;
    let [i] = drag,
      x = find("blocks", i);
    drag = null;
    if (!x) return;
    let a = h == null ? minutes(x.time) : h * 60,
      b = a + minutes(x.end) - minutes(x.time);
    if (b >= 1440) return note("Choose an earlier slot for this duration.");

    api
      .commit({ ...x.record, day: d, start: a, finish: b })
      .catch((e) => note(e.message));
  }
  function taskRow(x) {
    return (
      `<div class="item ${x.done ? "completed" : ""}">${round(x.done ? "circle-check" : "circle", "complete(" + x.id + ")", x.done ? "Reopen task" : "Complete task")}<button class=copy onclick="plan.task(${x.id})">${esc(x.name)}<small>${esc([x.due, x.project === "No project" ? "" : x.project, x.priority === "Normal" ? "" : x.priority].filter(Boolean).join(" · "))}</small></button>${tab === 1 ? round("timer", "focusTask(" + x.id + ")", "Focus on task") : ""}</div>` +
      (tab === 1 && x.subs
        ? x.subs
            .split("\n")
            .map((s, j) =>
              btn(
                esc(s),
                "sub(" + x.id + "," + j + ")",
                "text",
                x.checked?.[j] ? "check-square" : "square",
              ),
            )
            .join("")
        : "")
    );
  }
  function taskPage() {
    let data = db.tasks
      .filter((x) =>
        filter === 4
          ? x.done
          : !x.done &&
            [!x.due, x.due === day(), x.due > day(), x.due && x.due < day()][
              filter
            ],
      )
      .sort((a, b) => a.due.localeCompare(b.due));
    return `<div class="workspace taskview"><section class="panel box">${heading("list-checks", "Tasks")}<div class=filter>${filters.map((n, j) => btn(n, "setFilter(" + j + ")", filter === j ? "active" : "")).join("")}</div>${data.map(taskRow).join("") || empty("inbox", ["Inbox is clear", "No tasks due today", "No upcoming tasks", "No overdue tasks", "No completed tasks"][filter], filter ? "" : "Tasks without a due date appear here.")}</section><aside>${priorities() + focusCard()}<section class="box notes">${heading("notebook-pen", "Brain dump", round("arrow-up-right", "go(3)", "Open notes"))}${capture()}</section></aside></div>`;
  }
  function capture() {
    return `<div class=capture><textarea id=thought maxlength=4000 rows=2 placeholder="Jot down a thought…" aria-label="Quick note" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();plan.captureNow()}"></textarea>${btn("", "captureNow()", "primary round", "arrow-up", "Save note")}</div>`;
  }
  function focusCard(big = false) {
    return `<section class="box focus ${big ? "large" : ""}"><div>${heading("timer", tm.mode + " timer", round("sliders-horizontal", "setup()", "Timer settings"))}<span class=time></span><div class=between>${btn(tm.end ? "Pause" : tm.remaining ? "Resume" : tm.mode === "Break" ? "Start break" : "Start focus", "run()", "primary", tm.end ? "pause" : "play")}${tm.end || tm.remaining ? btn("Stop", "finish()", "soft", "square") : btn(esc(find("tasks", tm.task)?.name || "Select task"), "setup()", "sub", "list")}</div></div></section>`;
  }
  const duration = (s) => Math.floor(s / 60) + "m " + (s % 60) + "s";
  function focusPage() {
    let sums = {};
    for (let x of db.logs)
      if (x.project && x.project !== "No project")
        sums[x.project] = (sums[x.project] || 0) + x.seconds;
    return (
      "<div class=compact>" +
      focusCard(true) +
      '<section class="box panel">' +
      heading("history", "Focus history") +
      Object.entries(sums)
        .map(([p, s]) => "<p>" + esc(p) + " · " + duration(s) + "</p>")
        .join("") +
      (db.logs
        .map(
          (x) =>
            "<div class=item>" +
            esc(x.date + " · " + x.name + " · " + duration(x.seconds)) +
            "</div>",
        )
        .join("") ||
        empty(
          "timer",
          "No focus sessions recorded",
          "Project totals will appear here.",
        )) +
      "</section></div>"
    );
  }

  function priorities() {
    return (
      '<section class="box inbox">' +
      heading("list-ordered", "Top three") +
      source.dayList.slots
        .map((id, i) => {
          const x = db.tasks.find((t) => t.record.id === id);
          return x
            ? taskRow(x)
            : btn(
                "Choose priority " + (i + 1),
                "priority(" + i + ")",
                "text",
                "plus",
              );
        })
        .join("") +
      "</section>"
    );
  }
  function task(i, from) {
    const n = find("notes", from)?.record;
    const existing = n
      ? source.tasks.find((t) => t.id === api.conversionId(n.id))
      : find("tasks", i)?.record;
    api.taskEditor(existing, undefined, undefined, existing ? null : n);
  }
  function complete(i) {
    const t = find("tasks", i).record;
    api.commit({ ...t, completed: !t.completed }).catch((e) => note(e.message));
  }
  function block(i, d = date, h) {
    api.block(find("blocks", i)?.record, d, h);
  }
  function brain() {
    return (
      '<div class=compact><section class="panel box notes">' +
      heading("notebook-pen", "Brain dump") +
      capture() +
      (db.notes
        .map((x) => {
          const n = x.record,
            linked = source.tasks.some((t) => t.id === api.conversionId(n.id));
          return (
            '<div class=item><button class="copy entry" onclick="plan.editNote(' +
            x.id +
            ')">' +
            esc(n.body) +
            "<small>" +
            esc([n.day, n.type, n.project].filter(Boolean).join(" · ")) +
            "</small></button>" +
            btn(
              linked ? "View task" : "Make task",
              "task(0," + x.id + ")",
              "text",
              "list-plus",
            ) +
            "</div>"
          );
        })
        .join("") || empty("notebook", "No notes yet")) +
      "</section></div>"
    );
  }
  let capturing = false;
  async function captureNow() {
    const field = $("#thought"),
      body = field.value.trim();
    if (capturing || !body) return;
    capturing = true;
    field.value = "";
    try {
      await api.commit({
        ...api.make("note"),
        body,
        type: "Thoughts & ideas",
        project: "",
      });
      note("Note saved");
    } catch (e) {
      field.value = body;
      note(e.message);
    } finally {
      capturing = false;
    }
  }
  let durationMin = 25,
    linked = null,
    current,
    sequence = 0,
    busy = false;
  function setup(i) {
    if (current) return note("Stop the timer before changing the duration.");
    const selected = find("tasks", i)?.record.id ?? linked;
    api.modal(
      "Timer setup",
      '<label>Focus · minutes<input type=number name=duration required min=1 max=240 value="' +
        durationMin +
        '"></label><label>Task<select name=task><option value="">No task selected</option>' +
        active()
          .map(
            (t) =>
              '<option value="' +
              t.record.id +
              '" ' +
              (t.record.id === selected ? "selected" : "") +
              ">" +
              esc(t.name) +
              "</option>",
          )
          .join("") +
        "</select></label>",
      "Apply",
      (v) => {
        durationMin = Number(v.duration);
        linked = v.task || null;
        projectRecords();
        render(true);
      },
    );
  }
  async function timer(action) {
    if (busy) return;
    busy = true;
    try {
      const now = Date.now();
      let row = current;
      if (!row) {
        if (action === "stop") return;
        row = {
          ...api.make("focus"),
          id: "focus-" + (sequence + 1),
          task: linked,
          duration: durationMin,
          remaining: durationMin * 60000,
        };
      }
      const remaining = row.end
        ? Math.max(0, Math.min(row.duration * 60000, row.end - now))
        : row.remaining;
      const phase =
        action === "stop" || !remaining
          ? "finished"
          : row.end
            ? "paused"
            : "running";
      await api.commit({
        ...row,
        phase,
        end: phase === "running" ? now + remaining : 0,
        remaining: phase === "running" ? 0 : remaining,
      });
    } catch (e) {
      note(e.message);
    } finally {
      busy = false;
    }
  }
  function projectRecords() {
    const mapped = (x) => ({ id: index(x), record: x });
    db.tasks = source.tasks.map((t) => ({
      ...mapped(t),
      done: t.completed,
      name: t.title,
      priority: t.urgent ? "Urgent" : "Normal",
      due: t.due || "",
      project: t.project,
    }));
    db.blocks = source.blocks.map((b) => ({
      ...mapped(b),
      date: b.day,
      time: hm(b.start),
      end: hm(b.finish),
      name: b.name,
      kind: "Personal",
    }));
    db.notes = source.records.filter((n) => n.kind === "note").map(mapped);
    const history = source.records
      .filter((f) => f.kind === "focus")
      .sort((a, b) => Number(b.id.slice(6)) - Number(a.id.slice(6)));
    const newest = history[0];
    sequence = newest ? Number(newest.id.slice(6)) : 0;
    current =
      newest &&
      (newest.phase === "paused" ||
        (newest.phase === "running" && newest.end > Date.now()))
        ? newest
        : null;
    tm = {
      mode: "Focus",
      end: current?.end,
      remaining: current?.remaining,
      task: db.tasks.find(
        (t) => t.record.id === (current ? current.task : linked),
      )?.id,
    };
    db.logs = history
      .filter((x) => x !== current)
      .map((f) => {
        const t = source.tasks.find((t) => t.id === f.task);
        return {
          date: f.day,
          name: t?.title || "Focus",
          project: t?.project,
          seconds: Math.floor((f.duration * 60000 - f.remaining) / 1000),
        };
      });
  }
  function tick() {
    if (route !== "planner") return;
    if (current?.end && current.end <= Date.now()) {
      projectRecords();
      render(true);
      return;
    }
    if (day() !== last) {
      if (date === last) date = day();
      last = day();
      render();
      return;
    }
    if ($(".clock") && $(".now")) {
      root
        .querySelectorAll(".hours div")
        .forEach(
          (x, j) =>
            (x.style.visibility =
              Math.abs((mins() * 62) / 60 - (j * 62 + 13)) < 20
                ? "hidden"
                : "visible"),
        );
      $(".clock").textContent = hm(mins());
      $(".clock").style.top = $(".now").style.top = (mins() * 62) / 60 + "px";
    }
    const s = Math.ceil(
      (tm.end
        ? Math.max(0, tm.end - Date.now())
        : tm.remaining || durationMin * 60000) / 1000,
    );
    if ($(".time"))
      $(".time").textContent = num(Math.floor(s / 60)) + ":" + num(s % 60);
  }
  setInterval(tick, 1000);
  window.plan = {
    training: () => {
      history.replaceState({ ...history.state, healthTab: 2 }, "");
      location.hash = "health";
    },
    external: (id) => window.projectUI.openRecord(id),
    go,
    move,
    pick,
    view,
    toggleDay,
    task,
    block,
    complete,
    setup,
    captureNow,
    dropOn,
    set drag(x) {
      drag = x;
    },
    priority: api.pick,
    setFilter(i) {
      filter = i;
      render();
    },
    focusTask(i) {
      go(2);
      setup(i);
    },
    editNote(i) {
      api.noteEditor(find("notes", i)?.record);
    },
    run: () => timer("toggle"),
    finish: () => timer("stop"),
  };
  function panel(icon, title, body) {
    return (
      '<section class="box panel">' + heading(icon, title) + body + "</section>"
    );
  }
  const row = (name, value) =>
    '<div class="item between"><span>' +
    esc(name) +
    "</span><strong>" +
    esc(value) +
    "</strong></div>";
  const museSettings = createMuseSettings(api.modal);
  function settings() {
    const providers = [
      ["heart-pulse", "Apple Health"],
      ["utensils", "Nutrition sync"],
      ["calendar-days", "Google Calendar"],
      ["mail", "Personal Gmail"],
      ["briefcase", "Korvio Gmail"],
      ["credit-card", "Dodo Payments · Zipora"],
    ];
    return (
      '<div class="settingsGrid"><div>' +
      panel(
        "bot",
        "Muse assistant",
        "<div id=museMount></div>" +
          btn(
            "Review training requests",
            "trainingConfirmations()",
            "soft",
            "list-checks",
          ),
      ) +
      "</div><div class=settingsStack>" +
      panel(
        "plug",
        "External connections",
        "<p>Connections in Muse don’t automatically sync to Life OS.</p>" +
          providers
            .map(
              ([icon, name]) =>
                "<div class=provider>" +
                ic(icon) +
                "<span>" +
                name +
                "</span><small>Not implemented</small></div>",
            )
            .join(""),
      ) +
      panel(
        "sliders-horizontal",
        "Personal preferences",
        row("Time zone", "Asia/Kolkata") +
          '<div class="between"><span>Daily water target · <strong id=waterGoal></strong></span>' +
          btn(
            "Edit",
            "editTarget()",
            "soft",
            "pencil",
            "Edit daily water target",
          ) +
          "</div>",
      ) +
      "</div>" +
      panel(
        "database",
        "Data and synchronization",
        "<p>Tasks, notes, plans, health, projects and finances share one private database.</p><div id=dbStatus role=status></div><p id=lastSync></p>" +
          '<button class=soft id=checkSync onclick="plan.retry(this)">' +
          ic("refresh-cw") +
          "Check sync</button>",
      ) +
      panel(
        "shield-check",
        "Security and browser access",
        "<p>Trusted browser access renews automatically.</p>" +
          btn("Remove browser access", "revoke()", "danger", "shield-off"),
      ) +
      "</div>"
    );
  }
  window.plan.editTarget = () => health.logIt(14);
  window.plan.trainingConfirmations = async () => {
    try {
      const r = await fetch("/api/training/confirmations", {
        cache: "no-store",
      });
      if (!r.ok) throw Error("Reconnect to review confirmations.");
      const { items } = await r.json();
      api.modal(
        "Assistant training requests",
        items.length
          ? items
              .map(
                (x) =>
                  `<div><p>${esc(x.action)} · Expires ${new Date(x.expires_ms).toLocaleTimeString()}</p><p>${Object.entries(
                    JSON.parse(x.proposal),
                  )
                    .filter(
                      ([k]) =>
                        ![
                          "action",
                          "confirm",
                          "id",
                          "setId",
                          "slotId",
                        ].includes(k),
                    )
                    .map(
                      ([k, v]) =>
                        esc(k) +
                        ": " +
                        esc(
                          typeof v === "object"
                            ? Object.entries(v ?? {})
                                .map(([key, value]) => key + " " + value)
                                .join(", ")
                            : v,
                        ),
                    )
                    .join(
                      " · ",
                    )}</p><button type=button data-approval="${x.id}" data-yes=1>Approve</button><button type=button data-approval="${x.id}" data-yes=0>Deny</button></div>`,
              )
              .join("")
          : "<p>No pending training requests. Training access is not enabled by the permanent connection.</p>",
      );
      document.querySelector("dialog form").onclick = async (e) => {
        const b = e.target.closest("[data-approval]");
        if (!b) return;
        b.disabled = true;
        try {
          const res = await fetch("/api/training/confirmations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: b.dataset.approval,
              approve: b.dataset.yes === "1",
            }),
          });
          if (!res.ok) throw Error();
          await window.plan.trainingConfirmations();
        } catch {
          document.querySelector("dialog #err").textContent =
            "Could not confirm. Reopen requests to check status.";
        } finally {
          b.disabled = false;
        }
      };
    } catch (e) {
      api.modal("Review unavailable", "<p>" + esc(e.message) + "</p>");
    }
  };
  window.plan.retry = async (button) => {
    button.disabled = true;
    const label = button.innerHTML;
    button.textContent = "Checking…";
    try {
      await api.retry();
    } finally {
      button.innerHTML = label;
      button.lastChild.textContent = /conflict/i.test(source.status)
        ? "Review conflict"
        : "Check sync";
      button.disabled = false;
    }
  };
  window.plan.revoke = () =>
    api.modal(
      "Remove browser access?",
      "<p>Sync stops on this browser until you approve it again. Local records and queued edits stay on this device. Other browsers keep access.</p>",
      "Remove access",
      api.revoke,
    );
  function portfolio() {
    const card = (name, i) => {
      const tasks = db.tasks.filter((x) => x.project === name && !x.done),
        due = tasks
          .map((t) => t.due)
          .filter(Boolean)
          .sort()[0];
      return (
        '<article class="box project"><div class=scene ' +
        (i < 4 ? 'style="background-image:url(/' + i + '.svg)"' : "") +
        "><h2>" +
        name +
        "</h2><p>" +
        (i === 4 ? "Undecided" : "Status not set") +
        "</p></div><div class=details>" +
        row("Open tasks", tasks.length || "None recorded") +
        row("Next deadline", due || "Not set") +
        tasks.map(taskRow).join("") +
        "</div></article>"
      );
    };
    return (
      "<p class=intro>Linked tasks from Planner · Project workspaces coming next</p><div class=portfolio><div class=tiles>" +
      projects.slice(1, 5).map(card).join("") +
      "</div><aside>" +
      panel(
        "calendar-clock",
        "Deadlines",
        db.tasks
          .filter((t) => t.project && t.due && !t.done)
          .sort((a, b) => a.due.localeCompare(b.due))
          .map(taskRow)
          .join("") || empty("calendar-days", "No deadlines set"),
      ) +
      card("InkLayer", 4) +
      card("Jobs", 5) +
      "</aside></div>"
    );
  }
  let hidden = true;
  function money() {
    return (
      '<div class="between intro"><span>' +
      fmt(day(), { month: "long", year: "numeric" }) +
      " · Financial tracking coming next</span>" +
      btn(
        hidden ? "Show amounts" : "Hide amounts",
        "conceal()",
        "soft",
        hidden ? "eye" : "eye-off",
      ) +
      '</div><div class=portfolio><aside><section class="box project"><div class=coast><div class=eyebrow>Net cash flow</div><h1>—</h1>No transactions recorded here</div><div class=details>' +
      row("Monthly income", "—") +
      row("Monthly expenses", "—") +
      "</div></section>" +
      panel(
        "arrow-left-right",
        "Pending payments",
        row("Incoming", "Unavailable") + row("Outgoing", "Unavailable"),
      ) +
      panel("receipt", "Transactions", empty("wallet", "Ledger coming next")) +
      "</aside><aside>" +
      panel(
        "landmark",
        "Loans",
        "<p>Canara Bank education loan · User reported</p>" +
          row("Outstanding", hidden ? "••••" : "Not provided") +
          row("Next installment", hidden ? "••••" : "Not provided") +
          row("Due", "Not provided") +
          "<p>Second loan · Details not provided</p>",
      ) +
      panel("repeat", "Subscriptions", "<p>Tracking coming next</p>") +
      panel(
        "layers",
        "Project revenue",
        "<p>Dodo Payments · Disconnected</p>",
      ) +
      "</aside></div>"
    );
  }
  window.plan.conceal = () => {
    hidden = !hidden;
    other();
  };
  const moneySpace = createMoney(api, root, icons);
  const health = createHealth(api, root, icons);
  const projectSpace = createProjects(api, root, icons);
  function other() {
    if (route === "health") return health.render();
    if (route === "money") return moneySpace.render();
    if (route === "projects") return projectSpace.render();
    $("main").innerHTML =
      "<header><h1>" +
      document.title.split(" · ")[0] +
      "</h1></header>" +
      { settings, money, projects: portfolio }[route]();
    icons();
    if (route === "settings") {
      $("#museMount").replaceWith(museSettings.node);
      museSettings.load();
    }
  }
  const names = ["Today", "Health", "Planner", "Projects", "Money", "Settings"];
  const destinations = names.map((n) => n.toLowerCase());
  const main = document.querySelector("body>main");
  const links = [...document.querySelectorAll("nav .links span")];
  links.forEach((el, i) => {
    const a = document.createElement("a");
    a.href = "#" + destinations[i];
    a.setAttribute("aria-label", names[i]);
    a.title = names[i];
    el.replaceWith(a);
    a.append(el);
  });
  root.querySelector("link").addEventListener("load", () => {
    if (route === "planner") render();
  });
  const nav = document.querySelector("nav");
  const settingsLink = nav.querySelector("a[aria-label=Settings]");
  settingsLink.href = "#settings";
  settingsLink.title = "Settings";
  settingsLink.insertAdjacentHTML("beforeend", "<small>Settings</small>");
  document.querySelector(".mobilehead a").href = "#settings";
  const bell = nav.querySelector("span:nth-last-of-type(2)");
  bell.role = "button";
  bell.tabIndex = 0;
  bell.setAttribute("aria-label", "Overdue tasks");
  bell.onclick = () => {
    if (route !== "planner") {
      location.hash = "planner";
      change();
    }
    filter = 3;
    go(1);
  };
  bell.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      bell.click();
    }
  };
  function change() {
    const requested = (
      location.hash.slice(1) || location.pathname.split("/")[1]
    ).toLowerCase();
    const next = destinations.includes(requested) ? requested : "today";
    if (next === route) return;
    if (route === "settings") museSettings.leave();
    route = next;
    $("main").classList.remove("inspecting");
    for (const link of root.querySelectorAll("link")) {
      const file = link.getAttribute("href");
      link.media =
        file === "/training.css" || file === "/nutrition.css"
          ? "all"
          : file === "/money.css"
            ? route === "money"
              ? "all"
              : "not all"
            : file === "/health.css"
              ? route === "health"
                ? "all"
                : "not all"
              : file === "/projects.css"
                ? route === "projects"
                  ? "all"
                  : "not all"
                : route === "health"
                  ? "not all"
                  : "all";
    }
    if (route === "money") moneySpace.init();
    if (route === "health") health.init();
    if (route === "projects") projectSpace.init();
    hidden = true;
    lastContent = "";
    document.title = names[destinations.indexOf(route)] + " · Life OS";
    for (const a of nav.querySelectorAll("a")) {
      if (a.hash === "#" + route) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    main.inert = route !== "today";
    main.style.setProperty(
      "display",
      route === "today" ? "" : "none",
      "important",
    );
    host.hidden = route === "today";
    if (route === "planner") {
      tab = history.state?.plannerTab ?? 0;
      filter = 0;
      date = day();
      mode = phone.matches ? 0 : 1;
      allDay = false;
    }
    if (route === "today") $("main").replaceChildren();
    update();
    scrollTo(0, 0);
  }
  function update() {
    source = api.snapshot();
    if (route === "today" || !source.dayList) return;
    const content = day() + JSON.stringify(source.records);
    if (lastContent !== content) {
      lastContent = content;
      projectRecords();
      if (route === "planner") render(true);
      else if (route !== "settings" || !$("#museSettings")) other();
    }
    $("#sync").textContent = source.status;
    $("#sync").onclick = api.retry;
    $("#sync").disabled = !/conflict|failed|unavailable/i.test(source.status);
    $("#sync").classList.toggle("attention", !$("#sync").disabled);
    $("#sync").hidden = route === "settings";
    if (route === "settings" && $("#dbStatus")) {
      $("#dbStatus").textContent = source.status.startsWith("Synced · ")
        ? "Synced"
        : source.status;
      $("#lastSync").textContent = source.lastSync
        ? "Last sync · " + new Date(source.lastSync).toLocaleString()
        : source.hosted
          ? "No confirmed sync this session"
          : "Local mode";
      if (!$("#checkSync").disabled)
        $("#checkSync").lastChild.textContent = /conflict/i.test(source.status)
          ? "Review conflict"
          : "Check sync";
      $("#waterGoal").textContent = source.target / 1000 + " L";
    }
  }
  window.addEventListener("life-privacy", () => {
    lastContent = "";
    update();
  });
  window.addEventListener("hashchange", change);
  window.addEventListener("pageshow", change);
  change();
  return update;
}
