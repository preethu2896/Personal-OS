import {
  trainingState,
  planTrainingOperation,
  sessionSets,
  sessionDuration,
  trainingAnalytics,
  muscleDistribution,
  plannedWorkout,
  emptyPrescription,
  templateDefinitions,
  muscleNames,
  exerciseGroups,
  equipmentOptions,
  localDay,
} from "./training-core.js";
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const button = (text, act, cls = "") =>
  `<button type=button class="${cls}" data-tr="${act}">${text}</button>`;
const empty = (text) => `<p class=tr-empty>${text}</p>`;
const field = (label, name, value = "", type = "text", attrs = "") =>
  `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
const select = (label, name, values, value) =>
  `<label>${label}<select name="${name}">${values
    .map((v) => {
      const [key, text] = Array.isArray(v) ? v : [v, v];
      return `<option value="${esc(key)}" ${key === value ? "selected" : ""}>${esc(text)}</option>`;
    })
    .join("")}</select></label>`;
const clock = (ms) => {
  const s = Math.floor(Math.max(0, ms) / 1000);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};
const date = (ms) =>
  new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
const dt = (ms) => new Date(ms + 19800000).toISOString().slice(0, 16);
export function createTraining(api, root) {
  let tab = history.state?.trainingTab ?? "Dashboard",
    opened = null,
    query = "",
    equipment = "",
    group = "",
    chain = Promise.resolve(),
    routineDraft = null;
  const rows = () => api.snapshot().records,
    state = () => trainingState(rows()),
    host = () => root.querySelector("#trainingApp");
  function execute(op) {
    const job = chain.then(async () => {
      const writes = planTrainingOperation(rows(), op);
      await api.commit(...writes);
      if (op.action === "session.finish") opened = op.id;
      if (op.action === "session.discard") {
        opened = null;
        tab = "Dashboard";
      }
      render();
    });
    chain = job.catch(() => {});
    return job;
  }
  function fail(e) {
    api.modal("Training update unavailable", empty(esc(e.message)));
  }
  function send(op) {
    return execute(op).catch(fail);
  }
  function confirm(title, description, op) {
    api.modal(title, empty(description), "Confirm", () =>
      execute({ ...op, confirm: true }),
    );
  }
  function switchTab(t) {
    tab = t;
    history.replaceState({ ...history.state, trainingTab: t }, "");
    render();
  }
  const section = (title, body, actions = "") =>
    `<section class=tr-card><div class=tr-heading><h2>${title}</h2><div class=tr-actions>${actions}</div></div>${body}</section>`;
  const sessionName = (r) => esc(r.entry.name),
    routines = () =>
      state()
        .of("routine")
        .filter((r) => !r.entry.archived);
  function start(routineId, repeatId) {
    return send({
      action: "session.start",
      ...(routineId ? { routineId } : {}),
      ...(repeatId ? { repeatId } : {}),
    }).then(() => {
      opened = null;
      switchTab("Workout");
    });
  }
  function dashboard() {
    const s = state(),
      a = trainingAnalytics(rows()),
      p = plannedWorkout(rows());
    return `<section class="tr-banner ${s.paused ? "paused" : ""}"><div><span class=eyebrow>YOUR TRAINING JOURNAL</span><h2>${s.paused ? "A little space to begin again." : s.active ? "Your workout, ready to resume." : "Make room for your next session."}</h2><p>${s.paused ? "Training is paused until you choose to restart. Your records stay here." : p ? esc(p.name) + " · Planned today" : "No workout planned for today."}</p></div><div class=tr-actions>${s.paused ? button("Restart training", "restart", "primary") : s.active ? button("Resume workout", "resumeView", "primary") : button("Start workout", "start", "primary")}${!s.paused ? button("Pause training", "pauseTraining", "soft") : ""}</div><svg class=tr-art viewBox="0 0 200 140" aria-hidden=true><path d="M-10 140Q40 20 105 72T220 20V150" fill="#c8b8ec"/><path d="M-10 140Q50 70 120 108T230 65V150" fill="#95c8bd"/><g transform="rotate(-25 110 65)" fill="#516a7d"><rect x="55" y="61" width="110" height="9" rx="4"/><rect x="57" y="35" width="18" height="61" rx="5"/><rect x="146" y="35" width="18" height="61" rx="5"/><rect x="46" y="45" width="9" height="42" rx="3"/><rect x="167" y="45" width="9" height="42" rx="3"/></g></svg></section><div class=tr-stats>${[
      ["This week", a.history.length ? a.week + " sessions" : "Not recorded"],
      ["This month", a.history.length ? a.month + " sessions" : "Not recorded"],
      [
        "Working volume",
        a.history.length
          ? a.volume.toLocaleString("en-IN") + " kg"
          : "No completed workouts",
      ],
      [
        "Training state",
        s.paused ? "Paused" : (s.active?.entry.status ?? "Active"),
      ],
    ]
      .map(([n, v]) => `<div><small>${n}</small><b>${v}</b></div>`)
      .join(
        "",
      )}</div><div class=tr-columns>${section("Today & this week", weekly(), button("Edit schedule", "schedule"))}${section("Saved routines", routineList(), button("New routine", "newRoutine") + button("Templates", "templates"))}${section("Recent sessions", historyList(4), button("All history", "history"))}${section("Personal records", prList(a, 4), button("Progress", "progress"))}</div>${legacy()}`;
  }
  function weekly() {
    const s = state();
    return `<div class=tr-week>${Array.from({ length: 7 }, (_, i) => {
      const today = localDay(),
        d = new Date(today + "T00:00Z");
      d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + i);
      const key = d.toISOString().slice(0, 10),
        p = plannedWorkout(rows(), key);
      return `<div class="${key === today ? "current" : ""}"><small>${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}</small><b>${d.getUTCDate()}</b><span>${p ? esc(p.name) : "Unplanned"}</span>${button("Edit", "plan:" + key)}</div>`;
    }).join(
      "",
    )}</div>${s.paused ? empty("Schedule retained · Training paused") : ""}`;
  }
  function routineList() {
    return (
      routines()
        .map(
          (r) =>
            `<div class=tr-list><div><b>${sessionName(r)}</b><small>${esc(r.entry.split)} · ${r.entry.exercises.length} exercises</small></div><div class=tr-actions>${button("Edit", "routine:" + r.id)}${button("Start", "routineStart:" + r.id, "soft")}${button("⋯", "routineMenu:" + r.id)}</div></div>`,
        )
        .join("") ||
      empty(
        "No saved routines. Build your own, or review an optional template.",
      )
    );
  }
  function legacy() {
    const logs = rows().filter(
      (r) => r.kind === "health" && r.entry.type === "workout",
    );
    return logs.length
      ? section(
          "Earlier exercise logs",
          logs
            .map(
              (r) =>
                `<p>${esc(r.entry.name)} · ${r.day} · ${r.entry.sets} × ${r.entry.reps} · ${r.entry.load} kg</p>`,
            )
            .join("") +
            empty(
              "Original logs preserved. These have no full-session timing and are not added to session analytics.",
            ),
        )
      : "";
  }
  function historyList(limit = 1000) {
    const a = trainingAnalytics(rows());
    return (
      a.history
        .slice()
        .reverse()
        .slice(0, limit)
        .map(
          (h) =>
            `<div class=tr-list><div><b>${sessionName(h.record)}</b><small>${date(h.record.entry.started)} · ${clock(h.duration)} · ${h.sets} sets · ${h.volume} kg</small></div>${button("Review", "session:" + h.record.id)}</div>`,
        )
        .join("") ||
      empty(
        "No completed workouts. History begins with your first saved session.",
      )
    );
  }
  function prList(a, limit = 1000) {
    return (
      Object.entries(a.prs)
        .slice(0, limit)
        .map(
          ([id, p]) =>
            `<div class=tr-list><div><b>${esc(p.name)}</b><small>${[p.weight ? p.weight + " kg" : "", p.reps ? p.reps + " reps" : "", p.seconds ? p.seconds + " sec" : "", p.distance ? p.distance + " m" : ""].filter(Boolean).join(" · ")}${p.estimated1rm ? " · Estimated 1RM " + p.estimated1rm.toFixed(1) + " kg" : ""}</small></div>${button("Details", "exercise:" + id)}</div>`,
        )
        .join("") ||
      empty("No personal records yet. Only completed working sets contribute.")
    );
  }
  function workout() {
    const s = state(),
      r = opened ? s.byId.get(opened) : s.active;
    if (!r || r.entry.type !== "session")
      return section(
        "Your workout",
        empty(
          s.paused
            ? "Training is paused. Restart it before starting a workout."
            : "No unfinished workout. Start an empty session or choose a routine.",
        ),
        s.paused
          ? button("Restart training", "restart", "primary")
          : button("Start workout", "start", "primary"),
      );
    const e = r.entry,
      historical = e.status === "finished",
      complete = sessionSets(rows(), r.id).filter(
        (s) => s.entry.state === "complete",
      ).length;
    return `<section class=tr-session><div class=tr-heading><div><span class=eyebrow>${historical ? "SAVED WORKOUT" : e.status.toUpperCase() + " WORKOUT"}</span><h2>${sessionName(r)}</h2><p>${date(e.started)} · <span data-duration="${r.id}">${clock(sessionDuration(e))}</span> · ${complete} completed sets</p></div><div class=tr-actions>${button("Notes", "notes:" + r.id)}${historical ? button("Correct date & name", "correct:" + r.id) : button(e.status === "paused" ? "Resume" : "Pause", (e.status === "paused" ? "resume:" : "pause:") + r.id)}${!historical ? button("Minimize", "dashboard") : ""}</div></div>${!historical ? restPanel(r) : ""}${e.notes ? `<p>${esc(e.notes)}</p>` : ""}${e.exercises.map((ex, i) => exerciseCard(r, ex, i, historical)).join("") || empty("Choose your first exercise. No sets have been recorded.")}<div class=tr-actions>${button("Add exercise", "addExercise:" + r.id, "soft")}${historical ? button("Repeat workout", "repeat:" + r.id) + button("Save as routine", "saveRoutine:" + r.id) : button("Finish workout", "finish:" + r.id, "primary") + button("Discard", "discard:" + r.id, "danger")}</div></section>`;
  }
  function previous(ex, session) {
    const history = trainingAnalytics(rows()).history.filter(
      (h) =>
        h.record.entry.started < session.entry.started &&
        h.record.id !== session.id,
    );
    for (const h of history.reverse()) {
      const x = h.record.entry.exercises.find(
        (e) => e.exerciseId === ex.exerciseId,
      );
      if (x) {
        const sets = sessionSets(rows(), h.record.id, x.slotId).filter(
          (s) => s.entry.state === "complete",
        );
        if (sets.length)
          return (
            date(h.record.entry.started) +
            " · " +
            sets
              .map((s) =>
                [
                  s.entry.weight !== null ? s.entry.weight + " kg" : "",
                  s.entry.reps !== null ? s.entry.reps + " reps" : "",
                  s.entry.seconds ? s.entry.seconds + " sec" : "",
                  s.entry.distance ? s.entry.distance + " m" : "",
                ]
                  .filter(Boolean)
                  .join(" × "),
              )
              .join(", ")
          );
      }
    }
    return "No previous recorded performance";
  }
  function exerciseCard(session, ex, i, historical) {
    const sets = sessionSets(rows(), session.id, ex.slotId);
    return `<article class=tr-exercise><div class=tr-heading><div><h3>${i + 1}. ${esc(ex.name)}</h3><small>${esc(previous(ex, session))}</small></div><div class=tr-actions>${button("↑", "up:" + session.id + ":" + ex.slotId)}${button("↓", "down:" + session.id + ":" + ex.slotId)}${button("⋯", "exerciseMenu:" + session.id + ":" + ex.slotId)}</div></div>${ex.notes ? `<p>${esc(ex.notes)}</p>` : ""}<div class=tr-set-head><span>Set</span><span>${ex.mode === "assisted" ? "Assist kg" : ex.mode === "duration" ? "Seconds" : ex.mode === "distance" ? "Metres" : "kg" + (ex.mode === "bodyweight" ? " added" : "")}</span><span>${["duration", "distance"].includes(ex.mode) ? "Seconds" : "Reps"}</span><span>Done</span></div>${sets
      .map((r, n) => {
        const s = r.entry,
          first =
            ex.mode === "duration"
              ? "seconds"
              : ex.mode === "distance"
                ? "distance"
                : "weight",
          second = ex.mode === "distance" ? "seconds" : "reps";
        return `<div class="tr-set ${s.state}" data-set="${r.id}"><button type=button data-tr="setDetail:${session.id}:${r.id}" aria-label="Edit set ${n + 1} details">${s.kind === "warmup" ? "W" : s.kind === "drop" ? "D" : s.kind === "failure" ? "F" : n + 1}</button><input aria-label="Set ${n + 1} ${first}" type=number inputmode=decimal min=0 step=${first === "weight" ? "0.5" : "1"} value="${s[first] ?? ""}" data-key="${r.id}-${first}" data-session="${session.id}" data-setid="${r.id}" data-field="${first}"><input aria-label="Set ${n + 1} ${second}" type=number inputmode=numeric min=0 step=1 value="${s[second] ?? ""}" ${ex.mode === "duration" ? "disabled" : ""} data-key="${r.id}-${second}" data-session="${session.id}" data-setid="${r.id}" data-field="${second}"><button type=button class=tr-complete aria-label="${s.state === "complete" ? "Uncomplete" : "Complete"} set ${n + 1}" aria-pressed="${s.state === "complete"}" data-tr="complete:${session.id}:${r.id}">${s.state === "complete" ? "✓" : s.state === "skipped" || historical ? "—" : "○"}</button></div>`;
      })
      .join(
        "",
      )}<div class=tr-actions>${button("+ Add set", "addSet:" + session.id + ":" + ex.slotId)}<small>${ex.restSeconds}s rest · ${esc(ex.mode)}</small></div></article>`;
  }
  function restPanel(r) {
    const rest = state().byId.get("rest-" + r.id)?.entry,
      ms = rest?.end
        ? Math.max(0, rest.end - Date.now())
        : (rest?.remaining ?? 0);
    return `<aside class=tr-rest aria-label="Rest timer"><div><small>REST TIMER</small><b data-rest="${r.id}">${clock(ms)}</b></div><div class=tr-actions>${button("−15", "restMinus:" + r.id)}${button("+15", "restPlus:" + r.id)}${button(rest?.end ? "Pause" : rest?.remaining ? "Resume rest" : "Start 90s", (rest?.end ? "restPause:" : rest?.remaining ? "restResume:" : "restStart:") + r.id)}${button("Set", "restEdit:" + r.id)}${button("×", "restCancel:" + r.id)}</div></aside>`;
  }
  function library() {
    const list = state().library.filter(
      (e) =>
        !e.archived &&
        (!query || e.name.toLowerCase().includes(query.toLowerCase())) &&
        (!equipment || e.equipment === equipment) &&
        (!group ||
          (group === "0"
            ? e.primary.length === 0
            : e.primary.includes(+group) ||
              e.secondary.includes(+group) ||
              (group === "9" && e.primary.some((x) => [8, 18].includes(x))) ||
              (group === "6" && e.primary.includes(7)))),
    );
    return `<div class=tr-filters><label>Search exercises<input id=trSearch type=search value="${esc(query)}" placeholder="Exercise name"></label><label>Equipment<select id=trEquipment><option value="">All equipment</option>${[...new Set([...equipmentOptions, ...state().library.map((e) => e.equipment)])].map((x) => `<option ${equipment === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label><label>Muscle group<select id=trGroup><option value="">All muscles</option>${[...exerciseGroups, ...muscleNames.map((n, i) => [n, i]).filter(([n, i]) => i && !exerciseGroups.some(([, id]) => id === i))].map(([name, id]) => `<option value="${id}" ${group === String(id) ? "selected" : ""}>${name}</option>`).join("")}</select></label>${button("Custom exercise", "custom", "soft")}</div><p class=tr-muted>${list.length} reference exercises · No personal performance implied</p><div class=tr-library>${list.map((e) => `<button type=button data-tr="exercise:${e.id}"><span class=tr-muscle>${e.primary[0] ? esc(muscleNames[e.primary[0]]) : "Cardio"}</span><b>${esc(e.name)}</b><small>${esc(e.equipment)} · ${e.mode}</small></button>`).join("") || empty("No matching exercises.")}</div>`;
  }
  function spark(points, key, label) {
    if (points.length < 2)
      return empty(label + " · Record another session to compare.");
    const values = points.map((p) => p[key]),
      max = Math.max(1, ...values),
      path = values
        .map(
          (v, i) =>
            (i ? "L" : "M") +
            (10 + (i * 280) / (values.length - 1)) +
            "," +
            (86 - (v / max) * 66),
        )
        .join(" ");
    return `<figure class=tr-chart><figcaption>${label}</figcaption><svg role=img aria-label="${esc(label)}: ${values.join(", ")}" viewBox="0 0 300 104"><path d="M10 86H290" stroke="#ded9e7"/><path d="${path}" fill=none stroke="#8471ac" stroke-width=2.5/>${values.map((v, i) => `<circle cx="${10 + (i * 280) / (values.length - 1)}" cy="${86 - (v / max) * 66}" r=3 fill="#418b83"/>`).join("")}<text x=10 y=102>${points[0].date}</text><text x=290 y=102 text-anchor=end>${points.at(-1).date}</text></svg></figure>`;
  }
  function progress() {
    const a = trainingAnalytics(rows());
    return (
      section(
        "Training progress",
        a.history.length
          ? `<div class=tr-stats><div><small>Weekly frequency</small><b>${a.week} sessions</b></div><div><small>Monthly frequency</small><b>${a.month} sessions</b></div><div><small>Working volume</small><b>${a.volume} kg</b></div></div>` +
              prList(a) +
              Object.values(a.prs)
                .map((p) =>
                  section(
                    esc(p.name),
                    spark(p.points, "weight", "External weight · kg") +
                      spark(p.points, "reps", "Repetitions") +
                      p.points
                        .slice()
                        .reverse()
                        .map(
                          (v, i, list) =>
                            `<div class=tr-list><span>${v.date}</span><span>${v.weight} kg · ${v.reps} reps · ${v.volume} kg volume${i < list.length - 1 ? " · Δ " + (v.volume - list[i + 1].volume) + " kg" : ""}</span></div>`,
                        )
                        .join(""),
                  ),
                )
                .join("") +
              `<h3>Volume over time</h3>` +
              spark(a.history, "volume", "Completed working-set volume · kg") +
              a.history
                .map(
                  (h) =>
                    `<div class=tr-list><span>${h.date} · ${sessionName(h.record)}</span><b>${h.volume} kg · ${clock(h.duration)}</b></div>`,
                )
                .join("") +
              section(
                "Muscle-group distribution",
                Object.entries(muscleDistribution(rows(), "all"))
                  .map(
                    ([id, v]) =>
                      `<div class=tr-list><span>${muscleNames[id]}</span><span>${v.primary} primary · ${v.secondary} secondary set involvements</span></div>`,
                  )
                  .join("") || empty("No completed sets mapped."),
              ) +
              empty(
                "Warm-ups excluded from volume and PRs. Assisted load is not treated as lifted weight. Estimated 1RM uses Epley for 1–12 repetitions; it is not a measured maximum.",
              )
          : empty(
              "No completed workouts. Progress charts and personal records appear from actual sessions.",
            ),
      ) +
      section(
        "Bodyweight & measurements",
        rows()
          .filter((r) => r.kind === "health" && r.entry.type === "body")
          .map(
            (r) =>
              `<div class=tr-list><span>${r.day}</span><span>${Object.entries(
                r.entry,
              )
                .filter(([k]) => k !== "type")
                .map(
                  ([k, v]) =>
                    esc(k) + ": " + v + (k === "Weight" ? " kg" : " cm"),
                )
                .join(" · ")}</span></div>`,
          )
          .join("") ||
          empty("No measurements recorded. Add them in Health → Body."),
      )
    );
  }
  function render() {
    const el = host();
    if (!el) return;
    const focused = root.activeElement,
      key = focused?.dataset.key,
      selection = focused?.selectionStart;
    el.innerHTML = `<div class=tr-shell><div class=tr-tabs role=group aria-label="Training sections">${["Dashboard", "Workout", "Routines", "Exercises", "Schedule", "History", "Progress"].map((t) => button(t, "tab:" + t, t === tab ? "selected" : "")).join("")}</div><p id=trStatus role=status></p>${({ Dashboard: dashboard, Workout: workout, Routines: () => section("Your routines", routineList(), button("New routine", "newRoutine", "primary") + button("Optional templates", "templates")), Exercises: library, Schedule: () => section("Weekly training schedule", weekly(), button("Edit week", "schedule")), History: () => section("Workout history", historyList()) + legacy(), Progress: progress }[tab] ?? dashboard)()}</div>`;
    for (const b of el.querySelectorAll('[data-tr^="tab:"]'))
      b.setAttribute("aria-pressed", String(b.dataset.tr === "tab:" + tab));
    el.onclick = (e) => {
      const b = e.target.closest("[data-tr]");
      if (b) act(b.dataset.tr);
    };
    el.onchange = (e) => {
      const t = e.target;
      if (t.dataset.field) {
        const r = state().byId.get(t.dataset.setid),
          session = state().byId.get(t.dataset.session);
        const op = {
          action: "set.edit",
          id: t.dataset.session,
          setId: t.dataset.setid,
          patch: { [t.dataset.field]: t.value === "" ? null : +t.value },
        };
        if (session?.entry.status === "finished")
          confirm(
            "Correct saved set?",
            "This recalculates your workout statistics and personal records.",
            op,
          );
        else send(op);
      } else if (t.id === "trEquipment") {
        equipment = t.value;
        render();
      } else if (t.id === "trGroup") {
        group = t.value;
        render();
      }
    };
    el.querySelector("#trSearch")?.addEventListener("input", (e) => {
      query = e.target.value;
      render();
      const f = el.querySelector("#trSearch");
      f.focus();
      f.setSelectionRange(query.length, query.length);
    });
    if (key) {
      const f = [...el.querySelectorAll("[data-key]")].find(
        (x) => x.dataset.key === key,
      );
      f?.focus({ preventScroll: true });
      if (selection != null && f?.type !== "number")
        f?.setSelectionRange(selection, selection);
    }
    tick();
  }
  function maybeHistorical(id, op, title = "Correct workout?") {
    if (state().byId.get(id)?.entry.status === "finished")
      confirm(
        title,
        "This updates saved workout records and recalculates statistics.",
        op,
      );
    else send(op);
  }
  function exerciseDetails(id) {
    const ex = state().library.find((x) => x.id === id);
    if (!ex) return;
    const p = trainingAnalytics(rows()).prs[id],
      alternatives = state()
        .library.filter(
          (e) => e.id !== id && e.primary.some((m) => ex.primary.includes(m)),
        )
        .slice(0, 8);
    api.modal(
      ex.name,
      `<p>${esc(ex.equipment)} · ${esc(ex.mode)}</p><p><b>Primary:</b> ${ex.primary.map((m) => muscleNames[m]).join(", ") || "Cardio"}</p><p><b>Secondary:</b> ${ex.secondary.map((m) => muscleNames[m]).join(", ") || "None specified"}</p><p>${esc(ex.instructions)}</p><p>${p ? "Recorded PR · " + (p.weight ? p.weight + " kg · " : "") + p.reps + " reps" + (p.estimated1rm ? " · Estimated 1RM " + p.estimated1rm.toFixed(1) + " kg" : "") : "No personal performance recorded."}</p><h3>Recorded progression</h3>${p ? spark(p.points, "weight", "External weight · kg") + spark(p.points, "reps", "Repetitions") + p.points.map((x) => `<p>${x.date}: ${x.weight} kg · ${x.reps} reps · ${x.volume} kg working volume</p>`).join("") : empty("No relevant workout history.")}<h3>Alternatives</h3><p>${alternatives.map((e) => esc(e.name)).join(" · ") || "No matching alternatives."}</p>${ex.archived !== undefined ? "<div id=trCustomActions></div>" : ""}`,
    );
    if (ex.archived !== undefined) {
      const div = document.querySelector("#trCustomActions");
      div.innerHTML =
        button("Edit", "customEdit:" + id) +
        button("Archive", "customDelete:" + id);
      div.onclick = (e) => {
        const b = e.target.closest("[data-tr]");
        if (b) act(b.dataset.tr);
      };
    }
  }
  function custom(id) {
    const ex = state().library.find((e) => e.id === id) ?? {
      name: "",
      equipment: "",
      mode: "weight",
      primary: [],
      secondary: [],
      instructions: "",
      pattern: "custom",
      archived: false,
    };
    api.modal(
      id ? "Edit custom exercise" : "Custom exercise",
      field("Name", "name", ex.name, "text", "required maxlength=120") +
        field(
          "Equipment",
          "equipment",
          ex.equipment,
          "text",
          "required maxlength=80",
        ) +
        select(
          "Logging type",
          "mode",
          ["weight", "bodyweight", "assisted", "duration", "distance"],
          ex.mode,
        ) +
        `<label>Primary muscles<select name=primary multiple>${Object.entries(
          muscleNames,
        )
          .filter(([i]) => +i > 0)
          .map(
            ([i, n]) =>
              `<option value=${i} ${ex.primary.includes(+i) ? "selected" : ""}>${n}</option>`,
          )
          .join(
            "",
          )}</select></label><label>Secondary muscles<select name=secondary multiple>${Object.entries(
          muscleNames,
        )
          .filter(([i]) => +i > 0)
          .map(
            ([i, n]) =>
              `<option value=${i} ${ex.secondary.includes(+i) ? "selected" : ""}>${n}</option>`,
          )
          .join(
            "",
          )}</select></label><label>Instructions<textarea name=instructions required maxlength=4000>${esc(ex.instructions)}</textarea></label>`,
      "Save exercise",
      (v) => {
        const form = document.querySelector("dialog form"),
          selected = (n) =>
            [...form.elements[n].selectedOptions].map((x) => +x.value);
        return execute({
          action: "exercise.save",
          ...(id ? { id } : {}),
          exercise: {
            name: v.name,
            equipment: v.equipment,
            mode: v.mode,
            primary: selected("primary"),
            secondary: selected("secondary"),
            instructions: v.instructions,
            pattern: "custom",
            archived: false,
          },
        });
      },
    );
  }
  function chooseExercise(callback) {
    api.modal(
      "Choose exercise",
      '<label>Search<input type=search id=trPickSearch placeholder="Exercise name"></label><div id=trPickList></div>',
    );
    const list = document.querySelector("#trPickList");
    const draw = (q) => {
      list.innerHTML = state()
        .library.filter(
          (e) => !e.archived && e.name.toLowerCase().includes(q.toLowerCase()),
        )
        .map(
          (e) =>
            `<button class=tr-pick type=button data-id="${e.id}">${esc(e.name)} <small>${esc(e.equipment)}</small></button>`,
        )
        .join("");
      list.onclick = (e) => {
        const b = e.target.closest("[data-id]");
        if (b) callback(b.dataset.id);
      };
    };
    draw("");
    document.querySelector("#trPickSearch").oninput = (e) =>
      draw(e.target.value);
  }
  function routineEditor(id, draft) {
    routineDraft = structuredClone(
      draft ??
        (id ? state().byId.get(id)?.entry : null) ?? {
          name: "",
          split: "Custom",
          notes: "",
          exercises: [],
          archived: false,
        },
    );
    const show = () => {
      const d = routineDraft;
      api.modal(
        id ? "Edit routine" : "New routine",
        field(
          "Routine name",
          "name",
          d.name,
          "text",
          "required maxlength=120",
        ) +
          select(
            "Split",
            "split",
            ["Push", "Pull", "Legs", "Upper", "Lower", "Full body", "Custom"],
            d.split,
          ) +
          `<label>Notes<textarea name=notes maxlength=2000>${esc(d.notes)}</textarea></label><div id=trDraft>${d.exercises.map((ex, i) => `<fieldset><legend>${esc(state().library.find((e) => e.id === ex.exerciseId)?.name)}</legend><div class=tr-actions>${button("↑", "draftUp:" + i)}${button("↓", "draftDown:" + i)}${button("Remove", "draftRemove:" + i)}</div>${field("Rest seconds", "rest" + i, ex.restSeconds, "number", "min=0 max=3600 required")}${field("Exercise note", "note" + i, ex.notes)}${ex.sets.map((s, j) => `<div class=tr-target>${select("Type", "kind" + i + "_" + j, ["warmup", "working", "drop", "failure"], s.kind)}${["weight", "reps", "seconds", "distance", "rpe", "rir"].map((k) => field(k === "weight" ? "kg" : k, k + i + "_" + j, s[k] ?? "", "number", "min=0 step=0.5")).join("")}${button("Remove set", "draftSetRemove:" + i + ":" + j)}</div>`).join("")}${button("Add target set", "draftSetAdd:" + i)}</fieldset>`).join("")}</div>${button("Add exercise", "draftAdd", "soft")}`,
        "Save routine",
        () => {
          capture();
          return execute({
            action: "routine.save",
            ...(id ? { id } : {}),
            routine: routineDraft,
          });
        },
      );
      document.querySelector("dialog form").addEventListener("click", (e) => {
        const b = e.target.closest("[data-tr]");
        if (!b) return;
        capture();
        const [a, ix, jx] = b.dataset.tr.split(":"),
          i = +ix,
          j = +jx;
        if (a === "draftAdd") {
          chooseExercise((exerciseId) => {
            d.exercises.push({
              exerciseId,
              restSeconds: 90,
              notes: "",
              sets: [emptyPrescription()],
            });
            show();
          });
          return;
        }
        if (a === "draftRemove") d.exercises.splice(i, 1);
        if (a === "draftUp" && i > 0)
          [d.exercises[i - 1], d.exercises[i]] = [
            d.exercises[i],
            d.exercises[i - 1],
          ];
        if (a === "draftDown" && i < d.exercises.length - 1)
          [d.exercises[i + 1], d.exercises[i]] = [
            d.exercises[i],
            d.exercises[i + 1],
          ];
        if (a === "draftSetAdd") d.exercises[i].sets.push(emptyPrescription());
        if (a === "draftSetRemove" && d.exercises[i].sets.length > 1)
          d.exercises[i].sets.splice(j, 1);
        show();
      });
    };
    function capture() {
      const form = document.querySelector("dialog form"),
        v = Object.fromEntries(new FormData(form)),
        d = routineDraft;
      if (!form.elements.name) return;
      d.name = v.name;
      d.split = v.split;
      d.notes = v.notes;
      d.exercises.forEach((ex, i) => {
        ex.restSeconds = +v["rest" + i];
        ex.notes = v["note" + i];
        ex.sets.forEach((s, j) => {
          s.kind = v["kind" + i + "_" + j];
          for (const k of [
            "weight",
            "reps",
            "seconds",
            "distance",
            "rpe",
            "rir",
          ])
            s[k] = v[k + i + "_" + j] === "" ? null : +v[k + i + "_" + j];
        });
      });
    }
    show();
  }
  function templates() {
    api.modal(
      "Optional routine templates",
      empty(
        "Reference starting points. Nothing is assigned until you review and save it.",
      ) +
        "<div id=trTemplates>" +
        templateDefinitions
          .map((t, i) => button(t.name, "template:" + i))
          .join("") +
        "</div>",
    );
    document.querySelector("#trTemplates").onclick = (e) => {
      const b = e.target.closest("[data-tr]");
      if (!b) return;
      const t = templateDefinitions[+b.dataset.tr.split(":")[1]];
      routineEditor(null, {
        name: t.name,
        split: t.name,
        notes: "",
        archived: false,
        exercises: t.exercises.map((exerciseId) => ({
          exerciseId,
          restSeconds: 90,
          notes: "",
          sets: Array.from({ length: 3 }, emptyPrescription),
        })),
      });
    };
  }
  function scheduleEditor(single) {
    const s = state(),
      days =
        s.of("schedule")[0]?.entry.days ??
        Array.from({ length: 7 }, (_, day) => ({
          day,
          routineId: null,
          rest: false,
          notes: "",
        })),
      choices = [
        ["", "Unplanned"],
        ["rest", "Rest day"],
        ...routines().map((r) => [r.id, r.entry.name]),
      ];
    if (single) {
      const p = plannedWorkout(rows(), single);
      api.modal(
        "Workout plan · " + single,
        select(
          "Plan",
          "plan",
          choices,
          p?.rest ? "rest" : (p?.routine?.id ?? ""),
        ) + field("Notes", "notes", p?.notes ?? ""),
        "Save plan",
        (v) =>
          execute({
            action: "plan.save",
            date: single,
            routineId: ["", "rest"].includes(v.plan) ? null : v.plan,
            rest: v.plan === "rest",
            notes: v.notes,
          }),
      );
      return;
    }
    api.modal(
      "Weekly schedule",
      days
        .map(
          (d) =>
            select(
              [
                "Sunday",
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
              ][d.day],
              "day" + d.day,
              choices,
              d.rest ? "rest" : (d.routineId ?? ""),
            ) + field("Note", "note" + d.day, d.notes),
        )
        .join(""),
      "Save week",
      (v) =>
        execute({
          action: "schedule.save",
          days: days.map((d) => ({
            day: d.day,
            routineId: ["", "rest"].includes(v["day" + d.day])
              ? null
              : v["day" + d.day],
            rest: v["day" + d.day] === "rest",
            notes: v["note" + d.day],
          })),
        }),
    );
  }
  function act(command) {
    const [a, id, slot] = command.split(":"),
      s = state();
    if (a === "tab") return switchTab(id);
    if (a === "dashboard") return switchTab("Dashboard");
    if (a === "restart" || a === "pauseTraining")
      return confirm(
        a === "restart" ? "Restart training?" : "Pause training?",
        a === "restart"
          ? "Enable starting workouts. No history will be generated."
          : "Your unfinished workout and rest timer will pause. Restart manually when ready.",
        { action: "control.set", paused: a !== "restart" },
      );
    if (a === "start") return start();
    if (a === "resumeView") {
      opened = null;
      return switchTab("Workout");
    }
    if (a === "routineStart") return start(id);
    if (a === "repeat") return start(null, id);
    if (a === "newRoutine") return routineEditor();
    if (a === "routine") return routineEditor(id);
    if (a === "templates") return templates();
    if (a === "schedule") return scheduleEditor();
    if (a === "plan") return scheduleEditor(id);
    if (a === "history") return switchTab("History");
    if (a === "progress") return switchTab("Progress");
    if (a === "routineMenu") {
      api.modal(
        "Routine actions",
        "<div id=trRoutineMenu>" +
          button("Duplicate", "duplicate:" + id) +
          button("Delete routine", "deleteRoutine:" + id, "danger") +
          "</div>",
      );
      document.querySelector("#trRoutineMenu").onclick = (e) => {
        const b = e.target.closest("[data-tr]");
        if (b) act(b.dataset.tr);
      };
      return;
    }
    if (a === "duplicate")
      return api.modal(
        "Duplicate routine",
        field(
          "Name",
          "name",
          s.byId.get(id).entry.name + " copy",
          "text",
          "required",
        ),
        "Duplicate",
        (v) => execute({ action: "routine.duplicate", id, name: v.name }),
      );
    if (a === "deleteRoutine")
      return confirm(
        "Delete routine?",
        "Existing workout history is preserved. This routine will no longer be available for scheduling.",
        { action: "routine.delete", id },
      );
    if (a === "custom") return custom();
    if (a === "customEdit") return custom(id);
    if (a === "customDelete")
      return confirm(
        "Archive exercise?",
        "Existing workout snapshots remain intact.",
        { action: "exercise.delete", id },
      );
    if (a === "exercise") return exerciseDetails(id);
    if (a === "session") {
      opened = id;
      return switchTab("Workout");
    }
    if (a === "pause" || a === "resume")
      return send({ action: "session." + a, id });
    if (a === "finish" || a === "discard")
      return confirm(
        a === "finish" ? "Finish workout?" : "Discard recorded progress?",
        a === "finish"
          ? "Save completed sets. Unfinished sets are shown as skipped and excluded from statistics."
          : "This removes the session from history and statistics. Recorded sets remain in audit history.",
        { action: "session." + (a === "finish" ? "finish" : "discard"), id },
      );
    if (a === "notes") {
      const r = s.byId.get(id);
      return api.modal(
        "Workout notes",
        field("Name", "name", r.entry.name, "text", "required maxlength=120") +
          `<label>Notes<textarea name=notes maxlength=2000>${esc(r.entry.notes)}</textarea></label>` +
          (r.entry.status === "finished"
            ? "<label><input name=confirm type=checkbox required> Confirm historical correction</label>"
            : ""),
        "Save notes",
        (v) =>
          execute({
            action: "session.notes",
            id,
            name: v.name,
            notes: v.notes,
            ...(v.confirm ? { confirm: true } : {}),
          }),
      );
    }
    if (a === "correct") {
      const r = s.byId.get(id);
      return api.modal(
        "Correct saved workout",
        field("Name", "name", r.entry.name, "text", "required") +
          field(
            "Started · IST",
            "started",
            dt(r.entry.started),
            "datetime-local",
            "required",
          ) +
          field(
            "Finished · IST",
            "ended",
            dt(r.entry.ended),
            "datetime-local",
            "required",
          ) +
          `<label>Notes<textarea name=notes>${esc(r.entry.notes)}</textarea></label><label><input name=confirm type=checkbox required> Confirm historical correction</label>`,
        "Save correction",
        (v) =>
          execute({
            action: "session.correct",
            id,
            name: v.name,
            notes: v.notes,
            started: Date.parse(v.started + ":00+05:30"),
            ended: Date.parse(v.ended + ":00+05:30"),
            confirm: true,
          }),
      );
    }
    if (a === "saveRoutine")
      return api.modal(
        "Save workout as routine",
        field("Name", "name", s.byId.get(id).entry.name, "text", "required"),
        "Save routine",
        (v) => execute({ action: "routine.fromSession", id, name: v.name }),
      );
    if (a === "addExercise")
      return chooseExercise((exerciseId) => {
        api.dismiss();
        maybeHistorical(id, { action: "session.exercise.add", id, exerciseId });
      });
    if (a === "up" || a === "down") {
      const ex = s.byId.get(id).entry.exercises,
        ix = ex.findIndex((e) => e.slotId === slot),
        to = ix + (a === "up" ? -1 : 1);
      if (to < 0 || to >= ex.length) return;
      const slots = ex.map((e) => e.slotId);
      [slots[ix], slots[to]] = [slots[to], slots[ix]];
      return maybeHistorical(id, {
        action: "session.exercise.reorder",
        id,
        slots,
      });
    }
    if (a === "exerciseMenu") {
      const r = s.byId.get(id),
        ex = r.entry.exercises.find((e) => e.slotId === slot);
      api.modal(
        ex.name,
        field(
          "Rest seconds",
          "rest",
          ex.restSeconds,
          "number",
          "min=0 max=3600",
        ) +
          `<label>Notes<textarea name=notes>${esc(ex.notes)}</textarea></label><div id=trExMenu>${button("Replace exercise", "replace:" + id + ":" + slot)}${button("Remove exercise", "removeExercise:" + id + ":" + slot, "danger")}</div>` +
          (r.entry.status === "finished"
            ? "<label><input name=confirm type=checkbox required> Confirm historical correction</label>"
            : ""),
        "Save",
        (v) =>
          execute({
            action: "session.exercise.configure",
            id,
            slotId: slot,
            restSeconds: +v.rest,
            notes: v.notes,
            ...(v.confirm ? { confirm: true } : {}),
          }),
      );
      document.querySelector("#trExMenu").onclick = (e) => {
        const b = e.target.closest("[data-tr]");
        if (b) act(b.dataset.tr);
      };
      return;
    }
    if (a === "replace")
      return chooseExercise((exerciseId) =>
        confirm(
          "Replace exercise?",
          "Its recorded sets will be removed from statistics.",
          { action: "session.exercise.replace", id, slotId: slot, exerciseId },
        ),
      );
    if (a === "removeExercise")
      return confirm(
        "Remove exercise?",
        "Its recorded sets will be excluded from this workout.",
        { action: "session.exercise.remove", id, slotId: slot },
      );
    if (a === "addSet")
      return maybeHistorical(id, { action: "set.add", id, slotId: slot });
    if (a === "complete") {
      const r = s.byId.get(slot);
      return maybeHistorical(id, {
        action: "set.edit",
        id,
        setId: slot,
        patch: { state: r.entry.state === "complete" ? "pending" : "complete" },
      });
    }
    if (a === "setDetail") {
      const r = s.byId.get(slot),
        e = r.entry;
      api.modal(
        "Set details",
        select(
          "Set type",
          "kind",
          ["warmup", "working", "drop", "failure"],
          e.kind,
        ) +
          select(
            "State",
            "state",
            ["pending", "complete", "skipped"],
            e.state,
          ) +
          field(
            "RPE · optional",
            "rpe",
            e.rpe ?? "",
            "number",
            "min=1 max=10 step=0.5",
          ) +
          field(
            "Reps in reserve · optional",
            "rir",
            e.rir ?? "",
            "number",
            "min=0 max=20 step=0.5",
          ) +
          (s.byId.get(id).entry.status === "finished"
            ? "<label><input name=confirm type=checkbox required> Confirm historical correction</label>"
            : "") +
          `<div id=trSetRemove>${button("Remove set", "removeSet:" + id + ":" + slot, "danger")}</div>`,
        "Save set",
        (v) =>
          execute({
            action: "set.edit",
            id,
            setId: slot,
            patch: {
              kind: v.kind,
              state: v.state,
              rpe: v.rpe === "" ? null : +v.rpe,
              rir: v.rir === "" ? null : +v.rir,
            },
            ...(v.confirm ? { confirm: true } : {}),
          }),
      );
      document.querySelector("#trSetRemove").onclick = () =>
        confirm(
          "Remove set?",
          "Completed sets will be excluded from statistics.",
          { action: "set.remove", id, setId: slot },
        );
      return;
    }
    if (a === "restEdit")
      return api.modal(
        "Rest timer",
        field("Seconds", "seconds", 90, "number", "required min=1 max=3600"),
        "Start rest",
        (v) => execute({ action: "rest.start", id, seconds: +v.seconds }),
      );
    if (a.startsWith("rest")) {
      const op = {
        restMinus: { action: "rest.adjust", seconds: -15 },
        restPlus: { action: "rest.adjust", seconds: 15 },
        restPause: { action: "rest.pause" },
        restResume: { action: "rest.resume" },
        restStart: { action: "rest.start", seconds: 90 },
        restCancel: { action: "rest.cancel" },
      }[a];
      if (op) return send({ ...op, id });
    }
  }
  function tick() {
    if (!host()) return;
    for (const el of root.querySelectorAll("[data-duration]")) {
      const r = state().byId.get(el.dataset.duration);
      if (r) el.textContent = clock(sessionDuration(r.entry));
    }
    for (const el of root.querySelectorAll("[data-rest]")) {
      const r = state().byId.get("rest-" + el.dataset.rest)?.entry;
      el.textContent = clock(
        r?.end ? Math.max(0, r.end - Date.now()) : (r?.remaining ?? 0),
      );
    }
  }
  setInterval(tick, 1000);
  return {
    render,
    openMuscle(id) {
      group = String(id);
      switchTab("Exercises");
    },
    init() {
      tab = history.state?.trainingTab ?? "Dashboard";
    },
  };
}
