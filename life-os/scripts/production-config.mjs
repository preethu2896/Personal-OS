import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const templatePath = join(root, "wrangler.jsonc");
const generatedPath = join(root, ".wrangler.production.json");
const placeholder = "00000000-0000-0000-0000-000000000000";

export function migrationFingerprint(directory = join(root, "migrations")) {
  const files = readdirSync(directory).filter((name) => name.endsWith(".sql")).sort();
  if (!files.length || files.some((name) => !/^\d{4}_[a-z0-9_]+\.sql$/.test(name))) {
    throw new Error("Unexpected migration inventory");
  }
  const hash = createHash("sha256");
  for (const name of files) {
    hash.update(name + "\0");
    hash.update(readFileSync(join(directory, name)));
    hash.update("\0");
  }
  return hash.digest("hex");
}

export function assertProductionCI(env, checkout, fingerprint) {
  if (env.WORKERS_CI !== "1" || env.WORKERS_CI_BRANCH !== "main") {
    throw new Error("Production deployment requires Cloudflare Workers Builds on main");
  }
  if (!/^[0-9a-f]{40}$/.test(checkout) || env.WORKERS_CI_COMMIT_SHA !== checkout) {
    throw new Error("Workers Builds commit does not match the checked-out source");
  }
  if (!/^[0-9a-f]{64}$/.test(fingerprint) || env.LIFE_OS_APPROVED_MIGRATIONS_SHA256 !== fingerprint) {
    throw new Error("Migration inventory is not approved for the production database; review and apply migrations separately");
  }
}

export function productionConfig(template, databaseId) {
  if (typeof databaseId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(databaseId) ||
      databaseId === placeholder) throw new Error("Configure the real D1 ID privately in LIFE_OS_D1_DATABASE_ID");
  const db = template.d1_databases;
  if (template.name !== "life-os-today" || template.main !== "src/hosted.ts" ||
      template.keep_vars !== true || template.workers_dev !== true || template.preview_urls !== false ||
      template.assets?.directory !== "./web" || template.assets?.binding !== "ASSETS" ||
      template.assets?.run_worker_first !== true || template.assets?.html_handling !== "none" ||
      !Array.isArray(db) || db.length !== 1 || db[0].binding !== "DB" ||
      db[0].database_name !== "life-os" || db[0].database_id !== placeholder ||
      db[0].migrations_dir !== "migrations" || template.env !== undefined) {
    throw new Error("Unexpected production template; review target, routes, bindings and asset/auth settings before deployment");
  }
  return { ...template, d1_databases: [{ ...db[0], database_id: databaseId }] };
}

function prepare(mode) {
  const template = JSON.parse(readFileSync(templatePath, "utf8"));
  if (mode === "dry-run") {
    // Synthetic UUID only. No live database or account access.
    return productionConfig(template, "11111111-1111-4111-8111-111111111111");
  }
  const checkout = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  assertProductionCI(process.env, checkout, migrationFingerprint());
  return productionConfig(template, process.env.LIFE_OS_D1_DATABASE_ID);
}

function cli(mode) {
  if (mode === "fingerprint") return console.log(migrationFingerprint());
  if (!["validate", "deploy", "dry-run"].includes(mode)) throw new Error("Expected fingerprint, validate, deploy or dry-run");
  const cfg = prepare(mode);
  if (mode === "validate") return console.log("Production configuration and migration gate validated; nothing deployed.");
  writeFileSync(generatedPath, JSON.stringify(cfg, null, 2) + "\n", { mode: 0o600, flag: "wx" });
  try {
    const args = ["deploy", "--config", generatedPath];
    if (mode === "dry-run") args.push("--dry-run", "--outdir", join(root, ".wrangler", "deployment-dry-run"));
    // Only the pinned, installed Wrangler is used. No implicit package download.
    const proc = spawnSync(process.execPath, [join(root, "node_modules/wrangler/bin/wrangler.js"), ...args], { cwd: root, stdio: "inherit" });
    if (proc.error) throw proc.error;
    if (proc.status !== 0) process.exitCode = proc.status ?? 1;
  } finally {
    rmSync(generatedPath, { force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { cli(process.argv[2]); } catch (error) {
    console.error(error.message); process.exitCode = 1;
  }
}
