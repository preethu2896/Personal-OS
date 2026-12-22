import { openJournal } from "./store.js";

const $ = (s) => document.querySelector(s),
  ico = (n) => '<i data-lucide="' + n + '"></i>',
  icons = (s) => s.replace(/@([a-z0-9-]+)/g, (_, n) => ico(n));
$(".links").innerHTML = ["Today", "Health", "Planner", "Projects", "Money"]
  .map(
    (n, i) =>
      "<span>@" +
      ["house", "heart-pulse", "calendar-days", "layers", "wallet"][i] +
      "<small>" +
      n +
      "</small></span>",
  )
  .join("");
const cards = [
  [
    "Water",
    "droplet",
    "218dde",
    "e1f3ff",
    "106199",
    "— <small>/ 2.5 L target</small>",
    "",
  ],
  [
    "Sleep",
    "moon-star",
    "8059df",
    "eee8ff",
    "603eac",
    "No sleep logged",
    "View sleep",
  ],
  [
    "Steps",
    "footprints",
    "0e997a",
    "dbf6e9",
    "106b57",
    "Unavailable",
    "Never synced",
  ],
  [
    "Nutrition",
    "utensils",
    "e79415",
    "fff1cd",
    "895208",
    "— <small>kcal</small> &nbsp; — <small>g protein</small>",
    "No meals logged",
  ],
  [
    "Skincare",
    "sparkles",
    "eb6085",
    "ffe5ec",
    "ac365b",
    "AM & PM <small>· Not set</small>",
    "No routine yet",
  ],
];
$(".health").innerHTML = cards
  .map(
    ([n, i, t, b, c, v, l], j) =>
      '<div class=card style="--t:#' +
      t +
      ";--bg:#" +
      b +
      ";--ink:#" +
      c +
      '"><div class=chip>@' +
      i +
      " " +
      n +
      (j
        ? "<span class=end>@arrow-up-right</span>"
        : '<button class=end onclick="sheet(2)">@plus 250 ml</button>') +
      "</div><div class=value>" +
      v +
      "</div>" +
      (j
        ? "<div class=link>" + l + "</div>"
        : "<div class=glasses>" +
          '<svg viewBox="0 0 20 24"><path d="M2 3H18L16 20Q16 22 14 22H6Q4 22 4 20Z" fill="#ffffffac" stroke="#348bca" stroke-width="1.4"/><path d="M5 17H15L14.5 20H5.5Z" fill="#dceefa"/></svg>'.repeat(
            10,
          ) +
          "</div>") +
      "</div>",
  )
  .join("");
$(".accounts").innerHTML = ["Korvio", "Personal"]
  .map(
    (n) =>
      "<div class=account><div class=row>" +
      n +
      " <small>Disconnected</small></div><div class=row><span><i></i>High priority &nbsp; —</span><span><i></i>Low priority &nbsp; —</span></div></div>",
  )
  .join("");
{
  let box = document.createElement("div");
  box.className = "more";
  box.append(...[...document.querySelectorAll(".card")].slice(1));
  $("main").append(box);
}
const all = (s) => [...document.querySelectorAll(s)],
  pad = (x) => ("0" + x).slice(-2),
  fmt = (t) => pad(Math.floor(t / 60)) + ":" + pad(t % 60),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
const india = () => new Date(Date.now() + 19800000),
  month = (d) =>
    d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
let offset = 0,
  full = false,
  blocks = [],
  water = 0,
  dialog = $("dialog");
const sheets = window.installSheets(dialog);
function layout() {
  if (innerWidth <= 760) {
    $("nav").append($(".fab"));
    $(".health").after($(".more"));
  } else {
    $("main").append($(".fab"));
    $(".health").append(...all(".more .card"));
    $(".more").remove();
  }
}
for (let e of [$("nav"), $("main")]) e.innerHTML = icons(e.innerHTML);
lucide.createIcons();
layout();
matchMedia("(max-width:760px)").onchange = () => {
  if (!$(".more")) {
    let m = document.createElement("div");
    m.className = "more";
    m.append(...all(".health .card").slice(1));
    $("main").append(m);
  }
  layout();
};
$(".timeline .sub").outerHTML =
  "<div class=controlbar></div><div class=key><span>Elapsed on dial</span><span>Scheduled</span></div>";
$(".bottom").innerHTML = icons("@calendar-off Google Calendar · Disconnected");
$("nav .primary").onclick = () => sheet(0);
$(".tools button").onclick = () => {
  offset = 0;
  render();
  sheet(3);
};
$(".timeline button").onclick = () => sheet(3);
$(".priority .head .end").onclick = () => taskList();
$(".notes .head .end").onclick = () => noteList();
$(".clock").onclick = () => {
  offset = 0;
  render();
  $(".timeline").scrollIntoView();
};
$(".clock").style.cursor = "pointer";
all(".card").forEach((c, i) => {
  c.onclick = () => sheet([2, 5, 6, 7, 8][i]);
  c.tabIndex = 0;
  c.role = "button";
  c.onkeydown = (e) => {
    if (e.target === c && e.key === "Enter") c.click();
  };
});
function updateWater() {
  let v = $(".card .value");
  v.innerHTML =
    (water ? water + " ml" : "—") + " <small>/ 2.5 L target</small>";
  v.classList.toggle("logged", water > 0);
  all(".glasses svg").forEach((s, i) =>
    s.classList.toggle("filled", i < Math.floor(water / 250)),
  );
}
$(".glasses").onclick = (e) => {
  e.stopPropagation();
  sheet(2);
};
function render(t = india()) {
  renderBase(t);
  lucide.createIcons();
}
function renderBase(t) {
  let h = t.getUTCHours(),
    m = t.getUTCMinutes(),
    mins = h * 60 + m,
    f = mins / 60;
  let day = new Date(t.getTime() + offset * 86400000),
    id = day.toISOString().slice(0, 10),
    today = t.toISOString().slice(0, 10);
  let current = blocks.filter((b) => b.day === today),
    active = current.find((b) => b.start <= mins && mins < b.finish),
    next = current.find((b) => b.start > mins);
  $("#date").textContent = t.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  $("#period").textContent =
    h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
  $(".time").innerHTML =
    (h % 12 || 12) +
    ":" +
    pad(m) +
    " <small>" +
    (h < 12 ? "AM" : "PM") +
    "</small>";
  $(".face b").textContent = active?.name || "Unscheduled";
  $(".face label").textContent =
    "Next · " + (next ? fmt(next.start) + " " + next.name : "No blocks");
  $(".verdict").textContent =
    (current.length
      ? current.length + " block" + (current.length > 1 ? "s" : "") + " today."
      : "No blocks planned.") + " No sleep logged.";
  let d =
    '<circle cx="150" cy="150" r="115" fill="none" stroke="#ffffffa8" stroke-width="5"/><circle cx="150" cy="150" r="115" fill="none" stroke="#4656e8" stroke-width="5" stroke-linecap="round" transform="rotate(90 150 150)" pathLength="24" stroke-dasharray="' +
    f +
    ' 24"/>';
  for (let b of current)
    d +=
      '<circle cx="150" cy="150" r="103" fill="none" stroke="#038365" stroke-width="10" transform="rotate(' +
      (90 + b.start / 4) +
      ' 150 150)" pathLength="1440" stroke-dasharray="' +
      (b.finish - b.start) +
      ' 1440"/>';
  for (let j = 0; j < 96; j++)
    d +=
      '<path d="M150 30v-' +
      (j % 4 ? 3 : 7) +
      '" stroke="white" stroke-width="' +
      (j % 4 ? 1 : 2) +
      '" transform="rotate(' +
      j * 3.75 +
      ' 150 150)"/>';
  for (let j = 0; j < 24; j += 3) {
    let a = (j * Math.PI) / 12;
    d +=
      '<text text-anchor="middle" x="' +
      (150 - 137 * Math.sin(a)) +
      '" y="' +
      (154 + 137 * Math.cos(a)) +
      '" fill="#10294e" font-weight="700" font-size="13">' +
      pad(j) +
      "</text>";
  }
  $("#ring").innerHTML =
    d +
    '<circle id="pointer" cx="150" cy="265" r="7" fill="#df3557" stroke="white" stroke-width="3" transform="rotate(' +
    mins / 4 +
    ' 150 150)"/>';
  $(".controlbar").innerHTML = icons(
    '<button aria-label="Previous day" onclick="move(-1)">@chevron-left</button><b>' +
      month(day) +
      '</b><button aria-label="Next day" onclick="move(1)">@chevron-right</button><button onclick="move(0)" class="' +
      (!offset ? "active" : "") +
      '">Today</button><button onclick="toggleDay()">' +
      (full ? "Compact" : "Full day") +
      "</button>",
  );
  let start = full ? 0 : Math.min(19, Math.max(0, h - 1)),
    hours = "";
  for (let i = start; i < (full ? 24 : start + 5); i++) {
    let found = blocks.filter(
      (b) => b.day === id && b.start < (i + 1) * 60 && b.finish > i * 60,
    );
    let hint = i === Math.min(23, h + 1) && !offset && h < 23;
    hours +=
      '<div class=tick><label class="' +
      (!offset && Math.abs(mins - i * 60) < 20 ? "hide" : "") +
      '">' +
      pad(i) +
      ':00</label><button aria-label="Inspect ' +
      pad(i) +
      ':00" class="' +
      (found.length ? "event" : hint ? "suggest" : "") +
      '" onclick="hour(' +
      i +
      ')">' +
      (found.length
        ? esc(fmt(found[0].start) + " " + found[0].name) +
          (found.length > 1 ? " +" + (found.length - 1) : "")
        : hint
          ? icons("@circle-plus Schedule this time")
          : "") +
      "</button></div>";
  }
  $(".hours").innerHTML =
    hours +
    (offset
      ? ""
      : '<div class=now style="top:' +
        (f - start) * 54 +
        'px"><span>' +
        fmt(mins) +
        "</span><i></i></div>");
}

function move(i) {
  offset = i ? offset + i : 0;
  render();
}
function hour(i) {
  let day = new Date(india().getTime() + offset * 86400000)
    .toISOString()
    .slice(0, 10);
  let items = blocks.filter(
    (b) => b.day === day && b.start < (i + 1) * 60 && b.finish > i * 60,
  );
  if (items.length)
    modal(
      pad(i) + ":00",
      items
        .map(
          (b) =>
            '<button style="margin:8px 0;width:100%" type="button" onclick="sheet(3,0,' +
            blocks.indexOf(b) +
            ')">' +
            esc(b.name) +
            " · " +
            fmt(b.start) +
            "–" +
            fmt(b.finish) +
            "</button>",
        )
        .join("") +
        '<button type=button class=primary onclick="sheet(3,' +
        i +
        ')">Add block</button>',
    );
  else sheet(3, i);
}
const dateKey = () => india().toISOString().slice(0, 10);
const projects = [
  "Korvio",
  "Zipora",
  "SubmitFarm",
  "CareerRadar",
  "InkLayer",
  "Jobs",
];
const projectSelect = (current) =>
  '<label>Project<select name="project"><option value="">No project</option>' +
  projects
    .map(
      (name) =>
        "<option " +
        (current === name ? "selected" : "") +
        ">" +
        name +
        "</option>",
    )
    .join("") +
  "</select></label>";
const make = (kind) => ({
  kind,
  id: crypto.randomUUID(),
  revision: 0,
  created: Date.now(),
  day: dateKey(),
});
let store,
  records = [],
  dayList,
  tasks = [],
  notes = [],
  dayWater = [],
  queueError = false;
const channel =
  "BroadcastChannel" in window ? new BroadcastChannel("life-os-today") : null;
const state = $("#state");
const syncHint = document.createElement("div");
syncHint.className = "sync-hint";
syncHint.hidden = true;
$("main").prepend(syncHint);

$("main").append(state);
const today = (kind) =>
  records.filter((x) => x.kind === kind && x.day === dateKey() && !x.deleted);
function toggleDay() {
  full = !full;
  render();
}
function press(el, handler, label) {
  el.onclick = handler;
  if (label) el.setAttribute("aria-label", label);
  if (el.tagName !== "BUTTON") {
    el.setAttribute("role", "button");
    el.tabIndex = 0;
    el.onkeydown = (e) => {
      if (e.target === el && ["Enter", " "].includes(e.key)) {
        e.preventDefault();
        el.click();
      }
    };
  }
}
function choice(label, onclick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.onclick = onclick;
  return b;
}
function modal(title, body, save, fn) {
  dialog.innerHTML =
    icons(
      '<div class=head><h2 id="dialogName">' +
        esc(title) +
        '</h2><button aria-label="Close" class="round end" type="button">@x</button></div>',
    ) +
    "<form>" +
    body +
    '<p id="err" role=alert></p>' +
    (save ? '<button type="submit" class=primary>' + save + "</button>" : "") +
    "</form>";
  dialog.setAttribute("aria-labelledby", "dialogName");
  const form = dialog.querySelector("form");
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!fn || form.dataset.busy) return;
    form.dataset.busy = "1";
    try {
      const data = Object.fromEntries(new FormData(form));
      await fn(data);
      if (form.isConnected) sheets.dismiss();
    } catch (e) {
      form.querySelector("#err").textContent = e.message;
      delete form.dataset.busy;
    }
  };
  lucide.createIcons();
  sheets.open();
}
function showList(title, items, actions, empty) {
  modal(title, '<div class="actions"></div><div class="entries"></div>');
  $(".actions").append(...actions);
  if (items.length) $(".entries").append(...items);
  else $(".entries").textContent = empty;
}
function showError() {
  state.textContent =
    "Local storage unavailable. Check browser storage and reload.";
  syncHint.hidden = false;
  syncHint.textContent = state.textContent;
  if ($("main").hidden) document.body.append(state);
}
async function refresh() {
  const data = await store.snapshot();
  records = data.records.sort((a, b) => b.created - a.created);
  tasks = records.filter((x) => x.kind === "task" && !x.deleted);
  dayList = today("priorities")[0] ?? {
    ...make("priorities"),
    id: "priorities-" + dateKey(),
    slots: [null, null, null],
  };
  notes = today("note");
  blocks = records
    .filter((x) => x.kind === "block" && !x.deleted)
    .sort((a, b) => a.start - b.start);
  dayWater = today("water");
  water = dayWater.reduce((sum, x) => sum + x.ml, 0);
  updateWater();
  drawPriorities();
  drawNotes();
  render();
  state.textContent =
    (queueError
      ? "Local replay failed · Retry"
      : navigator.onLine
        ? "Saved on this device"
        : "Offline · Saved on this device") +
    (data.pending ? " · " + data.pending + " queued" : "");
  state.onclick = queueError ? recover : null;
  syncHint.hidden = !queueError && navigator.onLine && !data.pending;
  syncHint.textContent = state.textContent;
  syncHint.onclick = state.onclick;
  $("main").hidden = false;
}
async function recover() {
  if (!store) return;
  try {
    await store.flush();
    queueError = false;
  } catch {
    queueError = true;
  }
  await refresh().catch(showError);
}
async function commit(...items) {
  await store.save(items);
  channel?.postMessage("change");
  await recover();
}
function assign(list, id, slot) {
  const slots = list.slots.map((x) => (x === id ? null : x));
  if (slot !== null) slots[slot] = id;
  return { ...list, slots };
}
function drawPriorities() {
  all(".priority .row").forEach((row, i) => {
    const task = tasks.find((x) => x.id === dayList.slots[i]);
    row.replaceChildren();
    const em = document.createElement("em");
    em.textContent = i + 1;
    const open = choice(task?.title ?? "Choose a priority", () =>
      task ? taskEditor(task, i) : pick(i),
    );
    open.className = "task-title";
    if (task) {
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = task.completed;
      check.setAttribute("aria-label", "Complete " + task.title);
      check.onchange = () =>
        commit({ ...task, completed: check.checked }).catch(() => {
          check.checked = task.completed;
          state.textContent =
            "Task changed or could not be saved. Reload to review.";
        });
      row.append(check);
      open.classList.toggle("done", task.completed);
    } else row.append(em);
    const edit = choice("", () => (task ? taskEditor(task, i) : pick(i)));
    edit.innerHTML = ico(task ? "pencil" : "plus");
    edit.className = "end";
    edit.setAttribute(
      "aria-label",
      (task ? "Edit" : "Choose") + " priority " + (i + 1),
    );
    row.append(open, edit);
  });
  const urgent = tasks.filter((t) => t.urgent && !t.completed);
  $(".needs").classList.toggle("urgent", !!urgent.length);
  $(".needs").innerHTML =
    icons(
      "<div class=head>@inbox<h2>Needs You</h2><span class=end>@arrow-up-right</span></div>",
    ) +
    (urgent.length ? "" : "<b>No pending actions recorded.</b>") +
    "<p class=sub>Gmail isn’t connected. Email actions are unavailable.</p>";
  for (const t of urgent)
    $(".needs .sub").before(choice("Urgent · " + t.title, () => taskEditor(t)));
}
function taskList(unfinished = false) {
  const rows = tasks
    .filter((t) => !unfinished || !t.completed)
    .map((t) =>
      choice(
        (t.completed ? "✓ " : "") +
          t.title +
          (t.project ? " · " + t.project : ""),
        () => taskEditor(t),
      ),
    );
  showList(
    unfinished ? "Unfinished tasks" : "Tasks",
    rows,
    [choice("New task", () => taskEditor())],
    unfinished ? "No unfinished tasks." : "No tasks recorded.",
  );
}
function pick(slot) {
  const list = dayList;
  const available = tasks.filter(
    (t) => !t.completed && !list.slots.includes(t.id),
  );
  if (!available.length) return taskEditor(undefined, slot);
  showList(
    "Priority " + (slot + 1),
    available.map((t) => choice(t.title, () => taskEditor(t, slot, list))),
    [choice("New task", () => taskEditor(undefined, slot, list))],
    "",
  );
}
function taskEditor(task, slot, list = dayList) {
  const index = slot ?? list.slots.indexOf(task?.id);
  const initial = task ?? make("task");
  modal(
    index >= 0 ? "Priority " + (index + 1) : task ? "Edit task" : "New task",
    '<label>Task<input name=title maxlength=150 required value="' +
      esc(task?.title ?? "") +
      '"></label>' +
      projectSelect(task?.project) +
      '<label>Today’s priority<select name=slot><option value="">Not a priority</option>' +
      list.slots
        .map(
          (id, i) =>
            '<option value="' +
            i +
            '" ' +
            (index === i ? "selected" : "") +
            " " +
            (id && id !== task?.id ? "disabled" : "") +
            ">Priority " +
            (i + 1) +
            (id && id !== task?.id ? " · In use" : "") +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      "<label class=check><input type=checkbox name=urgent " +
      (task?.urgent ? "checked" : "") +
      ">Urgent · Show in Needs You</label><label class=check><input type=checkbox name=completed " +
      (task?.completed ? "checked" : "") +
      ">Completed</label>",
    index >= 0 ? "Save priority" : "Save task",
    async (v) => {
      if (!v.title.trim()) throw Error("Enter a task.");
      if (list.day !== dateKey())
        throw Error("A new day has started. Reopen this task.");
      const updated = {
        ...initial,
        title: v.title.trim(),
        project: v.project,
        completed: !!v.completed,
        urgent: !!v.urgent,
      };
      const selected = v.slot === "" ? null : Number(v.slot);
      if (
        selected !== null &&
        list.slots[selected] &&
        list.slots[selected] !== initial.id
      )
        throw Error("Priority already in use.");
      const next = assign(list, initial.id, selected);
      return commit(
        updated,
        ...(list.slots.some((id, i) => id !== next.slots[i]) ? [next] : []),
      );
    },
  );
}
function drawNotes() {
  $(".notes .journal-items")?.remove();
  const box = document.createElement("div");
  box.className = "journal-items";
  for (const n of notes) box.append(choice(n.body, () => noteEditor(n)));
  $(".paper").after(box);
}
function noteList(type) {
  const entries = notes.filter((n) => !type || n.type === type);
  showList(
    type ?? "Day notes",
    entries.map((n) => choice(n.body, () => noteEditor(n))),
    [choice("Quick note", () => noteEditor(undefined, type))],
    "No notes recorded today.",
  );
}
function noteEditor(note, type = "Thoughts & ideas") {
  const item = note ?? make("note");
  modal(
    note ? "Edit note" : type === "Daily reflection" ? type : "Quick note",
    '<textarea aria-label="Note" maxlength=4000 name="note" placeholder="Jot down a thought…" required>' +
      esc(note?.body ?? "") +
      "</textarea>" +
      projectSelect(note?.project),
    note ? "Save note" : "Add note",
    (v) => {
      if (!v.note.trim()) throw Error("Write a note first.");
      return commit({
        ...item,
        body: v.note.trim(),
        type: note?.type ?? type,
        project: v.project,
      });
    },
  );
}
function sheet(i, n, k = -1) {
  if (i === 0) {
    modal("Quick add", '<div class="choices"></div>');
    $(".choices").append(
      ...["Time block", "Task", "Priority", "Note", "Water", "All tasks"].map(
        (text, j) =>
          choice(
            text,
            [
              () => sheet(3),
              () => taskEditor(),
              () => sheet(4),
              () => sheet(1),
              () => sheet(2),
              () => taskList(),
            ][j],
          ),
      ),
    );
  }
  if (i === 1) return noteEditor();
  if (i === 2) {
    const latest = dayWater[0];
    modal(
      "Water",
      "<p class=sub>Daily target · 2.5 L</p><div class=amount>" +
        (water ? water + " ml" : "No water logged") +
        "</div><label>Amount in ml<input type=number name=amount value=250 min=1 max=5000 required></label>",
      "Log water",
      (v) => commit({ ...make("water"), ml: Number(v.amount) }),
    );
    if (latest)
      dialog.querySelector("form").append(
        choice("Undo last " + latest.ml + " ml", async () => {
          try {
            await commit({ ...latest, deleted: true });
            sheets.dismiss();
          } catch (e) {
            $("#err").textContent = e.message;
          }
        }),
      );
  }
  if (i === 3) {
    const t = new Date(india().getTime() + offset * 86400000),
      b = blocks[k];
    const start = b
      ? b.start
      : n != null
        ? n * 60
        : Math.min(1380, (t.getUTCHours() + 1) * 60);
    const item = b ?? { ...make("block"), day: t.toISOString().slice(0, 10) };
    modal(
      "Time block · " + month(t),
      '<label>Activity<input name=name maxlength=80 required value="' +
        esc(b?.name || "") +
        '"></label><label>Starts<input type=time name=start required value="' +
        fmt(start) +
        '"></label><label>Ends<input type=time name=finish required value="' +
        fmt(b?.finish ?? Math.min(1439, start + 60)) +
        '"></label>',
      "Save block",
      (v) => {
        const to = (s) => +s.slice(0, 2) * 60 + +s.slice(3);
        const block = {
          ...item,
          name: v.name.trim(),
          start: to(v.start),
          finish: to(v.finish),
        };
        if (!block.name || block.start >= block.finish)
          throw Error(
            "Enter an activity and a later end time on the same day.",
          );
        full = true;
        return commit(block);
      },
    );
  }
  if (i === 4) {
    const empty = dayList.slots.indexOf(null);
    return empty < 0 ? taskList() : pick(empty);
  }
  if (i >= 5)
    modal(
      ["Sleep", "Steps", "Nutrition", "Skincare"][i - 5],
      "<p class=sub>" +
        [
          "No sleep logged.",
          "Apple Health · Not connected. Steps unavailable.",
          "No meals logged.",
          "Morning and evening routines haven’t been set up.",
        ][i - 5] +
        " Health logging is pending in this local build.</p>",
    );
}
Object.assign(window, { sheet, hour, move, toggleDay });
press($(".priority .head .end"), () => taskList(), "Tasks");
press($(".notes .head .end"), () => noteList(), "Day notes");
press($("nav .primary"), () => sheet(0), "Quick add");
press($("nav span[style]"), () => sheet(1), "Quick note");
press($(".mobilehead .end"), () => taskList(), "Browse tasks");
press($("nav>span:nth-child(2)"), () => taskList(), "Browse tasks");
all(".notes>.row").forEach((el, i) =>
  press(
    el,
    [
      () => noteList("Thoughts & ideas"),
      () => taskList(true),
      () => noteList("Daily reflection"),
    ][i],
  ),
);
$(".chip button").onclick = async (e) => {
  e.stopPropagation();
  try {
    await commit({ ...make("water"), ml: 250 });
  } catch {
    showError();
  }
};
try {
  store = await openJournal();
  await recover();
  if (channel) channel.onmessage = () => refresh().catch(showError);
  for (const event of ["pageshow", "online", "offline"])
    window.addEventListener(event, recover);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) recover();
  });
  let last = india().toISOString().slice(0, 16);
  setInterval(() => {
    const now = india().toISOString().slice(0, 16);
    if (last !== now) {
      last = now;
      recover();
    }
  }, 5000);
} catch {
  showError();
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {
    state.textContent = "Local records only · Offline page unavailable";
  });
