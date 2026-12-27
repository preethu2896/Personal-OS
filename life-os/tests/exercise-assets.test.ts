import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { exerciseLibrary } from "../src/exercise-library.ts";
import { exerciseAssets } from "../src/exercise-assets.ts";
const manifest = JSON.parse(
    readFileSync("docs/exercise-asset-manifest.json", "utf8"),
  ),
  mapping = JSON.parse(readFileSync("src/exercise-animation-map.json", "utf8"));
function bytes(path: string) {
  const b = readFileSync(path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}
test("pinned asset subset, separate notices, stable mapping and free static limits", () => {
  assert.equal(mapping.length, 127);
  assert.equal(new Set(mapping.map((x: any) => x.exerciseId)).size, 127);
  assert.equal(mapping.filter((x: any) => x.sourceId).length, 105);
  assert.equal(mapping.filter((x: any) => !x.sourceId).length, 22);
  assert.equal(exerciseLibrary.length, 127);
  for (const row of mapping)
    assert.ok(exerciseLibrary.some((e) => e.id === row.exerciseId));
  let total = 0;
  for (const file of manifest.files) {
    const path =
      "web/demos/talktofit-af19398/" + file.path.replace(/^data\//, "");
    const b = readFileSync(path);
    assert.equal(b.byteLength, file.bytes);
    assert.equal(createHash("sha256").update(b).digest("hex"), file.sha256);
    assert.ok(b.byteLength < 25 * 1024 * 1024);
    assert.ok(exerciseAssets.has("/" + path.slice(4)));
    total += b.byteLength;
  }
  assert.equal(total, 41403646);
  assert.ok(manifest.files.length < 20000);
  const notices = readFileSync(
    "web/demos/talktofit-af19398/LICENSES.txt",
    "utf8",
  );
  for (const name of ["Mustafa Cihat Aykaş", "devteamdrew", "three.js authors"])
    assert.ok(notices.includes(name));
  assert.ok(!exerciseAssets.has("/demos/../../private"));
  assert.ok(
    !exerciseAssets.has("/demos/talktofit-af19398/clips/unreviewed.bin"),
  );
});
test("all 105 selected clips produce finite, changing geometry with matching shared rigs", async () => {
  const entry =
    'export {Asset,readClip} from "./exercise-player/asset.ts";export {Skin} from "./exercise-player/skin.ts";';
  const result = await build({
    stdin: { contents: entry, resolveDir: process.cwd() },
    bundle: true,
    platform: "node",
    format: "esm",
    write: false,
    minify: true,
  });
  const { Asset, readClip, Skin } = await import(
    "data:text/javascript;base64," +
      Buffer.from(result.outputFiles[0]!.text).toString("base64")
  );
  for (const row of mapping.filter((x: any) => x.sourceId)) {
    const base = "web/demos/talktofit-af19398/",
      clip = readClip(bytes(base + "clips/" + row.sourceId + "-male.bin")),
      rigBytes = bytes(base + "rigs/" + clip.header.rig + ".bin");
    assert.equal(
      createHash("sha256").update(new Uint8Array(rigBytes)).digest("hex"),
      clip.header.rigHash,
    );
    const rig = new Asset(
        JSON.parse(
          readFileSync(base + "rigs/" + clip.header.rig + ".json", "utf8"),
        ),
        rigBytes,
      ),
      skin = new Skin(clip, rig);
    assert.ok(skin.frames > 1);
    let first: Float32Array | undefined,
      changed = false;
    for (const frame of [
      0,
      Math.floor(skin.frames / 3),
      Math.floor((skin.frames * 2) / 3),
    ]) {
      skin.pose(frame);
      for (const v of skin.points)
        assert.ok(Number.isFinite(v) && Math.abs(v) < 30, row.exerciseId);
      if (first)
        changed ||= skin.points.some(
          (v: number, i: number) => Math.abs(v - first![i]!) > 0.00001,
        );
      else first = skin.points.slice();
    }
    assert.ok(changed, row.exerciseId + " needs actual motion");
  }
});
test("exercise viewer bundle matches reviewed source deterministically", async () => {
  const result = await build({
    entryPoints: ["exercise-player/viewer.ts"],
    bundle: true,
    format: "esm",
    target: "es2022",
    minify: true,
    legalComments: "linked",
    outfile: "web/exercise-viewer.js",
    write: false,
  });
  for (const file of result.outputFiles)
    assert.equal(
      file.text,
      readFileSync(file.path, "utf8"),
      "Rebuild exercise viewer after changing its source",
    );
});
