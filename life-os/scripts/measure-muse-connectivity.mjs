// Local build measurement only. No Wrangler, credential or network/deployment operation.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
let baseline;
try {
  baseline = execFileSync("git", ["show", "e9070b9:life-os/src/hosted.ts"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
} catch {
  throw Error("Cannot read baseline commit for local measurement");
}
async function bundle(contents) {
  const result = await build({
    stdin: {
      contents,
      loader: "ts",
      resolveDir: resolve("src"),
      sourcefile: "src/hosted.ts",
    },
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    write: false,
    logLevel: "silent",
  });
  const bytes = result.outputFiles[0].contents;
  return { rawBytes: bytes.length, gzipBytes: gzipSync(bytes).length };
}
const before = await bundle(baseline),
  after = await bundle(readFileSync("src/hosted.ts", "utf8"));
console.log(
  JSON.stringify(
    {
      method:
        "Same esbuild flags for e9070b9 and current Worker entry; not actual uploaded Wrangler bytes or edge CPU",
      baseline: "e9070b9",
      before,
      after,
      delta: {
        rawBytes: after.rawBytes - before.rawBytes,
        gzipBytes: after.gzipBytes - before.gzipBytes,
      },
    },
    null,
    2,
  ),
);
