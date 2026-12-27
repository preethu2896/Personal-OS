// A write and its outbox command commit together. replica and receipts model
// the other end only on this device. Neither is a remote backup.
const stores = ["records", "queue", "replica", "receipts", "meta"];
function request(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function openJournal(name = "life-os-today-v1") {
  const opening = indexedDB.open(name, 2);
  opening.onupgradeneeded = () => {
    for (const store of stores)
      if (!opening.result.objectStoreNames.contains(store))
        opening.result.createObjectStore(
          store,
          store === "queue" ? { autoIncrement: true } : { keyPath: "id" },
        );
  };
  const db = await request(opening);
  db.onversionchange = () => db.close();
  async function transaction(names, mode, run) {
    const tx = db.transaction(names, mode);
    const done = new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error ?? new Error("Write cancelled"));
    });
    try {
      const result = await run((name) => tx.objectStore(name));
      await done;
      return result;
    } catch (error) {
      try {
        tx.abort();
      } catch {}
      await done.catch(() => {});
      throw error;
    }
  }
  async function apply(store, items) {
    for (const item of items) {
      const old = await request(store.get(item.id));
      if (
        (old?.revision ?? 0) !== item.revision - 1 ||
        (old && old.kind !== item.kind)
      )
        throw new Error(
          "Changed in another tab. Close this editor and reopen the latest version.",
        );
      await request(store.put(item));
    }
  }
  function snapshot() {
    return transaction(["records", "queue"], "readonly", async (get) => ({
      records: await request(get("records").getAll()),
      pending: await request(get("queue").count()),
    }));
  }
  function save(items) {
    const command = {
      id: crypto.randomUUID(),
      items: items.map((r) => ({ ...r, revision: (r.revision ?? 0) + 1 })),
    };
    return transaction(["records", "queue"], "readwrite", async (get) => {
      await apply(get("records"), command.items);
      await request(get("queue").add(command));
    });
  }
  async function receive(command) {
    const bytes = new TextEncoder().encode(JSON.stringify(command.items));
    const digest = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    ).join(".");
    return transaction(["replica", "receipts"], "readwrite", async (get) => {
      const receipt = await request(get("receipts").get(command.id));
      // The receiver stores a digest, never a second plaintext request in its log.

      if (receipt) {
        if (receipt.digest !== digest)
          throw new Error("Request ID reused with different data");
        return receipt.id;
      }
      await apply(get("replica"), command.items);
      await request(get("receipts").add({ id: command.id, digest }));
      return command.id;
    });
  }
  async function flush(send = receive) {
    while (navigator.onLine) {
      const entry = await transaction(["queue"], "readonly", async (get) => {
        const c = await request(get("queue").openCursor());
        return c && { key: c.key, command: c.value };
      });
      if (!entry) break;
      const { command, key } = entry;

      if ((await send(command)) !== command.id)
        throw new Error("Missing acknowledgement");
      await transaction(["queue"], "readwrite", (get) =>
        request(get("queue").delete(key)),
      );
    }
  }
  async function merge(page, after, scanning) {
    return transaction(
      ["records", "queue", "meta"],
      "readwrite",
      async (get) => {
        const cursor = (await request(get("meta").get("cursor")))?.value ?? 0;
        if (cursor !== after && !scanning) return;
        // Never apply a pull over any optimistic local edits.
        const pending = await request(get("queue").getAll());
        const outstanding = new Set(
          pending.flatMap((c) => c.items.map((i) => i.id)),
        );
        for (const item of page.items) {
          if (outstanding.has(item.id)) continue;
          const old = await request(get("records").get(item.id));
          if (!old || old.revision < item.revision)
            await request(get("records").put(item));
        }
        // A concurrent edit must be acknowledged before advancing past its remote version.
        if (!pending.length && page.cursor > cursor)
          await request(get("meta").put({ id: "cursor", value: page.cursor }));
      },
    );
  }
  // At first login verify every locally retained record against a fresh pull.
  // Subsequent writes require independent readback before reporting success.
  let initialCheck = true;
  async function sync() {
    if (!navigator.onLine) return;
    const required = new Map();
    if (initialCheck) {
      for (const item of (await snapshot()).records)
        required.set(item.id, item.revision);
    }
    await flush(async (command) => {
      const reply = await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(command),
      });
      for (const item of command.items) required.set(item.id, item.revision);
      return reply.id;
    });
    if (required.size) initialCheck = true;
    let scan = initialCheck ? 0 : null;
    while (navigator.onLine) {
      const after =
        scan ??
        (await transaction(
          ["meta"],
          "readonly",
          async (get) => (await request(get("meta").get("cursor")))?.value ?? 0,
        ));
      const page = await api({}, after);
      for (const item of page.items)
        if (required.has(item.id) && item.revision >= required.get(item.id))
          required.delete(item.id);
      await merge(page, after, initialCheck);
      scan = page.cursor;
      if ((await snapshot()).pending) return;
      if (!page.more) {
        if (required.size) {
          initialCheck = true;
          throw Error(
            "Sync failed · Local records awaiting server verification. Tap to retry.",
          );
        }
        initialCheck = false;
        return;
      }
    }
  }
  async function resolveConflict(conflict, keepLocal) {
    return transaction(
      ["records", "queue", "meta"],
      "readwrite",
      async (get) => {
        const queue = get("queue"),
          rows = get("records");
        const first = await request(queue.openCursor());
        if (!first || first.value.id !== conflict.command.id)
          throw Error("Already handled. Reload for the latest changes.");
        if (
          first.value.items.some(
            (x) => x.kind === "finance" && x.entry.type === "settlement",
          )
        ) {
          if (keepLocal)
            throw Error("Review the latest payment before settling again.");
          for (const item of first.value.items) {
            const local = await request(rows.get(item.id));
            if (local?.revision !== conflict.displayed.get(item.id)?.revision)
              throw Error("Newer local edits exist. Reopen review.");
            const remote = conflict.current.find((r) => r.id === item.id);
            await request(
              get("meta").put({
                id: "review:" + crypto.randomUUID(),
                local,
                remote: remote ?? null,
              }),
            );
            if (remote) await request(rows.put(remote));
            else await request(rows.delete(item.id));
          }
          for (const remote of conflict.current) {
            if (first.value.items.some((i) => i.id === remote.id)) continue;
            const pending = (await request(queue.getAll())).some((c) =>
              c.items.some((i) => i.id === remote.id),
            );
            if (!pending) await request(rows.put(remote));
          }
          await request(queue.delete(first.key));
          return;
        }
        // A concurrent start is an atomic group: never leave its provisional sets
        // in the live replica. Preserve all affected edits in the review archive.
        const starts = first.value.items.filter(
          (x) =>
            x.kind === "training" &&
            x.entry.type === "session" &&
            x.revision === 1,
        );
        if (starts.length || conflict.trainingReview) {
          if (keepLocal)
            throw Error(
              "An unfinished workout exists on another device. Use the latest records; your local progress is retained in the review archive.",
            );
          const ids = new Set(first.value.items.map((x) => x.id));
          const sessionIds = new Set(
            first.value.items.flatMap((x) =>
              x.kind === "training"
                ? x.entry.type === "session"
                  ? [x.id]
                  : x.entry.sessionId
                    ? [x.entry.sessionId]
                    : []
                : [],
            ),
          );
          const commands = await request(queue.getAll()),
            keys = await request(queue.getAllKeys());
          const affected = (x) =>
            x.kind === "training" &&
            (ids.has(x.id) ||
              sessionIds.has(x.id) ||
              sessionIds.has(x.entry.sessionId));
          const localRows = await request(rows.getAll());
          for (const local of localRows.filter(affected)) {
            const remote = conflict.current.find((r) => r.id === local.id);
            await request(
              get("meta").put({
                id: "review:" + crypto.randomUUID(),
                local,
                remote: remote ?? null,
              }),
            );
            if (remote) await request(rows.put(remote));
            else await request(rows.delete(local.id));
          }
          for (let i = 0; i < commands.length; i++) {
            const cmd = commands[i],
              items = cmd.items.filter((x) => !affected(x));
            if (items.length !== cmd.items.length) {
              if (items.length)
                await request(queue.put({ ...cmd, items }, keys[i]));
              else await request(queue.delete(keys[i]));
            }
          }
          for (const remote of conflict.current)
            await request(rows.put(remote));
          return;
        }
        const commands = await request(queue.getAll()),
          keys = await request(queue.getAllKeys());
        const edits = new Map();
        for (const remote of conflict.current) {
          const attempted = first.value.items.find((i) => i.id === remote.id);
          if (!attempted || attempted.revision === remote.revision + 1)
            continue;
          const local = await request(rows.get(remote.id));
          if (local.revision !== conflict.displayed.get(remote.id)?.revision)
            throw Error("Newer local edits exist. Close and reopen review.");
          // Preserve both versions before the owner chooses which one should be live.
          await request(
            get("meta").put({
              id: "review:" + crypto.randomUUID(),
              remote,
              local,
            }),
          );
          const next =
            keepLocal && !remote.deleted
              ? {
                  ...local,
                  created: remote.created,
                  revision: remote.revision + 1,
                }
              : remote;
          edits.set(remote.id, next === remote ? null : next);
          await request(rows.put(next));
        }
        if (!edits.size)
          throw Error(
            "Unable to reconcile automatically. Local edits are retained.",
          );
        // Rebase the latest local edit in its last queued position, maintaining
        // order relative to any task creation referenced by the priority list.
        for (let i = commands.length - 1; i >= 0; i--) {
          const cmd = commands[i];
          if (!cmd.items.some((item) => edits.has(item.id))) continue;
          const items = cmd.items.flatMap((item) => {
            if (!edits.has(item.id)) return [item];
            const next = edits.get(item.id);
            edits.set(item.id, null);
            return next ? [next] : [];
          });
          if (!items.length) await request(queue.delete(keys[i]));
          else
            await request(
              queue.put({ id: crypto.randomUUID(), items }, keys[i]),
            );
        }
      },
    );
  }
  async function trainingDraft(value, expected) {
    return transaction(
      ["meta"],
      value === undefined ? "readonly" : "readwrite",
      async (get) => {
        const store = get("meta"),
          old = await request(store.get("draft:completed-workout"));
        if (value === undefined) return old?.value ?? null;
        if ((old?.value?.revision ?? 0) !== (expected ?? 0))
          throw Error(
            "This workout draft changed in another tab. Reopen it before editing.",
          );
        if (value === null) {
          await request(store.delete("draft:completed-workout"));
          return null;
        }
        const next = { ...value, revision: (expected ?? 0) + 1 };
        await request(
          store.put({ id: "draft:completed-workout", value: next }),
        );
        return next;
      },
    );
  }
  return {
    snapshot,
    trainingDraft,
    save,
    flush,
    receive,
    sync,
    resolveConflict,
    close: () => db.close(),
  };
}

async function api(options, after, retry = true) {
  const path = "/api/today" + (after === undefined ? "" : "?after=" + after);
  const response = await fetch(path, {
    ...options,
    credentials: "same-origin",
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (
    response.status === 401 &&
    retry &&
    (await (await import("./device.js")).recognize()).ok
  )
    return api(options, after, false);
  if (
    [0, 401, 403].includes(response.status) ||
    response.headers.get("content-type")?.includes("text/html")
  )
    throw Error("Device unavailable · Reload");
  if (response.status === 409) {
    const { current, error: reason } = await response.json();
    if (!current) throw Error("Sync failed · Retry");
    const error = Error("Conflicting edit · Tap to review");
    error.conflict = {
      command: JSON.parse(options.body),
      current,
      trainingReview: reason === "training_review",
    };
    throw error;
  }
  if (!response.ok) throw Error("Sync failed · Retry");
  return response.json();
}
