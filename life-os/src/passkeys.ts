import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import type { D1Database } from "@cloudflare/workers-types";

const json = (value: unknown, status = 200, cookie?: string) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(cookie ? { "Set-Cookie": cookie } : {}),
    },
  });
const cookie = (name: string, value: string, ttl: number) =>
  "__Host-" +
  name +
  "=" +
  value +
  "; Path=/; Max-Age=" +
  ttl +
  "; HttpOnly; Secure; SameSite=Strict";
const read = (r: Request, n: string) =>
  r.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((x) => x.startsWith("__Host-" + n + "="))
    ?.split("=")[1];
const random = () =>
  isoBase64URL.fromBuffer(crypto.getRandomValues(new Uint8Array(32)));
const hash = async (value: string) =>
  isoBase64URL.fromBuffer(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  );
export async function signedIn(req: Request, db: D1Database) {
  const token = read(req, "life");
  if (!token) return false;
  return !!(await db
    .prepare(
      "SELECT 1 FROM session s JOIN passkey p ON s.device=p.id WHERE s.token_hash=? AND s.owner_id=1 AND s.revoked_ms IS NULL AND s.expires_ms>? AND p.approved_ms IS NOT NULL AND p.revoked_ms IS NULL",
    )
    .bind(await hash(token), Date.now())
    .first());
}
export async function auth(req: Request, db: D1Database) {
  const url = new URL(req.url),
    rpID = url.hostname;
  const fail = () =>
    json(
      { error: "Sign-in failed. Please retry with an approved passkey." },
      403,
    );
  if (
    req.method !== "POST" ||
    req.headers.get("Origin") !== url.origin ||
    req.headers.get("content-type") !== "application/json" ||
    Number(req.headers.get("content-length")) > 32768
  )
    return fail();
  const action = url.pathname.split("/").at(-1)!;
  if (action === "logout") {
    const token = read(req, "life");
    if (token)
      await db
        .prepare("DELETE FROM session WHERE token_hash=?")
        .bind(await hash(token))
        .run();
    return json({ ok: true }, 200, cookie("life", "", 0));
  }
  if (action !== "login" && action !== "pair") return fail();
  const now = Date.now();
  if (url.pathname === "/auth/start/" + action) {
    const nonce = random();
    const options =
      action === "login"
        ? await generateAuthenticationOptions({
            rpID,
            userVerification: "required",
          })
        : await generateRegistrationOptions({
            rpName: "Life OS",
            rpID,
            userName: "Life OS owner",
            authenticatorSelection: {
              residentKey: "required",
              userVerification: "required",
            },
            supportedAlgorithmIDs: [-7, -257],
          });
    await db.batch([
      db.prepare("DELETE FROM challenge WHERE expires_ms<?").bind(now),
      db
        .prepare(
          "DELETE FROM passkey WHERE approved_ms IS NULL AND requested_ms<?",
        )
        .bind(now - 900000),
      db
        .prepare("INSERT INTO challenge VALUES(?,?,?,?)")
        .bind(nonce, options.challenge, action, now + 180000),
    ]);
    return json(options, 200, cookie("challenge", nonce, 180));
  }
  const nonce = read(req, "challenge");
  if (!nonce || url.pathname !== "/auth/finish/" + action) return fail();
  const challenge = await db
    .prepare(
      "DELETE FROM challenge WHERE nonce=? AND action=? AND expires_ms>? RETURNING challenge",
    )
    .bind(nonce, action, now)
    .first<string>("challenge");
  if (!challenge) return fail();
  const response = await req.json();
  const options = {
    response,
    expectedChallenge: challenge,
    expectedOrigin: url.origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  };
  if (action === "pair") {
    const result = await verifyRegistrationResponse(options).catch(() => null);
    if (!result?.verified || !result.registrationInfo) return fail();
    const key = result.registrationInfo.credential;
    const label = crypto
      .randomUUID()
      .replaceAll("-", "")
      .slice(0, 12)
      .toUpperCase();
    // Pairing is never automatic. Only a separate operator action in D1 can approve.
    await db
      .prepare(
        "INSERT INTO passkey(id,public_key,counter,label,requested_ms) VALUES(?,?,?,?,?)",
      )
      .bind(
        key.id,
        isoBase64URL.fromBuffer(key.publicKey),
        key.counter,
        label,
        now,
      )
      .run();
    return json({ label });
  }
  if (typeof response?.id !== "string") return fail();
  const p = await db
    .prepare(
      "SELECT id,public_key,counter FROM passkey WHERE id=? AND approved_ms IS NOT NULL AND revoked_ms IS NULL",
    )
    .bind(response.id)
    .first<{ id: string; public_key: string; counter: number }>();
  if (!p) return fail();
  const verification = await verifyAuthenticationResponse({
    ...options,
    credential: {
      id: p.id,
      publicKey: isoBase64URL.toBuffer(p.public_key),
      counter: p.counter,
    },
  }).catch(() => null);
  if (!verification?.verified) return fail();
  const token = random(),
    ttl = 7 * 86400;
  const next = verification.authenticationInfo.newCounter;
  const result = await db.batch([
    db.prepare("DELETE FROM session WHERE expires_ms<?").bind(now),
    db
      .prepare(
        "UPDATE passkey SET counter=? WHERE id=? AND counter=? AND revoked_ms IS NULL",
      )
      .bind(next, p.id, p.counter),
    db
      .prepare(
        "INSERT INTO session(token_hash,owner_id,device,expires_ms) SELECT ?,1,?,? WHERE changes()=1",
      )
      .bind(await hash(token), p.id, now + ttl * 1000),
  ]);
  if (!result[2]?.meta.changes) return fail();
  return json({ ok: true }, 200, cookie("life", token, ttl));
}
