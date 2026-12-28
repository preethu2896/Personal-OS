// Owner Settings only. Raw credential lives only in this closure, never DOM/storage/logs.
export function createMuseSettings() {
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
  const date = (v) => (v ? new Date(v).toLocaleString() : "Never");
  function message(s) {
    const n = node.querySelector("[role=status]");
    if (n) n.textContent = s;
  }
  function render() {
    node.innerHTML = `<style>#museSettings{overflow-wrap:anywhere}#museSettings button{min-height:44px;margin:4px 4px 4px 0}#museSettings label{display:flex;align-items:center;gap:10px;min-height:44px}#museSettings input{width:22px;height:22px;flex-shrink:0}#museSettings fieldset{min-width:0;border:1px solid #ddd9e8;border-radius:10px;margin:12px 0;padding:10px}#museSettings .muse-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#museSettings small{display:block;line-height:1.5}#museSettings button:focus-visible{outline:3px solid #5864be}</style>
  <p><strong>${esc(state?.status ?? "Unavailable")}</strong></p><small>Last successful connection: ${esc(date(state?.lastSuccessfulConnection))}</small><p>Data assistant only. No Git, deployment, administration or direct database access. Provider synchronization is not connected.</p>
  <div class=muse-grid>${(state?.capabilities ?? []).map((m) => `<fieldset><legend>${esc(m.resource)}</legend>${["read", "write"].map((a) => `<label><input type=checkbox data-scope="${esc(m.resource)}:${a}" ${m.implemented ? "" : "disabled"} ${state?.grants.some((g) => g.resource === m.resource && g.action === a) ? "checked" : ""}>${a}${m.implemented ? "" : " · unavailable"}</label>`).join("")}</fieldset>`).join("")}</div>
  <label><input id=museConfirm type=checkbox>I approve this access change</label>
  <div><button type=button data-action=permissions ${!state?.hasCredential ? "disabled" : ""}>Save permissions</button><button type=button data-action=${state?.enabled ? "disable" : "enable"} ${!state?.hasCredential ? "disabled" : ""}>${state?.enabled ? "Disable access" : "Enable access"}</button></div>
  <div><button type=button data-action=${state?.hasCredential ? "rotate" : "enroll"} ${raw || !state ? "disabled" : ""}>${state?.hasCredential ? "Rotate credential" : "Create credential"}</button><button type=button data-action=revoke ${!state?.hasCredential ? "disabled" : ""}>Disconnect and revoke</button><button type=button data-action=refresh>Refresh status</button></div>
  ${raw ? `<fieldset><legend>Secure Muse handoff</legend><p>The credential is hidden and only in memory. Paste only into Muse’s secure entry page. It persists until revoked; no hourly setup.</p><button type=button data-action=copy ${registered ? "" : "disabled"}>Copy credential for Muse Vault</button>${pending && !registered ? "<button type=button data-action=retry>Retry registration</button>" : ""}<button type=button data-action=clear>Clear memory and clipboard</button><small>Switching apps preserves this handoff. Refresh or leaving Settings loses it. If lost, rotate; never save a recovery copy. Clipboard/memory erasure is best effort.</small></fieldset>` : ""}
  <p role=status aria-live=polite></p><details><summary>Sanitized activity history</summary>${state?.activity.length ? state.activity.map((a) => `<p>${esc(date(a.at_ms))} · ${esc(a.resource)} / ${esc(a.action)} · ${esc(a.status)}</p>`).join("") : "<p>No assistant activity recorded.</p>"}</details>`;
  }
  async function request(command) {
    const r = await fetch("/api/muse/settings", {
      method: command ? "POST" : "GET",
      cache: "no-store",
      headers: command ? { "Content-Type": "application/json" } : {},
      ...(command ? { body: JSON.stringify(command) } : {}),
    });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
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
  async function refresh() {
    try {
      state = await request();
      loaded = true;
      render();
    } catch {
      state = null;
      loaded = false;
      render();
      message(
        "Unavailable · reconnect to manage access. No saved status is assumed.",
      );
    }
  }
  async function submit(command) {
    state = await request(command);
    render();
  }
  function clearMemory() {
    epoch++;
    raw = null;
    pending = null;
    registered = false;
    render();
  }
  node.addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-action]");
    if (!b || busy) return;
    const op = b.dataset.action;
    if (op === "copy") {
      if (!raw || !registered) return;
      try {
        await navigator.clipboard.writeText(raw);
        message(
          "Copied. Paste only into Muse Secure Vault, then return and Clear.",
        );
      } catch {
        message(
          "Copy blocked. Tap again; no display/download fallback is available.",
        );
      }
      return;
    }
    if (op === "clear") {
      const copy = navigator.clipboard?.writeText(
        "Life OS credential clipboard cleared",
      );
      clearMemory();
      try {
        await copy;
        message(
          copy
            ? "Memory cleared; clipboard overwritten. This does not revoke the credential."
            : "Memory cleared. Copy harmless text manually to replace the clipboard.",
        );
      } catch {
        message(
          "Memory cleared. Clipboard overwrite blocked: copy harmless text manually.",
        );
      }
      return;
    }
    if (op === "refresh") {
      await refresh();
      return;
    }
    if (op !== "retry" && !state) {
      message("Refresh server status before changing access.");
      return;
    }
    if (op !== "retry" && !node.querySelector("#museConfirm")?.checked) {
      message("Confirm this access change first.");
      return;
    }
    if (!navigator.onLine) {
      message("Offline · access changes require a verified server response.");
      return;
    }
    busy = true;
    try {
      if (op === "enroll" || op === "rotate") {
        if (
          !isSecureContext ||
          !crypto.subtle ||
          !navigator.clipboard?.writeText
        )
          throw Error("Secure Web Crypto and clipboard support are required.");
        const n = ++epoch,
          bytes = crypto.getRandomValues(new Uint8Array(48));
        raw =
          "los_muse_" +
          btoa(String.fromCharCode(...bytes))
            .replaceAll("+", "-")
            .replaceAll("/", "_");
        bytes.fill(0);
        const input = new TextEncoder().encode(raw);
        let digest;
        try {
          digest = new Uint8Array(await crypto.subtle.digest("SHA-256", input));
        } finally {
          input.fill(0);
        }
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
        state = await request(pending);
        registered = true;
        pending = null;
        render();
        message(
          "Registered. No data permissions are granted automatically. Copy only into Muse Vault.",
        );
      } else if (op === "retry" && pending) {
        state = await request(pending);
        pending = null;
        registered = true;
        render();
        message("Registration verified. Copy only into Muse Vault.");
      } else {
        const grants = [
          ...node.querySelectorAll("[data-scope]:checked:not(:disabled)"),
        ].map((x) => {
          const [resource, action] = x.dataset.scope.split(":");
          return { resource, action };
        });
        await submit({
          operation: op,
          requestId: crypto.randomUUID(),
          expectedRevision: state.revision,
          confirm: true,
          ...(op === "permissions" ? { grants } : {}),
        });
        if (op === "revoke") clearMemory();
        message("Saved · verified by server.");
      }
    } catch (e) {
      render();
      message(
        e.message +
          (raw && !registered
            ? " Registration is unconfirmed; retry the same registration."
            : ""),
      );
    } finally {
      busy = false;
    }
  });
  window.addEventListener("pagehide", clearMemory);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) clearMemory();
  });
  render();
  return {
    node,
    load: () => {
      if (!loaded) refresh();
    },
    leave: () => {
      clearMemory();
      loaded = false;
    },
  };
}
