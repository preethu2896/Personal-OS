// A write and its outbox command commit together. replica and receipts model
// the other end only on this device. Neither is a remote backup.
const stores = ["records", "queue", "replica", "receipts"];
function request(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function openJournal(name = "life-os-today-v1") {
  const opening = indexedDB.open(name, 1);
  opening.onupgradeneeded = () => {
    for (const store of stores)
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
  return { snapshot, save, flush, receive, close: () => db.close() };
}
