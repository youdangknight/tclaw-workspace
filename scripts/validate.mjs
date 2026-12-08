import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const docs = fileURLToPath(new URL("../docs/", import.meta.url));
const prefix = "window.PRD_RELEASES = ";
const manifest = (await readFile(join(docs, "versions.js"), "utf8")).trim();
assert.ok(manifest.startsWith(prefix), "版本清单格式错误。");
const releases = JSON.parse(manifest.slice(prefix.length).replace(/;$/, ""));
assert.ok(releases.length, "至少需要一个正式版本。");
assert.equal(new Set(releases.map(release => release.version)).size, releases.length, "版本号重复。");
for (const release of releases) {
  assert.match(release.version, /^\d+\.\d+(?:\.\d+)?$/);
  assert.match(release.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(release.summary.trim(), "变更说明为空。");
  for (const file of [
    "TCLaw-行动工作台-一期PRD-2.0.html",
    "TCLaw-行动工作台-定稿2.0.html",
    "tasks.html",
    "prototype-bridge.js",
  ]) {
    assert.ok((await stat(join(docs, "versions", release.version, file))).size, "版本文件为空。");
  }
}
for (const file of ["index.html", "review.css", "review.js"]) {
  assert.ok((await stat(join(docs, file))).size);
}
console.log("已校验 " + releases.length + " 个版本及发布入口。");
