const encode = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
async function browserKey() {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign", "verify"],
  );
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("life-device", 1);
    open.onerror = () => reject(open.error);
    open.onupgradeneeded = () => open.result.createObjectStore("keys");
    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction("keys", "readwrite"),
        store = tx.objectStore("keys");
      const read = store.get("owner");
      read.onsuccess = () => {
        if (!read.result) store.put(pair, "owner");
      };
      tx.oncomplete = () => {
        db.close();
        resolve(read.result || pair);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
async function post(path, data) {
  const res = await fetch("/auth/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  return res.json();
}
async function prove() {
  const pair = await browserKey();
  const key = encode(await crypto.subtle.exportKey("raw", pair.publicKey));
  const result = await post("device", { key });
  if (!result.challenge) return result;
  const bytes = new TextEncoder().encode(
    location.origin + "|" + result.challenge,
  );
  const signature = encode(
    await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      pair.privateKey,
      bytes,
    ),
  );
  return post("prove", { key, signature, nonce: result.nonce });
}
let pending;
export function recognize() {
  return (pending ??= Promise.race([
    prove(),new Promise((_,reject)=>setTimeout(()=>reject(Error("Device storage timed out")),12000))
  ]).finally(() => (pending = null)));
}
const message = document.querySelector("#private-status");
if (message) {
  let opening=false;
  async function openToday() {
    if(opening)return;
    opening=true;
    message.textContent="Opening Today…";
    try {
      const existing=await fetch("/today.js",{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});
      const result = existing.ok?{ok:true}:await recognize();
      if (
        result.ok &&
        (await fetch("/today.js", { cache: "no-store", redirect: "error",signal:AbortSignal.timeout(12000) })).ok
      ) {
        // A cached private bootstrap must never be reloaded at the same URL.
        const destination=new URL(location.href);
        if(destination.searchParams.has("owner-open")){
          message.textContent="Your browser is approved, but the dashboard did not load. Tap Try opening again.";
          return;
        }
        destination.searchParams.set("owner-open",crypto.randomUUID());
        location.replace(destination.href);
        return;
      }
      if (result.reference) {
        message.textContent =
          "This browser isn’t approved for this private journal.";
        document.querySelector("output").textContent =
          "Device reference · " + result.reference;
        return;
      }
    } catch {} finally {opening=false;}
    message.textContent =
      "Today is unavailable. Check your connection and browser storage, then reload.";
  }
  const retry=document.createElement("button");
  retry.textContent="Try opening again";
  retry.style.cssText="min-height:44px;padding:10px 18px;cursor:pointer";
  retry.onclick=()=>{
    const destination=new URL(location.href);
    destination.searchParams.delete("owner-open");
    history.replaceState(history.state,"",destination);
    openToday();
  };
  message.after(retry);
  openToday();
  window.addEventListener("online", openToday);
}
