import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { manifestPrefix, relativeSnapshot, workspaceById, workspaces } from "./workspaces.mjs";

const docs = fileURLToPath(new URL("../docs/", import.meta.url));
const manifest = (await readFile(join(docs, "versions.js"), "utf8")).trim();
assert.ok(manifest.startsWith(manifestPrefix) && manifest.endsWith(";"), "版本清单格式错误。");
const catalog = JSON.parse(manifest.slice(manifestPrefix.length, -1));
assert.ok(Array.isArray(catalog) && catalog.length, "至少需要一个工作台。");
assert.equal(catalog[0].id, "action", "行动工作台应位于工作台列表首位。");
assert.equal(new Set(catalog.map(workspace => workspace.id)).size, catalog.length, "工作台重复。");

const requiredKeys = {
  prototype: ["prototype", "prd", "tasks"],
  design: ["design", "prd", "tasks"],
};

for (const workspace of catalog) {
  const config = workspaceById(workspace.id);
  assert.ok(config, "版本清单中的工作台未登记：" + workspace.id);
  assert.equal(workspace.name, config.name);
  assert.equal(workspace.kind, config.kind);
  assert.equal(workspace.dir, config.dir);
  assert.deepEqual(workspace.files, config.files);
  assert.ok(workspace.releases.length, workspace.name + "至少需要一个正式版本。");
  assert.equal(new Set(workspace.releases.map(release => release.version)).size, workspace.releases.length, "版本号重复。");
  const keys = requiredKeys[workspace.kind];
  assert.ok(keys, "未知的工作台类型。");
  for (const release of workspace.releases) {
    assert.match(release.version, /^\d+\.\d+(?:\.\d+)?$/);
    assert.match(release.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(typeof release.summary, "string");
    assert.ok(release.summary.trim(), "变更说明为空。");
    const folder = join(docs, relativeSnapshot(workspace, release.version));
    for (const key of keys) {
      assert.ok((await stat(join(folder, workspace.files[key]))).size, "版本文件为空。");
    }
    if (config.bridgeOutput) {
      assert.ok((await stat(join(folder, config.bridgeOutput))).size, "原型桥接文件为空。");
    }
  }
}

const action = catalog.find(workspace => workspace.id === "action");
for (const version of ["2.2", "2.1", "2.0"]) {
  assert.ok(action.releases.some(release => release.version === version), "行动工作台缺少历史版本 " + version + "。");
  assert.equal(action.dir, "versions");
}

const ai = catalog.find(workspace => workspace.id === "ai-create");
assert.ok(ai, "缺少 AI创作工作台。");
const draft = ai.releases.find(release => release.version === "0.1");
assert.ok(draft, "AI创作工作台缺少 0.1。");
assert.equal(draft.date, "2026-12-08");
const draftDir = join(docs, relativeSnapshot(ai, "0.1"));
const design = await readFile(join(draftDir, ai.files.design));
assert.ok(design.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "设计稿不是 PNG。");
assert.ok(design.length > 100000, "设计稿文件过小。");
for (const key of ["prd", "tasks"]) {
  const text = await readFile(join(draftDir, ai.files[key]), "utf8");
  assert.ok(text.includes("待补充"), "0.1 的" + key + "缺少待补充说明。");
}
const spec = ai.releases.find(release => release.version === "0.2");
assert.ok(spec, "AI创作工作台缺少 0.2。");
assert.equal(spec.date, "2026-12-09");
const specDir = join(docs, relativeSnapshot(ai, "0.2"));
const specPrd = await readFile(join(specDir, ai.files.prd), "utf8");
assert.ok(specPrd.includes("鲜风客厅") && specPrd.includes("做同款") && specPrd.includes("不会自动发送"), "0.2 PRD 缺少已确认的案例或做同款规则。");
const cases = ai.releases.find(release => release.version === "0.3");
assert.ok(cases, "AI创作工作台缺少 0.3。");
assert.equal(cases.date, "2026-12-09");
const casePrd = await readFile(join(docs, relativeSnapshot(ai, "0.3"), ai.files.prd), "utf8");
for (const text of ["客厅刚凉下来", "这周的菜都在", "夜里也能洗", "周末就看这一屏", "到家不用再等", "晚饭先开冰箱", "nano banana2", "9:16", "1:1", "3:4", "16:9", "原图", "不会自动发送"]) {
  assert.ok(casePrd.includes(text), "0.3 PRD 缺少 " + text);
}
assert.equal((casePrd.match(/<dt>类型<\/dt><dd>图像<\/dd>/g) || []).length, 4, "图像案例应为 4 条。");
assert.equal((casePrd.match(/<dt>类型<\/dt><dd>视频<\/dd>/g) || []).length, 2, "视频案例应为 2 条。");
assert.ok((await readFile(join(specDir, ai.files.tasks), "utf8")).includes("待补充"), "0.2 研发任务应保持待补充。");
for (const name of ["01-home.png", "02-hover.png", "03-case.png", "04-image-input.png", "05-video-input.png"]) {
  const screen = await readFile(join(specDir, "screens", name));
  assert.ok(screen.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), name + " 不是 PNG。");
  assert.ok(screen.length > 10000, name + " 过小。");
}

for (const file of ["index.html", "review.css", "review.js"]) {
  assert.ok((await stat(join(docs, file))).size);
}
const index = await readFile(join(docs, "index.html"), "utf8");
const review = await readFile(join(docs, "review.js"), "utf8");
const css = await readFile(join(docs, "review.css"), "utf8");
assert.equal(index.includes("一期评审"), false, "页面仍包含「一期评审」。");
assert.equal(review.includes("一期评审"), false);
assert.equal(css.includes("一期评审"), false);
assert.ok(index.includes('id="workspace-nav"'), "页面缺少工作台切换。");
assert.ok(index.includes(">行动工作台</button>") && index.includes(">AI创作工作台</button>"), "页面头部缺少工作台切换按钮。");
assert.ok(index.includes("review.js?v="), "页面脚本缺少缓存版本。");
assert.ok(index.includes("收起文档") && index.includes("校验") && index.includes("复制当前页给 AI"), "评审外壳缺少批注工具。");
assert.ok(index.includes('id="mode-prototype"') && index.includes('id="mode-annotate"'), "页面缺少原型和标注切换。");
assert.ok(review.includes("PRD_WORKSPACES"));
assert.ok(review.includes('get("w")') && review.includes('get("v")'), "旧版链接解析缺失。");
assert.ok(review.includes('workspace.id === "action"'), "行动工作台旧链接未保留。");
assert.ok(workspaces.some(workspace => workspace.id === "ai-create"));
console.log("已校验 " + catalog.length + " 个工作台、" + catalog.reduce((sum, workspace) => sum + workspace.releases.length, 0) + " 个版本及发布入口。");
