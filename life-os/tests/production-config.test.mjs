import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { productionConfig, assertProductionCI, migrationFingerprint } from "../scripts/production-config.mjs";
const template = JSON.parse(readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
const id = "11111111-1111-4111-8111-111111111111";
const sha = "a".repeat(40), fingerprint = "b".repeat(64);
const env = { WORKERS_CI: "1", WORKERS_CI_BRANCH: "main", WORKERS_CI_COMMIT_SHA: sha, LIFE_OS_APPROVED_MIGRATIONS_SHA256: fingerprint };
test("substitute only DB ID; retain template, entry point, assets and runtime variables", () => {
  const generated = productionConfig(template, id);
  assert.equal(generated.d1_databases[0].database_id, id);
  assert.notEqual(template.d1_databases[0].database_id, id);
  assert.deepEqual(generated, { ...template, d1_databases: [{ ...template.d1_databases[0], database_id: id }] });
});
test("reject absent, malformed or placeholder ID", () => {
  for (const value of [undefined, "", "bad", template.d1_databases[0].database_id]) assert.throws(() => productionConfig(template, value));
});
test("reject wrong worker/DB/assets or no keep_vars", () => {
  for (const changed of [{...template, name:"other"}, {...template, d1_databases:[{...template.d1_databases[0], database_name:"other"}]}, {...template, assets:{...template.assets, run_worker_first:false}}, {...template, keep_vars:false}]) assert.throws(() => productionConfig(changed, id));
});
test("allow only matching Cloudflare main and approved migration fingerprint", () => {
  assert.doesNotThrow(() => assertProductionCI(env, sha, fingerprint));
  for (const changed of [{...env,WORKERS_CI:""}, {...env, WORKERS_CI_BRANCH:"checkpoint/example"}, {...env, WORKERS_CI_COMMIT_SHA:"c".repeat(40)}, {...env,LIFE_OS_APPROVED_MIGRATIONS_SHA256:"c".repeat(64)}]) assert.throws(() => assertProductionCI(changed,sha,fingerprint));
});
test("migration fingerprint changes for file addition and edit", () => {
  const dir = mkdtempSync(join(tmpdir(),"life-os-migrations-"));
  try { const p=join(dir,"0001_core.sql"); writeFileSync(p,"SELECT 1;"); const one=migrationFingerprint(dir); writeFileSync(p,"SELECT 2;"); const two=migrationFingerprint(dir); assert.notEqual(one,two); writeFileSync(join(dir,"0002_more.sql"),"SELECT 3;"); assert.notEqual(two,migrationFingerprint(dir)); } finally { rmSync(dir,{recursive:true,force:true}); }
});
