import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
test("nutrition shared browser calculations and write validation bundles match reviewed services", async () => {
  for (const [input, output] of [
    ["nutrition-summary", "nutrition-data"],
    ["nutrition-domain", "nutrition-core"],
  ]) {
    const result = await build({
      entryPoints: ["src/" + input + ".ts"],
      bundle: true,
      format: "esm",
      target: "es2022",
      minify: true,
      write: false,
    });
    assert.equal(
      result.outputFiles[0]!.text,
      readFileSync("web/" + output + ".js", "utf8"),
    );
  }
});
