import {
  nutritionSummary,
  nutritionWeek,
  nutritionRows,
  nutrientKeys,
  nutrientLabels,
  nutritionDay,
  sourceLane,
} from "./nutrition-data.js";
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const value = (v, k) =>
  v == null
    ? "—"
    : v.toLocaleString("en-IN", { maximumFractionDigits: 1 }) +
      (k === "cal" ? " kcal" : " g");
const button = (name, action, cls = "") =>
  `<button type=button data-nut="${action}" class="${cls}">${name}</button>`;
const input = (label, name, v = "", type = "text", attrs = "") =>
  `<label>${label}<input name="${name}" type="${type}" value="${esc(v ?? "")}" ${attrs}></label>`;
const category = ["Breakfast", "Lunch", "Dinner", "Snacks", "Uncategorised"];
export function createNutrition(api, root) {
  let selected = nutritionDay(),
    view = "Day",
    filter = "";
  const records = () => api.snapshot().records;
  const current = () => nutritionSummary(records(), selected),
    host = () => root.querySelector("#nutritionApp");
  async function execute(op) {
    const { planNutritionOperation } = await import("./nutrition-core.js");
    const writes = planNutritionOperation(records(), op, {
      actor: "owner",
      permissions: [
        "nutrition.read",
        "nutrition.write",
        "nutrition.targets.write",
      ],
    });
    await api.commit(...writes);
    render();
  }
  const fail = (e) =>
    api.modal("Nutrition update unavailable", `<p>${esc(e.message)}</p>`);
  function mealForm(id, templateId) {
    const rows = nutritionRows(records()),
      record = id ? rows.find((r) => r.id === id) : null,
      template = templateId ? rows.find((r) => r.id === templateId) : null,
      e = record?.entry ?? template?.entry ?? {},
      day = record?.day ?? selected;
    if (record && sourceLane(e) !== "manual") {
      api.modal(
        "Imported record",
        `<p>This record belongs to ${esc(sourceLane(e))}. Its source owns these values. To record a correction, select manual totals and log your reviewed values; manual records are never overwritten by an import.</p>`,
      );
      return;
    }
    const time = e.occurredAt
      ? new Date(Date.parse(e.occurredAt) + 19800000)
          .toISOString()
          .slice(11, 16)
      : "";
    api.modal(
      record ? "Edit meal" : "Log meal",
      `<p class=sub>Enter known values for the quantity you ate. Leave unavailable nutrients blank. Nutrient values are for the whole logged quantity and do not automatically rescale.</p>` +
        input("Meal", "Meal", e.name, "text", "required maxlength=100") +
        `<div class=nutrition-form-grid>` +
        input(
          "Date",
          "Date",
          day,
          "date",
          'required max="' + nutritionDay() + '"',
        ) +
        input("Time · IST, optional", "Time", time, "time") +
        input(
          "Quantity · optional",
          "quantity",
          e.quantity,
          "number",
          "min=0.001 max=100000 step=0.001",
        ) +
        input(
          "Serving · optional",
          "serving",
          e.serving,
          "text",
          "maxlength=120",
        ) +
        `</div><label>Meal category<select name=category>${category.map((c) => `<option ${c === (e.category ?? "Uncategorised") ? "selected" : ""}>${c}</option>`).join("")}</select></label><div class=nutrition-form-grid>` +
        nutrientKeys
          .map((k) =>
            input(
              nutrientLabels[k] + (k === "cal" ? " (kcal)" : " (g)"),
              k,
              e[k],
              "number",
              "min=0 step=0.1",
            ),
          )
          .join("") +
        `</div><label>Notes<textarea name=notes maxlength=1000>${esc(e.notes)}</textarea></label><label class=check><input type=checkbox name=estimate ${e.source?.quality === "ai-estimate" || e.estimated ? "checked" : ""}> These nutrient values are estimates</label>`,
      record ? "Save meal" : "Add meal",
      (v) =>
        execute({
          action: "meal.save",
          ...(record ? { id } : {}),
          day: v.Date,
          estimate: !!v.estimate,
          meal: {
            name: v.Meal,
            notes: v.notes,
            quantity: v.quantity === "" ? null : +v.quantity,
            serving: v.serving,
            category: v.category,
            occurredAt: v.Time ? v.Date + "T" + v.Time + ":00+05:30" : null,
            timeZone: "Asia/Kolkata",
            ...Object.fromEntries(
              nutrientKeys.map((k) => [k, v[k] === "" ? null : +v[k]]),
            ),
          },
        }),
    );
  }
  function targets() {
    const t = current().targets;
    api.modal(
      "Daily nutrition targets",
      `<p>Goal: muscle gain. Targets are optional and are not calculated from missing measurements.</p><div class=nutrition-form-grid>` +
        nutrientKeys
          .map((k) =>
            input(
              nutrientLabels[k] + (k === "cal" ? " · kcal" : " · g"),
              k,
              t[k],
              "number",
              "min=0 step=0.1",
            ),
          )
          .join("") +
        `</div><label class=check><input type=checkbox name=confirm required> Confirm these daily targets</label>`,
      "Save targets",
      (v) =>
        execute({
          action: "targets.set",
          confirm: true,
          ...Object.fromEntries(
            nutrientKeys.map((k) => [k, v[k] === "" ? null : +v[k]]),
          ),
        }),
    );
  }
  function sources() {
    const s = current();
    api.modal(
      "Authoritative totals source",
      `<p>Only one source and one representation contributes to daily totals. Other records stay in history without being counted twice.</p><label>Source<select name=lane>${s.lanes.map((l) => `<option ${l === s.lane ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label><label>Representation<select name=format><option value=meals ${s.format === "meals" ? "selected" : ""}>Individual meals</option><option value=daily-total ${s.format === "daily-total" ? "selected" : ""}>Daily nutrient totals</option></select></label><label class=check><input type=checkbox required name=confirm> Confirm totals source</label>`,
      "Use source",
      (v) =>
        execute({
          action: "source.select",
          lane: v.lane,
          format: v.format,
          confirm: true,
        }),
    );
  }
  function remove(id) {
    api.modal(
      "Delete meal?",
      `<p>This removes the meal from intake totals and preserves its record history.</p>`,
      "Delete meal",
      () => execute({ action: "meal.delete", id, confirm: true }),
    );
  }
  function templateForm(id, fromMeal) {
    const r = nutritionRows(records()).find((r) => r.id === (id ?? fromMeal)),
      e = r?.entry ?? {};
    api.modal(
      id ? "Edit reusable meal" : "Save reusable meal",
      input("Name", "name", e.name, "text", "required maxlength=100") +
        `<div class=nutrition-form-grid>` +
        input(
          "Quantity",
          "quantity",
          e.quantity,
          "number",
          "min=0.001 step=0.001",
        ) +
        input("Serving", "serving", e.serving) +
        nutrientKeys
          .map((k) =>
            input(nutrientLabels[k], k, e[k], "number", "min=0 step=0.1"),
          )
          .join("") +
        `</div><label>Notes<textarea name=notes maxlength=1000>${esc(e.notes)}</textarea></label><label class=check><input type=checkbox name=estimated ${e.estimated || e.source?.quality === "ai-estimate" ? "checked" : ""}> These nutrient values are estimates</label><p>This saves a reference only. No intake is logged until you choose to log it. Values are for the saved serving; quantities do not automatically rescale nutrients.</p>`,
      "Save reusable meal",
      (v) =>
        execute({
          action: "template.save",
          ...(id ? { id } : {}),
          template: {
            estimated: !!v.estimated,
            name: v.name,
            notes: v.notes,
            quantity: v.quantity === "" ? null : +v.quantity,
            serving: v.serving,
            ...Object.fromEntries(
              nutrientKeys.map((k) => [k, v[k] === "" ? null : +v[k]]),
            ),
          },
        }),
    );
  }
  function reusable() {
    const templates = nutritionRows(records()).filter(
      (r) => r.entry.type === "meal-template" && !r.entry.deleted,
    );
    api.modal(
      "Reusable meals",
      `<div id=nutritionTemplates>${templates.map((r) => `<div class=nutrition-template><b>${esc(r.entry.name)}</b>${button("Log", "use:" + r.id)}${button("Edit", "template:" + r.id)}${button("Delete", "deleteTemplate:" + r.id)}</div>`).join("") || "<p>No reusable meals yet. Save a recorded meal or create a reference.</p>"}${button("Create reusable meal", "newTemplate")}</div>`,
    );
    document.querySelector("#nutritionTemplates").onclick = (e) => {
      const b = e.target.closest("[data-nut]");
      if (b) action(b.dataset.nut);
    };
  }
  const sourceText = (e) =>
    !e.source
      ? "Manual · Earlier record"
      : e.source.quality === "ai-estimate"
        ? "Estimated · " + e.source.kind
        : e.source.kind === "manual"
          ? "Manual"
          : e.source.kind === "muse"
            ? "Assistant · Recorded values"
            : "Imported · " + e.source.kind;
  function mealCard(r) {
    const e = r.entry,
      time = e.occurredAt
        ? new Date(e.occurredAt).toLocaleTimeString("en-IN", {
            timeZone: e.timeZone ?? "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "Time not recorded";
    return `<article class=nutrition-meal><div><h3>${esc(e.name)}</h3><p>${esc([e.quantity != null ? e.quantity : "", e.serving].filter((x) => x !== "").join(" ")) || "Serving not provided"} · ${time}</p><div class=nutrition-meal-values>${nutrientKeys.map((k) => `<span>${nutrientLabels[k]} <b>${value(e[k], k)}</b></span>`).join("")}</div><small>${sourceText(e)}</small>${e.notes ? `<p>${esc(e.notes)}</p>` : ""}</div><div class=nutrition-row>${button("Edit", "edit:" + r.id)}${button("Delete", "delete:" + r.id)}${button("Save reusable", "fromMeal:" + r.id)}</div></article>`;
  }
  function dayPage(s) {
    return `<div class=nutrition-metrics>${nutrientKeys
      .map((k) => {
        const t = s.totals[k],
          target = s.targets[k];
        return `<section class="nutrition-metric ${k}"><small>${nutrientLabels[k]}</small><strong>${value(t.value, k)}</strong><p>${target == null ? "Target not set" : "Target " + value(target, k)}</p><p>${t.value == null ? "Not recorded" : t.missing ? t.known + " known · " + t.missing + " missing" : "Recorded intake"}</p>${target != null && target > 0 && t.value != null ? `<progress max="${Math.max(target, t.value)}" value="${t.value}" aria-label="${nutrientLabels[k]} recorded toward target"></progress>` : ""}</section>`;
      })
      .join(
        "",
      )}</div>${s.hasEstimates ? "<p class=nutrition-notice>Includes explicitly estimated values.</p>" : ""}<div class=nutrition-source><div><b>Source · ${esc(s.sourceLabel)}</b><p>${s.format === "daily-total" ? "Daily totals only · Meal names and times are not supplied" : "Individual recorded meals"}${s.lastSync ? " · Last successful import " + new Date(s.lastSync).toLocaleString("en-IN") : " · No successful external sync recorded"}</p>${s.syncStatus === "error" ? "<p role=alert>Import error · Previous successful data is retained. Review connection in Settings.</p>" : s.syncStatus === "awaiting-review" ? "<p>Import awaiting review · Not included in totals.</p>" : ""}${s.excluded.length ? `<p>${s.excluded.length} other-source/representation records excluded from totals.</p>` : ""}</div>${button("Totals source", "sources")}</div>${
      s.format === "daily-total"
        ? "<section class=nutrition-panel><h2>Daily nutrient snapshot</h2><p>No individual meals are inferred from this total.</p></section>"
        : category
            .map((c) => {
              const meals = s.included.filter(
                (r) => (r.entry.category ?? "Uncategorised") === c,
              );
              return `<section class=nutrition-category><div class=nutrition-heading><h2>${c}</h2><span>${meals.length ? meals.length + " recorded" : "Not recorded"}</span></div>${meals.map(mealCard).join("") || "<p class=nutrition-empty>No " + c.toLowerCase() + " recorded for this date.</p>"}</section>`;
            })
            .join("")
    }<section class=nutrition-panel><h2>Automatic nutrition imports</h2><p>MyFitnessPal · Not connected. Apple Health / Shortcuts · Not configured. Muse · Not connected.</p><p>Connection setup stays in Settings and requires the Phase 5.6 approval and account/device verification. Manual logging remains available.</p></section>`;
  }
  function trends() {
    const week = nutritionWeek(records(), selected);
    return `<section class=nutrition-panel><h2>Seven-day nutrition</h2><p>Actual recorded values. Missing days stay unrecorded; partial values are labelled.</p>${nutrientKeys
      .map(
        (k) =>
          `<div class=nutrition-trend><h3>${nutrientLabels[k]}</h3>${week
            .map((d) => {
              const t = d.totals[k];
              return `<div class=nutrition-trend-row><span>${d.day.slice(5)}</span><div>${t.value == null ? "<span class=nutrition-gap>Not recorded</span>" : `<meter min=0 max="${Math.max(1, ...week.map((x) => x.totals[k].value ?? 0))}" value="${t.value}" aria-label="${d.day} ${nutrientLabels[k]}"></meter>`}</div><span>${t.value == null ? "—" : value(t.value, k) + (t.missing ? " · partial" : "")}</span></div>`;
            })
            .join("")}</div>`,
      )
      .join("")}</section>`;
  }
  function history() {
    const list = nutritionRows(records())
      .filter(
        (r) =>
          ["meal", "nutrition-total"].includes(r.entry.type) &&
          !r.entry.deleted &&
          (!filter ||
            (r.entry.name ?? r.day)
              .toLowerCase()
              .includes(filter.toLowerCase())),
      )
      .sort((a, b) => b.day.localeCompare(a.day) || b.created - a.created);
    return `<section class=nutrition-panel><h2>Nutrition history</h2><label>Find meal or date<input id=nutritionSearch type=search value="${esc(filter)}"></label>${list.map((r) => `<div class=nutrition-history><div><b>${r.day} · ${r.entry.type === "meal" ? esc(r.entry.name) : "Daily nutrient snapshot"}</b><p>${sourceText(r.entry)} · ${nutrientKeys.map((k) => value(r.entry[k], k)).join(" · ")}</p></div>${button("View day", "day:" + r.day)}</div>`).join("") || "<p class=nutrition-empty>No nutrition records yet.</p>"}</section>`;
  }
  function render() {
    const el = host();
    if (!el) return;
    const s = current();
    el.innerHTML = `<div class=nutrition-shell><section class=nutrition-hero><div><span class=eyebrow>FUELING · MUSCLE GAIN</span><h2>Nourishment, simply recorded.</h2><p>Your intake and targets, without filling in what is unknown.</p></div><div class=nutrition-row>${button("Log meal", "new", "primary")}${button("Reusable meals", "reusable")}${button("Edit targets", "targets")}</div></section><div class=nutrition-toolbar><div class=nutrition-row>${button("‹", "prev")}${button("Today", "today")}${button("›", "next")}<label><span class=nutrition-sr>Nutrition date</span><input id=nutritionDate type=date value="${selected}" max="${nutritionDay()}"></label></div><div class=nutrition-row>${["Day", "Trends", "History"].map((v) => `<button type=button data-nut="view:${v}" aria-pressed="${view === v}">${v}</button>`).join("")}</div></div>${view === "Day" ? dayPage(s) : view === "Trends" ? trends() : history()}</div>`;
    el.onclick = (e) => {
      const b = e.target.closest("[data-nut]");
      if (b) action(b.dataset.nut);
    };
    el.querySelector("#nutritionDate").onchange = (e) => {
      selected = e.target.value || nutritionDay();
      render();
    };
    el.querySelector("#nutritionSearch")?.addEventListener("input", (e) => {
      filter = e.target.value;
      render();
      const q = host().querySelector("#nutritionSearch");
      q.focus();
      q.setSelectionRange(filter.length, filter.length);
    });
  }
  function action(raw) {
    const [a, id] = raw.split(":");
    if (a === "new") return mealForm();
    if (a === "edit") return mealForm(id);
    if (a === "delete") return remove(id);
    if (a === "targets") return targets();
    if (a === "sources") return sources();
    if (a === "reusable") return reusable();
    if (a === "use") return mealForm(null, id);
    if (a === "template") return templateForm(id);
    if (a === "newTemplate") return templateForm();
    if (a === "fromMeal") return templateForm(null, id);
    if (a === "deleteTemplate")
      return api.modal(
        "Delete reusable meal?",
        "<p>Recorded meals are retained.</p>",
        "Delete reference",
        () => execute({ action: "template.delete", id, confirm: true }),
      );
    if (a === "view") {
      view = id;
      return render();
    }
    if (a === "day") {
      selected = id;
      view = "Day";
      return render();
    }
    if (a === "today") {
      selected = nutritionDay();
      return render();
    }
    if (a === "prev" || a === "next") {
      const d = new Date(selected + "T12:00Z");
      d.setUTCDate(d.getUTCDate() + (a === "prev" ? -1 : 1));
      const day = d.toISOString().slice(0, 10);
      if (day <= nutritionDay()) selected = day;
      render();
    }
  }
  return {
    render,
    mealForm,
    init() {
      selected = nutritionDay();
      view = "Day";
    },
  };
}
