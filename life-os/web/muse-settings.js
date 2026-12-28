// Owner Settings only. Raw credential lives only in this closure, never DOM/storage/logs.
export function createMuseSettings(modal) {
  const node = document.createElement("div");
  node.id = "museSettings";
  let state = null,
    raw = null,
    pending = null,
    registered = false,
    epoch = 0,
    busy = false,
    loaded = false;
  const esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const date = (v) =>
    v
      ? new Date(v).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "short",
        }) + " IST"
      : "Never";
  const titles = {
    enroll: "Create credential",
    rotate: "Rotate credential",
    permissions: "Save permissions",
    revoke: "Disconnect and revoke",
    enable: "Re-enable access",
    disable: "Disable access",
    refresh: "Refresh status",
    copy: "Copy credential for Muse Vault",
    clear: "Clear memory and clipboard",
    retry: "Retry registration",
    reset: "Discard edits",
  };
  const labels = {
    "apple-health": "Apple Health",
    "gmail-personal": "Personal Gmail",
    "gmail-korvio": "Korvio Gmail",
    "google-calendar": "Google Calendar",
  };
  const name = (x) => labels[x] ?? x.charAt(0).toUpperCase() + x.slice(1);
  const button = (op, style = "soft", disabled = false) =>
    `<button type=button class="${style}" data-action="${op}" ${disabled ? "disabled" : ""}>${titles[op]}</button>`;
  const saved = () =>
    state.grants.map((g) => g.resource + ":" + g.action).sort();
  const draft = () =>
    Array.from(
      node.querySelectorAll("[data-scope]:checked"),
      (x) => x.dataset.scope,
    ).sort();
  const dirty = () =>
    state && JSON.stringify(saved()) !== JSON.stringify(draft());
  function notify(text, error = false, show = true) {
    const box = node.querySelector("[role=status]");
    if (!box) return;
    box.textContent = text;
    box.classList.toggle("problem", error);
    if (show)
      setTimeout(() => {
        if (box.isConnected) box.scrollIntoView({ block: "nearest" });
      }, 80);
  }
  function render() {
    const open = new Set(
      [...node.querySelectorAll("details[open]")].map((d) => d.id),
    );
    const status = !state
      ? "Unavailable"
      : state.hasCredential
        ? state.enabled
          ? state.lastSuccessfulConnection
            ? "Connected"
            : "Awaiting verification"
          : "Disabled"
        : state.revoked
          ? "Revoked"
          : "Not configured";
    const hint = {
      "Not configured":
        "Create a credential, then save it in Muse Secure Vault.",
      Revoked:
        "Access and grants were removed. Create a new credential to reconnect.",
      Disabled:
        "Access is paused. Re-enable to use the same credential and saved permissions.",
      Connected: "Review what Muse can read and change below.",
      "Awaiting verification":
        "Save the credential in Muse Secure Vault, ask Muse to check Life OS status, then refresh here.",
      Unavailable: "Reconnect and refresh to check access.",
    };
    node.innerHTML = `<div class=museLine><strong class="${status === "Connected" ? "online" : ""}">${status}</strong>${button("refresh")}</div>
    <div role=status aria-live=polite></div>
    ${state ? `<small>Credential · ${state.hasCredential ? "Configured" : status}<br>Last successful connection · ${esc(date(state.lastSuccessfulConnection))}</small>` : ""}
    <div class=museHint><p>${hint[status]}</p>
    ${!raw && status === "Awaiting verification" ? "<p>Only a verifier is saved. If you lost the credential, rotate it under Manage connection.</p>" : ""}
    ${state && !state.hasCredential ? button("enroll", "primary", !!raw) : ""}
    ${raw ? `<p>Paste only in Secure Vault. Leaving Settings or reloading loses this copy.</p><div class=museButtons>${registered ? button("copy", "primary") : button("retry", "primary")}${button("clear")}</div>` : ""}</div>
    ${
      state
        ? `<div><div class=scopeRow><span>Permissions</span><small>Read</small><small>Write</small></div>
    ${state.capabilities
      .filter((m) => m.implemented)
      .map(
        ({ resource: r }) =>
          `<div class=scopeRow><span>${esc(name(r))}</span>${["read", "write"].map((a) => `<label><input type=checkbox aria-label="${name(a)} ${name(r)}" data-scope="${r}:${a}" ${saved().includes(r + ":" + a) ? "checked" : ""} ${state.hasCredential ? "" : "disabled"}></label>`).join("")}</div>`,
      )
      .join("")}</div>
    <small>${saved().length} of 6 saved${state.hasCredential && !state.enabled ? " · Access paused" : ""}</small>
    <div class=museButtons id=saveRow hidden><strong>Unsaved changes</strong>${button("permissions", "primary")}${button("reset")}</div>
    <details id=upcoming><summary>Upcoming permissions</summary><p>${state.capabilities
      .filter((m) => !m.implemented)
      .map((m) => esc(name(m.resource)))
      .join(" · ")}</p></details>
    ${state.hasCredential ? `<details id=manage><summary>Manage connection</summary><p>Credentials cannot be recovered. Rotation immediately replaces the current credential.</p><div class=museButtons>${button(state.enabled ? "disable" : "enable")}${button("rotate", "soft", !!raw)}${button("revoke", "danger")}</div></details>` : ""}
    <details id=history><summary>Activity history</summary><div class=activity>${state.activity.map((a) => `<p>${esc(titles[a.action] || name(a.action))} · ${esc(name(a.resource))} · ${esc(a.status)}<br><small>${esc(date(a.at_ms))}</small></p>`).join("") || "<p>No activity recorded.</p>"}</div></details>`
        : ""
    }`;
    for (const d of node.querySelectorAll("details")) d.open = open.has(d.id);
  }
  node.addEventListener("change", () => {
    node.querySelector("#saveRow").hidden = !dirty();
    notify("", false, false);
  });
  async function request(command) {
    const r = await fetch("/api/muse/settings", {
      method: command ? "POST" : "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
      headers: command ? { "Content-Type": "application/json" } : {},
      ...(command ? { body: JSON.stringify(command) } : {}),
    });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      if (r.status === 409)
        throw Object.assign(Error("Conflict"), { conflict: true });
      throw Error(
        e.error === "configuration_conflict"
          ? "Settings changed elsewhere. Refresh before making another change."
          : "Settings request failed (" +
              r.status +
              "). No credential is displayed.",
      );
    }
    return r.json();
  }
  function forget() {
    raw = null;
    pending = null;
    registered = false;
  }
  function leave() {
    epoch++;
    forget();
    busy = false;
    loaded = false;
    state = null;
    render();
  }
  async function run(op) {
    if (busy) return;
    const n = epoch;
    busy = true;
    const current = node.querySelector('[data-action="' + op + '"]');
    if (current)
      current.textContent = op === "refresh" ? "Checking…" : "Saving…";
    node.inert = true;
    node.setAttribute("aria-busy", "true");
    try {
      if (op === "refresh") {
        const next = await request();
        if (n !== epoch) return;
        if (
          raw &&
          (!next.hasCredential || (state && state.revision !== next.revision))
        )
          forget();
        state = next;
        loaded = true;
        render();
        if (current) notify("Status refreshed.", false, false);
        return;
      }
      let command;
      if (op === "enroll" || op === "rotate") {
        if (
          !isSecureContext ||
          !crypto.subtle ||
          !navigator.clipboard?.writeText
        )
          throw Error("Use a secure browser with clipboard access.");
        const bytes = crypto.getRandomValues(new Uint8Array(48));
        raw =
          "los_muse_" +
          btoa(String.fromCharCode(...bytes))
            .replaceAll("+", "-")
            .replaceAll("/", "_");
        bytes.fill(0);
        const input = new TextEncoder().encode(raw);
        const digest = new Uint8Array(
          await crypto.subtle
            .digest("SHA-256", input)
            .finally(() => input.fill(0)),
        );
        if (n !== epoch) {
          digest.fill(0);
          return;
        }
        pending = {
          operation: op,
          requestId: crypto.randomUUID(),
          expectedRevision: state.revision,
          credentialId: crypto.randomUUID(),
          verifier: [...digest]
            .map((x) => x.toString(16).padStart(2, "0"))
            .join(""),
          confirm: true,
        };
        digest.fill(0);
      }
      if (op === "retry" || op === "enroll" || op === "rotate")
        command = pending;
      else
        command = {
          operation: op,
          requestId: crypto.randomUUID(),
          expectedRevision: state.revision,
          confirm: true,
          ...(op === "permissions"
            ? {
                grants: draft().map((x) => {
                  const [resource, action] = x.split(":");
                  return { resource, action };
                }),
              }
            : {}),
        };
      const next = await request(command);
      if (n !== epoch) return;
      state = next;
      if (command === pending) {
        registered = true;
        pending = null;
      }
      if (op === "revoke") forget();
      render();
      notify(
        {
          permissions: "Permissions saved.",
          disable: "Access disabled.",
          enable: "Access re-enabled.",
          revoke: "Access revoked and permissions removed.",
        }[op] || "Registration confirmed. Copy your credential to Muse Vault.",
      );
    } catch (e) {
      if (n !== epoch) return;
      if (op === "refresh") {
        state = null;
        loaded = false;
        render();
        notify(
          "Connection error. Could not check Muse access. Refresh when online.",
          true,
          false,
        );
      } else {
        if (e.conflict) {
          forget();
          state = null;
          loaded = false;
          render();
        } else if (pending) render();
        notify(
          (e.conflict
            ? "Settings changed elsewhere. Refresh before trying again."
            : e.message) +
            (pending
              ? " Registration unconfirmed. Retry this registration."
              : ""),
          true,
        );
      }
    } finally {
      if (n === epoch) {
        node.inert = false;
        busy = false;
        node.removeAttribute("aria-busy");
        if (current?.isConnected) current.textContent = titles[op];
      }
    }
  }
  node.addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-action]");
    if (!b || busy || b.disabled) return;
    const op = b.dataset.action;
    if (op === "clear" || op === "copy") {
      if (op === "copy" && (!raw || !registered)) return;
      if (op === "clear") {
        const edits = draft();
        forget();
        render();
        if (state) {
          for (const input of node.querySelectorAll("[data-scope]"))
            input.checked = edits.includes(input.dataset.scope);
          node.querySelector("#saveRow").hidden = !dirty();
        }
      }
      try {
        await navigator.clipboard.writeText(
          op === "copy" ? raw : "Life OS clipboard cleared",
        );
        notify(
          op === "copy"
            ? "Copied. Paste in Muse Secure Vault, then clear here."
            : "Memory cleared and clipboard overwritten. Access remains unchanged.",
        );
      } catch {
        notify(
          op === "copy"
            ? "Copy blocked. Allow clipboard access and try again."
            : "Memory cleared. Copy harmless text to overwrite the clipboard.",
          true,
        );
      }
      return;
    }
    if (op === "reset") {
      render();
      return;
    }
    if (dirty() && op !== "permissions") {
      notify("Save or discard your permission edits first.", true);
      return;
    }
    if (pending && op !== "retry") {
      notify("Retry registration or clear this handoff first.", true);
      return;
    }
    if (op === "refresh" || op === "retry") return run(op);
    if (!state) return;
    const details = {
      permissions:
        "Allow only these permissions: " +
        (draft()
          .map((s) => s.split(":").map(name).join(" · "))
          .join(", ") || "none") +
        ". All other permissions will be removed.",
      rotate:
        "The existing credential will immediately stop working. Access will be enabled with your saved permissions. Save the new credential in Muse Secure Vault.",
      enroll:
        "Create persistent access for Muse. Data permissions start off until you grant them.",
      disable:
        "Pause all Muse access. Keep this credential and saved permissions.",
      enable: "Resume access with this credential and the saved permissions.",
      revoke:
        "Permanently invalidate the credential and remove every Muse permission. Reconnecting requires a new credential.",
    };
    const revision = state.revision,
      selection = draft().join(),
      n = epoch;
    modal(
      titles[op] + "?",
      "<p>" + esc(details[op]) + "</p>",
      titles[op],
      async () => {
        if (
          n !== epoch ||
          state?.revision !== revision ||
          draft().join() !== selection ||
          busy
        )
          throw Error("Review the latest settings first.");
        const submit = document.querySelector(
          "dialog[open] button[type=submit]",
        );
        if (submit) {
          submit.disabled = true;
          submit.textContent = "Saving…";
        }
        await run(op);
      },
    );
  });
  const load = () => {
    if (!loaded && !busy) {
      node.inert = false;
      node.textContent = "Checking Muse access…";
      run("refresh");
    }
  };
  window.addEventListener("pagehide", leave);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && node.isConnected) load();
  });
  render();
  return { node, load, leave };
}
