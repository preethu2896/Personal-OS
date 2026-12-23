import { createTraining } from "./training.js";
import {
  trainingState,
  muscleDistribution,
  plannedWorkout,
  sessionSets,
} from "./training-core.js";
const hair = [
  "Coconut oil",
  "Moxie Scalp Reviving Shampoo",
  "Moxie Moisture Restoring Conditioner",
];
const usage = ["Hair wash", ...hair];
const local = (ms) => new Date(ms + 19800000).toISOString().slice(0, 16);
const dayKey = () => local(Date.now()).slice(0, 10);
const dur = (m) => Math.floor(m / 60) + "h " + (m % 60) + "m";
const sum = (rows, key) =>
  Math.round(rows.reduce((a, x) => a + x[key], 0) * 10) / 10;
const checks = (a) =>
  a.length ? a.filter((x) => x.done).length + "/" + a.length : "Unset";
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const years = [
  "Height",
  "Weight",
  "Chest",
  "Waist",
  "Hips",
  "Upper arm",
  "Thigh",
];
const units = (x) => (x === "Weight" ? "kg" : "cm");
const tabs = ["Overview", "Body", "Training", "Fueling", "Self-care"];
const muscles = [
  "",
  "Chest",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Forearms",
  "Abs",
  "Obliques",
  "Traps",
  "Lats",
  "Serratus",
  "Glutes",
  "Quads",
  "Adductors",
  "Hamstrings",
  "Calves",
  "Shins",
  "Neck",
  "Upper back",
  "Hip flexors",
];
// Overlapping intervals from independent offline devices count once.
function slept(rows) {
  let end = 0,
    total = 0;
  for (const x of [...rows].sort((a, b) => a.bed - b.bed)) {
    total += Math.max(0, x.wake - Math.max(end, x.bed));
    end = Math.max(end, x.wake);
  }
  return total / 60000;
}
export function healthState(records) {
  const today = dayKey(),
    rows = records
      .filter((x) => x.kind === "health")
      .map((r) => ({ ...r.entry, date: r.day, record: r }))
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.record.created - a.record.created,
      );
  const list = (type) => rows.filter((x) => x.type === type),
    daily = (type) => list(type).filter((x) => x.date === today);
  const get = (id) => records.find((x) => x.id === id);
  const routines = (period) =>
    list("routine")
      .filter((r) => r.active && r.period === period)
      .reverse()
      .map((r) => ({
        ...r,
        done: get("check-" + today + "-" + r.record.id)?.entry.done ?? false,
      }));
  const values = {};
  for (const x of list("body"))
    for (const n of years) if (x[n] != null) values[n] ??= x[n];
  const am = routines("AM"),
    pm = routines("PM"),
    meals = daily("meal");
  return {
    today,
    list,
    get,
    values,
    am,
    pm,
    meals,
    target: get("health-target")?.entry.ml ?? 2500,
    steps: daily("steps")[0]?.total,
    sleep: slept(daily("sleep")),
    workouts: daily("workout"),
    paused: trainingState(records).paused,
    wash: get("health-wash")?.entry.next,
    used: daily("hair")[0]?.items ?? [],
    cal: sum(meals, "cal"),
    protein: sum(meals, "protein"),
  };
}
export function updateToday(records) {
  const h = healthState(records);
  const cells = [...document.querySelectorAll(".card")];
  const update = (i, value, link) => {
    cells[i].querySelector(".value").textContent = value;
    cells[i].querySelector(".link").textContent = link;
  };
  update(1, h.sleep ? dur(h.sleep) : "No sleep logged", "Bedtime & wake-up");
  update(
    2,
    h.steps?.toLocaleString("en-IN") ?? "Unavailable",
    h.steps == null ? "Sync pending" : "Manual · Sync pending",
  );
  if (h.meals.length) update(3, h.cal + " kcal", h.protein + " g protein");
  else {
    cells[3].querySelector(".value").innerHTML =
      "— <small>kcal</small> &nbsp; — <small>g protein</small>";
    cells[3].querySelector(".link").textContent = "No meals logged";
  }
  update(
    4,
    h.am.length || h.pm.length
      ? "AM " + checks(h.am) + " · PM " + checks(h.pm)
      : "No routine yet",
    "Skincare routine",
  );
  let extras = document.querySelector("#healthExtras");
  if (!extras) {
    extras = document.createElement("div");
    extras.id = "healthExtras";
    document.querySelector(".health").after(extras);
  }
  const info = [
    h.values.Weight ? "Latest weight · " + h.values.Weight + " kg" : "",
    h.used.length
      ? "Hair care · " + h.used.map((i) => usage[i]).join(", ")
      : "",
    h.wash === h.today && !h.used.includes(0) ? "Hair wash planned today" : "",
  ].filter(Boolean);
  let training = document.querySelector("#trainingSummary");
  const ts = trainingState(records),
    plan = plannedWorkout(records);
  if (!ts.paused && !ts.active && !plan) {
    training?.remove();
  } else {
    if (!training) {
      training = document.createElement("a");
      training.id = "trainingSummary";
      training.href = "#health";
      extras.after(training);
    }
    training.textContent = ts.paused
      ? "Training paused"
      : ts.active
        ? "Workout " + ts.active.entry.status + " · " + ts.active.entry.name
        : "Training · " + plan.name;
    training.onclick = () =>
      history.replaceState({ ...history.state, healthTab: 2 }, "");
  }
  extras.hidden = !info.length;
  extras.innerHTML = info
    .map((v) => '<a href="#health">' + esc(v) + "</a>")
    .join("");
  return {
    target: h.target,
    sleepBrief: h.sleep ? dur(h.sleep) + " sleep." : "No sleep logged.",
  };
}
export function createHealth(api, root, icons) {
  const $ = (s) => root.querySelector(s),
    $$ = (s) => [...root.querySelectorAll(s)],
    icon = (n) => (n ? '<i data-lucide="' + n + '"></i>' : "");
  const modal = api.modal;
  let h,
    day,
    today,
    water,
    target,
    values,
    meals,
    workouts,
    paused,
    steps,
    am,
    pm,
    wash,
    activeTab = 0,
    model;
  const sync = () => {
    const data = api.snapshot();
    water = data.water;
    h = healthState(data.records);
    ({ today, target, values, meals, workouts, paused, steps, am, pm, wash } =
      h);
    day = new Date(Date.now() + 19800000);
  };
  const date = (t = day) =>
    t.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  const val = (x) => (values[x] ? values[x] + " " + units(x) : "Not logged");
  const last = (n) =>
    h.list("hair").find((x) => x.items.includes(usage.indexOf(n)))?.date ||
    "Not logged";
  const card = (t, body) =>
    "<div class=card><h2>" + t + "</h2>" + body + "</div>";
  const btn = (name, i, act, cls = "", label = "") =>
      '<button type="button" class="' +
      cls +
      '" onclick="healthUI.' +
      act +
      '" ' +
      (label ? 'aria-label="' + label + '"' : "") +
      ">" +
      icon(i) +
      name +
      "</button>",
    title = (i, t, action = "") =>
      "<div class=title>" +
      icon(i) +
      "<span>" +
      t +
      "</span>" +
      action +
      "</div>",
    add = (id, txt = "", i = "plus") =>
      btn(
        txt,
        i,
        "logIt(" + id + ")",
        txt ? "end" : "end round",
        "Open " +
          (txt ||
            ["", "Water", "Sleep", "Measurements", "Steps"][id] ||
            "entry"),
      ),
    link = (txt, act) => btn(txt, "arrow-up-right", act, "text"),
    stat = (t, v) =>
      "<div class=stat><span>" +
      t +
      '</span><b class="' +
      (v === "Not logged" ? "sub" : "") +
      '">' +
      v +
      "</b></div>",
    empty = (t) => "<p class=sub>" + t + "</p>";
  function art(c) {
    let moon =
      '<circle cx="84" cy="46" r="35" fill="#c0adf6"/><path d="M100 62A27 27 0 1 1 73 21Q61 57 100 62" fill="#fff9df"/><path d="M108 15l3 7 6 2-6 3-3 8-3-8-7-3 7-2Z M50 28l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="white"/>';
    let palette = {
      sleep: ["#d1c5fa", "#b2a2f1", "#9e89df"],
      steps: ["#a1e5c9", "#65c8ab", "#2aa484"],
      food: ["#ffe390", "#ffbc51", "#f0a332"],
      skin: ["#ffc1d5", "#fc97b6", "#e97798"],
      hair: ["#a4dfdc", "#6ec6bc", "#3eafa3"],
    }[c];
    let emblem =
      c === "steps"
        ? '<circle cx="85" cy="35" r="18" fill="#fff5bf"/><path d="M15 90L60 30L105 90" fill="#6fc2ad"/><path d="M47 47L60 30L71 44L61 41L54 46L53 43Z" fill="white"/>'
        : c === "sleep"
          ? moon
          : c === "food"
            ? '<circle cx="78" cy="58" r="35" fill="#f39927"/><path d="M78 26Q74 4 105 9Q100 29 78 26" fill="#548b60"/><path d="M55 45Q59 37 68 36" stroke="#ffeab5" stroke-width="5" fill="none"/>'
            : '<g transform="translate(80 50)">' +
              [0, 60, 120, 180, 240, 300]
                .map(
                  (q) =>
                    '<ellipse cy="-18" rx="13" ry="21" fill="' +
                    palette[1] +
                    '" stroke="#fff9" transform="rotate(' +
                    q +
                    ')"/>',
                )
                .join("") +
              '<circle r="10" fill="#fff2ab"/></g>';
    return (
      '<svg class=art viewBox="0 0 125 98" preserveAspectRatio="xMaxYMax meet">' +
      emblem +
      palette
        .map(
          (q, j) =>
            '<path transform="translate(0 ' +
            j * 14 +
            ')" style="filter:drop-shadow(0 -2px 3px #4350851a)" d="M-5 100Q37 ' +
            (35 + j * 30) +
            ' 83 58T143 40V110H-5Z" fill="' +
            q +
            '"/>',
        )
        .join("") +
      "</svg>"
    );
  }
  function metric(c, i, n, v, sub, j, button = "") {
    return (
      '<div class="card metric ' +
      c +
      '">' +
      (c === "water" ? "" : art(c)) +
      title(i, n, add(j, button)) +
      "<div class=big>" +
      v +
      "</div>" +
      sub +
      "</div>"
    );
  }
  const cups = () =>
    "<div class=cups>" +
    Array.from(
      { length: 10 },
      (_, j) =>
        '<svg viewBox="0 0 20 24"><path d="M2 3H18L16 20Q16 22 14 22H6Q4 22 4 20Z" fill="' +
        (water >= (target * (j + 1)) / 10 ? "#48acf0" : "#ffffffbb") +
        '" stroke="#3187be" stroke-width="1.3"/></svg>',
    ).join("") +
    "</div>";
  const waterCard = () =>
    metric(
      "water",
      "droplet",
      "Water",
      (water ? water + " ml" : "—") +
        " <small>/ " +
        target / 1000 +
        " L goal</small>",
      cups(),
      1,
      "250 ml",
    )
      .replace("logIt(1)", "drink()")
      .replace(
        "<span>Water</span>",
        '<button onclick="healthUI.logIt(1)" style="background:transparent;padding:0">Water ' +
          icon("chevron-down") +
          "</button>",
      );
  function view() {
    return (
      '<div class=viewer><div class=space><canvas aria-label="3D muscle map. Drag to rotate, tap to inspect."></canvas><div class=eyebrow>Muscle map</div>' +
      btn("", "maximize-2", "expand()", "round expand", "Toggle full screen") +
      "<div class=tools>" +
      [
        ["plus", "scale(1.25)", "Zoom in"],
        ["minus", "scale(.8)", "Zoom out"],
        ["scan", "upper()", "Upper body"],
        ["rotate-ccw", "reset()", "Reset view"],
      ]
        .map((x) => btn("", ...x.slice(0, 2), "round", x[2]))
        .join("") +
      "</div><div class=selection></div></div><div class=viewbar>" +
      btn("", "rotate-ccw", "turn(-.4)", "", "Rotate left") +
      '<button onclick="healthUI.face(0)">Front</button><button onclick="healthUI.face(.5)">Side</button><button onclick="healthUI.face(1)">Back</button>' +
      btn("", "rotate-cw", "turn(.4)", "", "Rotate right") +
      "</div>" +
      empty("Reference anatomy · Not a personal scan") +
      "</div>"
    );
  }
  function measure() {
    return (
      '<div class="glass card measure">' +
      title("ruler", "Measurements", add(3, "Edit", "pencil")) +
      stat("Height", val("Height")) +
      stat("Weight", val("Weight")) +
      "<div class=stat>Goal<b class=goal>Muscle gain</b></div></div>"
    );
  }
  const options = () =>
    muscles
      .map(
        (n, j) =>
          '<option value="' +
          j +
          '">' +
          (n || "Choose muscle group") +
          "</option>",
      )
      .join("");
  let range = "today";
  function inspect() {
    return (
      '<div class="glass card inspect">' +
      title("scan", "Muscle details") +
      `<label>Training range<select aria-label="Training range" onchange="healthUI.range(this.value)"><option value=today ${range === "today" ? "selected" : ""}>Today</option><option value=week ${range === "week" ? "selected" : ""}>Last 7 days</option><option value=all ${range === "all" ? "selected" : ""}>All history</option></select></label>` +
      '<select aria-label="Muscle group" onchange="healthUI.choose(+this.value)">' +
      options() +
      "</select><p class=sub id=detail></p><div class=legend><span>Selected</span><span>Primary</span><span>Secondary</span></div></div>"
    );
  }
  function food() {
    let sum = (k) =>
      Math.round(meals.reduce((s, x) => s + Number(x[k]), 0) * 10) / 10;
    return metric(
      "food",
      "utensils",
      "Fueling",
      meals.length ? sum("cal") + " kcal" : "No meals logged",
      empty(
        meals.length ? sum("protein") + " g protein" : "Calories & protein",
      ),
      6,
      "Meal",
    );
  }
  function overview() {
    return (
      '<div class="mainflow overview"><div class=stage><div class="stack left"><div class=brief><div class=eyebrow>' +
      icon("sun") +
      " Daily brief</div><h2>" +
      (!h.sleep ? "Sleep unrecorded" : dur(h.sleep) + " of sleep") +
      "</h2><p>" +
      (!h.sleep
        ? "Log your bedtime and wake-up time to start your seven-day report."
        : "Only recorded sleep intervals are included.") +
      "</p></div>" +
      waterCard() +
      "<div class=activity>" +
      metric(
        "sleep",
        "moon-star",
        "Sleep",
        h.sleep ? dur(h.sleep) : "Not logged",
        empty("Bedtime & wake-up"),
        2,
      ) +
      metric(
        "steps",
        "footprints",
        "Steps",
        steps?.toLocaleString("en-IN") ?? "Unavailable",
        empty(steps == null ? "Sync pending" : "Manual · Sync pending"),
        4,
      ) +
      "</div></div>" +
      view() +
      '<div class="stack right">' +
      measure() +
      '<div class="glass card pause">' +
      title("pause", "Training") +
      "<h2>" +
      (paused ? "Training paused" : "Training active") +
      "</h2>" +
      empty(
        workouts.length
          ? workouts.length + " exercises today."
          : trainingState(api.snapshot().records).active
            ? "Workout " +
              trainingState(api.snapshot().records).active.entry.status +
              " · " +
              trainingState(api.snapshot().records).active.entry.name
            : (() => {
                const rs = api.snapshot().records,
                  sets = trainingState(rs)
                    .of("session")
                    .filter(
                      (s) =>
                        new Date(s.entry.started + 19800000)
                          .toISOString()
                          .slice(0, 10) === today &&
                        s.entry.status !== "discarded",
                    )
                    .reduce(
                      (n, s) =>
                        n +
                        sessionSets(rs, s.id).filter(
                          (x) => x.entry.state === "complete",
                        ).length,
                      0,
                    );
                return sets
                  ? sets + " completed sets today."
                  : (plannedWorkout(rs)?.name ?? "No workouts today.");
              })(),
      ) +
      link("Training", "go(2)") +
      "</div>" +
      inspect() +
      '</div></div><div class="section between"><h2>Daily essentials</h2><span class=sub>' +
      icon("cloud-off") +
      " Apple Health · Sync pending</span></div><div class=cards>" +
      food() +
      metric(
        "skin",
        "sparkles",
        "Skincare",
        am.length || pm.length ? "AM & PM" : "No routine yet",
        empty(
          am.length || pm.length
            ? checks(am) + " AM · " + checks(pm) + " PM"
            : "Morning & evening",
        ),
        10,
        "Routine",
      ).replace("logIt(10)", "go(4)") +
      metric(
        "hair",
        "droplets",
        "Hair care",
        last("Hair wash") === "Not logged"
          ? "No wash logged"
          : last("Hair wash"),
        empty("3 products owned"),
        11,
        "Usage",
      ) +
      '</div><div class="section row"><h2>Recent records</h2></div><div class="grid2 report">' +
      report() +
      "<div class=card>" +
      title("history", "Daily records") +
      week() +
      "</div></div></div>"
    );
  }
  const recent = () =>
    Array.from({ length: 7 }, (_, i) =>
      new Date(+day - (6 - i) * 86400000).toISOString().slice(0, 10),
    );
  const short = (d) => date(new Date(d + "T00:00Z"));
  const edit = (r, label = "Edit") =>
    btn(esc(label), "pencil", "edit('" + r.id + "')", "text");
  function week() {
    const rows = api
      .snapshot()
      .records.filter((r) => r.kind === "water" && !r.deleted);
    return (
      recent()
        .reverse()
        .map((d) => {
          const ml = sum(
              rows.filter((x) => x.day === d),
              "ml",
            ),
            total = h.get("steps-" + d)?.entry.total;
          return stat(
            short(d),
            (ml ? ml + " ml" : "— ml") + " · " + (total ?? "—") + " steps",
          );
        })
        .join("") +
      btn("Water target", "droplet", "logIt(14)", "soft") +
      btn("Step history", "footprints", "logIt(15)", "text")
    );
  }
  function report() {
    const entries = h.list("sleep");
    const days = recent().map((d) => {
      const periods = entries.filter((r) => r.date === d);
      return {
        d,
        m: slept(periods),
        wake: periods.length ? Math.max(...periods.map((r) => r.wake)) : null,
      };
    });
    const logged = days.filter((x) => x.m),
      hours = logged
        .map((x) => ((x.wake + 19800000) / 60000) % 1440)
        .sort((a, b) => a - b);
    const span =
      1440 -
      Math.max(...hours.map((x, i) => (hours[i + 1] ?? hours[0] + 1440) - x));
    return (
      '<div class="card report">' +
      title("moon-star", "Sleep · Last 7 days", add(2, "Log sleep")) +
      "<div class=days>" +
      days
        .map(
          (x) =>
            "<span>" +
            short(x.d).slice(0, 3) +
            "<b>" +
            (x.m ? (x.m / 60).toFixed(1) : "—") +
            "</b></span>",
        )
        .join("") +
      "</div>" +
      empty(
        logged.length
          ? "Hours · Average " +
              dur(Math.round(sum(logged, "m") / logged.length)) +
              " across " +
              logged.length +
              " recorded days."
          : "No sleep recorded this week.",
      ) +
      empty(
        logged.length < 2
          ? "Wake consistency needs two recorded days."
          : "Last wake times span " + dur(span) + ".",
      ) +
      (entries.length
        ? "<details><summary>Sleep history · IST</summary>" +
          entries
            .map((x) =>
              stat(
                local(x.bed).replace("T", " ") +
                  " – " +
                  local(x.wake).replace("T", " "),
                edit(x.record, dur((x.wake - x.bed) / 60000)),
              ),
            )
            .join("") +
          "</details>"
        : "") +
      "</div>"
    );
  }
  function bodyView() {
    return (
      '<div class="mainflow body"><div class=stage><div class="stack left">' +
      measure() +
      '<div class="card glass">' +
      title("ruler", "Optional measurements") +
      years
        .slice(2)
        .map((n) => stat(n, val(n)))
        .join("") +
      "</div></div>" +
      view() +
      '<div class="stack right">' +
      inspect() +
      '<div class="card glass">' +
      title("scale", "Measurements history", add(3)) +
      "<div class=history>" +
      (h
        .list("body")
        .map((x) =>
          stat(x.date, edit(x.record, x.Weight ? x.Weight + " kg" : "Edit")),
        )
        .join("") || empty("No measurements recorded.")) +
      "</div></div>" +
      card(
        "Progress photo",
        empty(
          "Optional private preview on this device. Photos are not saved or uploaded.",
        ) +
          '<input type=file accept="image/*" aria-label="Preview photo"><img hidden class=photo alt="Local progress preview">',
      ) +
      "</div></div></div>"
    );
  }
  const trainingUI = createTraining(api, root);
  function training() {
    return "<div id=trainingApp></div>";
  }
  function fueling() {
    return (
      "<div class=compact>" +
      food() +
      card(
        "Meals · " + date(),
        (meals
          .map((x) =>
            stat(
              esc(x.name) +
                " · " +
                x.cal +
                " kcal · " +
                x.protein +
                " g" +
                (x.notes ? " · " + esc(x.notes) : ""),
              edit(x.record),
            ),
          )
          .join("") || empty("No meals recorded today.")) + add(6, "Log meal"),
      ) +
      waterCard() +
      card("Hydration & activity", week()) +
      card(
        "Meal history",
        h
          .list("meal")
          .filter((x) => x.date !== today)
          .map((x) =>
            stat(
              x.date + " · " + esc(x.name),
              edit(x.record, x.cal + " kcal · " + x.protein + " g"),
            ),
          )
          .join("") || empty("No previous meals."),
      ) +
      "</div>"
    );
  }
  function checklist() {
    return [am, pm]
      .map((a, j) =>
        card(
          j ? "PM routine" : "AM routine",
          (a
            .map(
              (x, i) =>
                "<div class=between><label class=product><input type=checkbox " +
                (x.done ? "checked" : "") +
                ' onchange="healthUI.changeStep(' +
                j +
                "," +
                i +
                ',this.checked)">' +
                esc(x.name) +
                "</label>" +
                edit(x.record) +
                "</div>",
            )
            .join("") || empty("No steps configured.")) +
            add(7 + j, "Add step"),
        ),
      )
      .join("");
  }
  function care() {
    return (
      '<div class="compact care"><h2>Skincare</h2><div class=pair>' +
      checklist() +
      "</div>" +
      card(
        "Skincare products",
        ["Owned", "To buy"]
          .map((n) =>
            stat(
              n,
              h
                .list("product")
                .filter((x) => x.list === n)
                .map((x) => edit(x.record, x.name))
                .join("") || "None added",
            ),
          )
          .join("") + add(9, "Product"),
      ) +
      card(
        "Hair care",
        stat("Last hair wash", last("Hair wash")) +
          stat("Last oil application", last(hair[0])) +
          stat("Next planned wash", wash || "Not set") +
          hair.map((x) => stat(x, last(x))).join("") +
          "<div class=row>" +
          btn("Log usage", "plus", "logIt(11)", "primary") +
          btn("Plan wash", "calendar", "logIt(10)", "soft") +
          "</div>",
      ) +
      card(
        "Care history",
        h
          .list("check")
          .filter((x) => x.done)
          .map((x) => stat(x.date + " · " + x.period, esc(x.name)))
          .join("") +
          h
            .list("hair")
            .map((x) =>
              stat(
                x.date,
                edit(x.record, x.items.map((i) => usage[i]).join(", ")),
              ),
            )
            .join("") || empty("No care logged."),
      ) +
      "</div>"
    );
  }
  const input = (n, t = "text", v = "", extra = "") =>
    "<label>" +
    n +
    '<input required name="' +
    n +
    '" type="' +
    t +
    '" value="' +
    esc(v) +
    '" ' +
    extra +
    "></label>";
  const num = (n, v = "", min = 0, max = 400, step = 0.1) =>
    input(
      n,
      "number",
      v,
      'min="' + min + '" max="' + max + '" step="' + step + '"',
    );
  const nameField = (name, v) =>
    input(name, "text", v, 'maxlength=100 pattern=".*\\S.*"');
  const fieldDate = (d) => input("Date", "date", d, 'max="' + today + '"');
  const check = (n, label, done) =>
    '<label class=check><input type=checkbox name="' +
    n +
    '" ' +
    (done ? "checked" : "") +
    ">" +
    esc(label) +
    "</label>";
  function save(entry, record, date = dayKey(), id = record?.id) {
    const item = record ?? api.make("health");
    return api.commit({ ...item, id: id ?? item.id, day: date, entry });
  }
  function immediate(promise) {
    promise.catch((e) =>
      api.modal("Update unavailable", empty(esc(e.message))),
    );
  }
  function changeStep(j, i, done) {
    const x = [am, pm][j][i],
      routine = x.record.id,
      id = "check-" + today + "-" + routine;
    const previous = api.snapshot().records.find((r) => r.id === id);
    immediate(
      save(
        { type: "check", routine, name: x.name, period: x.period, done },
        previous,
        today,
        id,
      ),
    );
  }
  function logIt(i, record) {
    sync();
    const snapshot = h,
      existing = record?.entry || {},
      d = record?.day ?? today;
    const singleton = (type, data) =>
      save(
        { type, ...data },
        snapshot.get("health-" + type),
        d,
        "health-" + type,
      );
    const daily = (type, date, data) =>
      save(
        { type, ...data },
        snapshot.get(type + "-" + date),
        date,
        type + "-" + date,
      );
    if (i === 0)
      return modal(
        "Quick log",
        "<div class=choices>" +
          ["Water", "Sleep", "Measurements", "Steps", "Meal", "Hair care"]
            .map((n, j) =>
              btn(n, "plus", "logIt(" + [1, 2, 3, 4, 6, 11][j] + ")", "soft"),
            )
            .join("") +
          "</div>",
      );
    if (i === 1) return api.water();
    if (i === 14)
      return modal(
        "Daily water target",
        num("Target in ml", target, 1, 20000, 1),
        "Save target",
        (v) => singleton("target", { ml: +v["Target in ml"] }),
      );
    if (i === 2)
      return modal(
        "Sleep",
        input("Bedtime", "datetime-local", record ? local(existing.bed) : "") +
          input(
            "Wake-up",
            "datetime-local",
            record ? local(existing.wake) : "",
          ) +
          empty("Use actual dates for overnight sleep. Times in IST."),
        "Save sleep",
        (v) => {
          const bed = Date.parse(v.Bedtime + ":00+05:30"),
            wake = Date.parse(v["Wake-up"] + ":00+05:30");
          if (!(wake > bed && wake <= Date.now()))
            throw Error(
              "Check both dates. Wake-up must follow bedtime and cannot be in the future.",
            );
          if (
            h
              .list("sleep")
              .some(
                (x) =>
                  x.record.id !== record?.id && bed < x.wake && wake > x.bed,
              )
          )
            throw Error("This overlaps an existing sleep record.");
          return save(
            { type: "sleep", bed, wake },
            record,
            local(wake).slice(0, 10),
          );
        },
      );
    if (i === 3) {
      const r = record || h.get("body-" + d);
      return modal(
        "Measurements",
        empty(
          d +
            " · Enter only measurements taken on this date. The model is a reference, not a scan.",
        ) +
          years
            .map((n) =>
              num(
                n + " (" + units(n) + ")",
                r?.entry[n],
                0.1,
                n === "Weight" ? 700 : 400,
              ).replace("required", ""),
            )
            .join(""),
        "Save measurements",
        (v) => {
          const body = {};
          for (const n of years) {
            const value = v[n + " (" + units(n) + ")"];
            if (value) body[n] = +value;
          }
          if (!Object.keys(body).length)
            throw Error("Enter at least one measurement.");
          return daily("body", d, body);
        },
      );
    }
    if (i === 4)
      return modal(
        "Steps",
        empty(
          d +
            " · Manual daily total. Apple Health sync pending. Last sync unavailable.",
        ) + num("Steps", h.get("steps-" + d)?.entry.total, 0, 999999, 1),
        "Save steps",
        (v) => daily("steps", d, { total: +v.Steps }),
      );
    if (i === 15)
      return modal(
        "Step history",
        h
          .list("steps")
          .map((x) => stat(x.date, edit(x.record, x.total + " manual")))
          .join("") || empty("No manual totals. Step sync pending."),
      );
    if (i === 5 && !paused)
      return modal(
        "Log exercise",
        nameField("Exercise", "").replace(
          "maxlength",
          "list=exercises maxlength",
        ) +
          "<datalist id=exercises>" +
          [...h.list("exercise"), ...h.list("workout")]
            .map((x) => '<option value="' + esc(x.name) + '"></option>')
            .join("") +
          "</datalist><label>Muscle group<select required name=group>" +
          options().replace('value="0"', 'value=""') +
          "</select></label>" +
          num("Sets", "", 1, 500, 1) +
          num("Reps", "", 1, 10000, 1) +
          num("Weight (kg)", "", 0, 2000),
        "Record sets",
        (v) =>
          save(
            {
              type: "workout",
              name: v.Exercise.trim(),
              group: +v.group,
              sets: +v.Sets,
              reps: +v.Reps,
              load: +v["Weight (kg)"],
            },
            null,
            d,
          ),
      );
    if (i === 6)
      return modal(
        "Nutrition",
        fieldDate(d) +
          nameField("Meal", existing.name) +
          num("Calories", existing.cal, 0, 50000) +
          num("Protein (g)", existing.protein, 0, 2000) +
          "<label>Notes<textarea maxlength=1000 name=notes>" +
          esc(existing.notes) +
          "</textarea></label>",
        record ? "Save meal" : "Add meal",
        (v) =>
          save(
            {
              type: "meal",
              name: v.Meal.trim(),
              cal: +v.Calories,
              protein: +v["Protein (g)"],
              notes: v.notes.trim(),
            },
            record,
            v.Date,
          ),
      );
    if (i === 7 || i === 8) {
      const period = i === 7 ? "AM" : "PM";
      return modal(
        period + " routine",
        nameField("Step", existing.name) +
          (record ? check("archive", "Remove from routine", false) : ""),
        record ? "Save step" : "Add step",
        (v) =>
          save(
            {
              type: "routine",
              name: v.Step.trim(),
              period,
              active: !v.archive,
            },
            record,
            d,
          ),
      );
    }
    if (i === 9)
      return modal(
        "Skincare product",
        nameField("Product", existing.name) +
          "<label>List<select name=list><option>Owned</option><option " +
          (existing.list === "To buy" ? "selected" : "") +
          ">To buy</option></select></label>",
        "Save product",
        (v) =>
          save(
            { type: "product", name: v.Product.trim(), list: v.list },
            record,
            d,
          ),
      );
    if (i === 10)
      return modal(
        "Plan wash",
        input("Date", "date", wash || "", 'min="' + today + '"'),
        "Set date",
        (v) => singleton("wash", { next: v.Date }),
      );
    if (i === 11) {
      const boxes = (date) =>
        usage
          .map((n, j) =>
            check(
              "p" + j,
              n,
              snapshot.get("hair-" + date)?.entry.items.includes(j),
            ),
          )
          .join("");
      modal(
        "Hair care",
        fieldDate(d) + "<div id=products>" + boxes(d) + "</div>",
        "Log usage",
        (v) => {
          const items = usage.map((_, i) => i).filter((i) => v["p" + i]);
          if (!items.length)
            throw Error("Select the wash or products actually used.");
          return daily("hair", v.Date, { items });
        },
      );
      document.querySelector("dialog [name=Date]").onchange = (e) =>
        (document.querySelector("#products").innerHTML = boxes(e.target.value));
    }
    if (i === 12 || i === 13)
      return modal(
        i === 12 ? "Workout plan" : "Exercise",
        nameField("Name", existing.name),
        "Save",
        (v) =>
          save(
            { type: i === 12 ? "plan" : "exercise", name: v.Name.trim() },
            record,
            d,
          ),
      );
    if (i === 16) return modal("Skincare", checklist());
  }
  function inspectGroup(i, angle) {
    if (!$(".selection")) return;
    const distribution = muscleDistribution(api.snapshot().records, range)[i];
    const logs = workouts.filter((x) => x.group === i);
    $(".selection").innerHTML = i
      ? btn(
          muscles[i] + " · " + (logs.length ? "Trained" : "Selected") + " ×",
          "",
          "choose(0)",
        )
      : "";
    $(".inspect select").value = i;
    $("#detail").textContent = i
      ? distribution
        ? distribution.primary +
          " primary set involvements · " +
          distribution.secondary +
          " secondary · " +
          distribution.logs.map((x) => x.name + " (" + x.date + ")").join(", ")
        : logs.length
          ? logs.map((x) => x.name + " · " + x.sets + " × " + x.reps).join(", ")
          : muscles[i] + " · No training logged in this range."
      : "Tap a muscle to inspect it. Drag horizontally to rotate.";
    if (i)
      $("#detail").insertAdjacentHTML(
        "beforeend",
        ` <button onclick="healthUI.muscleExercises(${i})">View exercises & history</button>`,
      );
    $$(".viewbar button").forEach((b, j) =>
      b.classList.toggle(
        "active",
        j ===
          (Math.abs(Math.cos(angle)) < 0.4 ? 2 : Math.cos(angle) > 0 ? 1 : 3),
      ),
    );
  }
  function render() {
    sync();
    if (activeTab === 2 && $("#trainingApp")) {
      trainingUI.render();
      return;
    }
    const main = $("main");
    main.classList.remove("inspecting");
    main.innerHTML =
      "<header><h1>Health</h1><div class=tabs>" +
      tabs
        .map((n, j) =>
          btn(n, "", "go(" + j + ")", j === activeTab ? "active" : ""),
        )
        .join("") +
      '</div><div class="sub end">' +
      icon("calendar-days") +
      date() +
      "</div>" +
      btn("Quick log", "plus", "logIt(0)", "primary") +
      "</header>" +
      [overview, bodyView, training, fueling, care][activeTab]();
    icons();
    if (activeTab === 2) trainingUI.render();
    if ($("canvas")) {
      const canvas = $("canvas");
      import("./studio/engine.js")
        .then((m) => {
          if (!canvas.isConnected) return;
          model = m.display(
            root,
            [
              ...new Set([
                ...workouts.map((x) => x.group),
                ...Object.entries(
                  muscleDistribution(api.snapshot().records, range),
                )
                  .filter(([, v]) => v.primary)
                  .map(([k]) => +k),
              ]),
            ],
            inspectGroup,
            Object.entries(muscleDistribution(api.snapshot().records, range))
              .filter(([, v]) => v.secondary)
              .map(([k]) => +k),
          );
          main.insertAdjacentHTML(
            "beforeend",
            "<footer>" + model.credit + "</footer>",
          );
        })
        .catch(() => {
          if ($(".loading"))
            $(".loading").textContent = "Model unavailable · Reopen online";
        });
    }
    const file = $("input[type=file]");
    if (file)
      file.onchange = () => {
        const photo = $("img.photo"),
          reader = new FileReader();
        reader.onload = () => {
          photo.src = reader.result;
          photo.hidden = false;
        };
        if (file.files[0]?.type.startsWith("image/"))
          reader.readAsDataURL(file.files[0]);
      };
  }
  function go(i) {
    activeTab = i;
    history.replaceState({ ...history.state, healthTab: i }, "");
    render();
    scrollTo(0, 0);
  }
  function expand() {
    $("main").classList.toggle("inspecting");
    model?.draw();
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("main.inspecting")) expand();
  });
  window.addEventListener("resize", () => model?.draw());
  window.healthUI = {
    go,
    logIt,
    range: (value) => {
      range = value;
      render();
    },
    muscleExercises: (id) => {
      activeTab = 2;
      render();
      trainingUI.openMuscle(id);
    },
    expand,
    changeStep,
    toggle: () =>
      immediate(
        save(
          { type: "training", paused: !paused },
          h.get("health-training"),
          today,
          "health-training",
        ),
      ),
    drink: () => immediate(api.commit({ ...api.make("water"), ml: 250 })),
    edit: (id) => {
      sync();
      const r = h.get(id);
      if (r)
        logIt(
          {
            sleep: 2,
            body: 3,
            steps: 4,
            meal: 6,
            routine: r.entry.period === "AM" ? 7 : 8,
            product: 9,
            hair: 11,
            plan: 12,
          }[r.entry.type],
          r,
        );
    },
    ...Object.fromEntries(
      ["choose", "face", "turn", "scale", "reset", "upper"].map((n) => [
        n,
        (...args) => model?.[n](...args),
      ]),
    ),
  };
  return {
    render,
    init: () => {
      activeTab = history.state?.healthTab ?? 0;
    },
    logIt,
  };
}
