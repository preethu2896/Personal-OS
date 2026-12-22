import type { D1Database } from "@cloudflare/workers-types";

const json = (data: unknown, status = 200, cookie?: string) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      ...(cookie ? { "Set-Cookie": cookie } : {}),
    },
  });
const random = () => crypto.randomUUID() + crypto.randomUUID();
const hash = async (s: string) =>
  btoa(
    String.fromCharCode(
      ...new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
      ),
    ),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const read = (r: Request, name: string) =>
  r.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((x) => x.startsWith("__Host-" + name + "="))
    ?.split("=")[1];
const cookie = (name: string, value: string, ttl: number) =>
  "__Host-" +
  name +
  "=" +
  value +
  "; Path=/; Max-Age=" +
  ttl +
  "; HttpOnly; Secure; SameSite=Strict";
const deny = () => json({ error: "private" }, 403);

// Preserve the existing owner registry. browser: rows pin a public-key digest.
// public_key on those rows references the original approval, or 'owner' for
// direct operator approvals. Revoking the original also disables its children.
const trusted = `p.approved_ms IS NOT NULL AND p.revoked_ms IS NULL AND
(p.id NOT LIKE 'browser:%' OR p.public_key='owner' OR EXISTS
(SELECT 1 FROM passkey parent WHERE parent.id=p.public_key AND parent.approved_ms IS NOT NULL AND parent.revoked_ms IS NULL))`;
async function session(req: Request, db: D1Database) {
  const token = read(req, "life");
  if (!token) return null;
  const digest = await hash(token);
  const row = await db
    .prepare(
      `SELECT s.device FROM session s JOIN passkey p ON s.device=p.id WHERE s.token_hash=? AND s.owner_id=1 AND s.revoked_ms IS NULL AND s.expires_ms>? AND ${trusted}`,
    )
    .bind(digest, Date.now())
    .first<{ device: string }>();
  return row && { ...row, digest };
}
export async function signedIn(req: Request, db: D1Database) {
  return !!(await session(req, db));
}
export async function auth(req: Request, db: D1Database) {
  const url = new URL(req.url);
  if (
    req.method !== "POST" ||
    req.headers.get("origin") !== url.origin ||
    req.headers.get("content-type") !== "application/json" ||
    Number(req.headers.get("content-length")) > 1024
  )
    return deny();
  const action = url.pathname;
  if (!["/auth/device", "/auth/prove", "/auth/revoke"].includes(action))
    return deny();
  const current = await session(req, db);
  const now = Date.now();
  if (action === "/auth/revoke") {
    if (!current) return deny();
    await db.batch([
      db
        .prepare(
          "UPDATE passkey SET revoked_ms=? WHERE id=? AND id LIKE 'browser:%'",
        )
        .bind(now, current.device),
      db
        .prepare("UPDATE session SET revoked_ms=? WHERE token_hash=?")
        .bind(now, current.digest),
    ]);
    return json({ ok: true }, 200, cookie("life", "", 0));
  }
  const body = await req.json().catch(() => null);
  if (
    typeof body?.key !== "string" ||
    !/^[B][A-Za-z0-9+/]{86}=$/.test(body.key)
  )
    return deny();
  const id = "browser:" + (await hash(body.key));
  const migration =
    current && !current.device.startsWith("browser:") ? current : null;
  if (action === "/auth/device") {
    if (current?.device === id) return json({ ok: true });
    if (
      !migration &&
      !(await db
        .prepare(`SELECT 1 FROM passkey p WHERE p.id=? AND ${trusted}`)
        .bind(id)
        .first())
    )
      return json({ reference: id.slice(8) }, 403);
    const nonce = random(),
      challenge = random();
    await db.batch([
      db.prepare("DELETE FROM challenge WHERE expires_ms<?").bind(now),
      db
        .prepare("INSERT INTO challenge VALUES(?,?,?,?)")
        .bind(nonce, challenge, id, now + 90000),
    ]);
    return json({ challenge, nonce });
  }
  if (
    typeof body.nonce !== "string" ||
    body.nonce.length !== 72 ||
    typeof body.signature !== "string" ||
    !/^([A-Za-z0-9+/]{86})==$/.test(body.signature)
  )
    return deny();
  const challenge = await db
    .prepare(
      "DELETE FROM challenge WHERE nonce=? AND action=? AND expires_ms>? RETURNING challenge",
    )
    .bind(body.nonce, id, now)
    .first<string>("challenge");
  if (!challenge) return deny();
  const decode = (s: string) =>
    Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const key = await crypto.subtle
    .importKey(
      "raw",
      decode(body.key),
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    )
    .catch(() => null);
  if (
    !key ||
    !(await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      decode(body.signature),
      new TextEncoder().encode(url.origin + "|" + challenge),
    ))
  )
    return deny();
  const token = random(),
    ttl = 7 * 86400;
  const statements = [];
  // One silent conversion per existing approved legacy session. New browser
  // sessions can never enroll another key. Unknown devices need operator approval.
  if (migration)
    statements.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO passkey(id,public_key,counter,label,requested_ms,approved_ms)
 SELECT ?,s.device,0,?,?,? FROM session s JOIN passkey p ON s.device=p.id WHERE s.token_hash=? AND s.revoked_ms IS NULL AND s.owner_id=1 AND s.expires_ms>? AND ${trusted}`,
        )
        .bind(
          id,
          "migration:" + migration.digest,
          now,
          now,
          migration.digest,
          now,
        ),
    );
  statements.push(
    db
      .prepare(
        `INSERT INTO session(token_hash,owner_id,device,expires_ms) SELECT ?,1,p.id,? FROM passkey p WHERE p.id=? AND ${trusted}`,
      )
      .bind(await hash(token), now + ttl * 1000, id),
  );
  const grantIndex = statements.length - 1;
  if (migration)
    statements.push(
      db
        .prepare(
          "UPDATE session SET revoked_ms=? WHERE token_hash=? AND changes()=1",
        )
        .bind(now, migration.digest),
    );
  const results = await db.batch(statements);
  if (!results[grantIndex]?.meta.changes) return deny();
  return json({ ok: true }, 200, cookie("life", token, ttl));
}
