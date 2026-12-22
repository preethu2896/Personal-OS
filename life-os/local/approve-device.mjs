// Run only from the owner's Cloudflare-authorized terminal after comparing the
// full public reference on the owner's device. No private key leaves the browser.
import { execFileSync } from "node:child_process";
const [action, reference] = process.argv.slice(2);
if (
  !["approve", "revoke"].includes(action) ||
  !/^[A-Za-z0-9_-]{43}$/.test(reference ?? "")
)
  throw Error(
    "Expected approve or revoke followed by the full public device reference",
  );
const id = "browser:" + reference;
const sql =
  action === "approve"
    ? "INSERT INTO passkey(id,public_key,counter,label,requested_ms,approved_ms) VALUES('" +
      id +
      "','owner',0,'" +
      id +
      "',unixepoch()*1000,unixepoch()*1000)"
    : "UPDATE passkey SET revoked_ms=unixepoch()*1000 WHERE id='" +
      id +
      "' AND revoked_ms IS NULL";
execFileSync(
  "./node_modules/.bin/wrangler",
  ["d1", "execute", "life-os", "--remote", "--command", sql],
  { stdio: "inherit" },
);
