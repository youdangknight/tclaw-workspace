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

// 校验行动工作台 1211 动态交互 Demo + 1211/1218 PRD 数据与资源
const demoHtml = await readFile(join(docs, "action-1211-demo.html"), "utf8");
assert.ok(demoHtml.length > 10000, "1211 动态原型缺失或过小。");
const livingRaw = (await readFile(join(docs, "action-prd-data.js"), "utf8")).trim();
assert.ok(livingRaw.startsWith("window.ACTION_LIVING_PRD = ") && livingRaw.endsWith(";"), "PRD 数据格式错误。");
const livingData = new Function("window", livingRaw + "; return window.ACTION_LIVING_PRD;")({});
assert.ok(livingData && Array.isArray(livingData.screens) && livingData.screens.length === 7, "行动工作台应包含 7 个画面（含 1218 已归档弹窗）。");
const validVerIds = new Set(livingData.versions.map(v => v.id));
assert.equal(validVerIds.has("all"), false, "不应再包含「全部版本」。");
assert.equal(livingRaw.includes("进行中"), false, "PRD 文案不应出现「进行中」。");
assert.equal(livingRaw.includes("已读仍待办"), false, "T信邮件口径不应区分已读。");
let totalLivingPins = 0;
for (const screen of livingData.screens) {
  assert.ok(screen.id, "画面缺少 id。");
  if (screen.verOnly !== "1218-v0.1") {
    assert.ok(screen.image, "1211 画面缺少 image：" + screen.id);
  }
  if (screen.image) {
    assert.ok((await stat(join(docs, screen.image))).size > 10000, "视觉稿文件过小或缺失：" + screen.image);
  }
  assert.ok(Array.isArray(screen.pins) && screen.pins.length > 0, "画面缺少标注：" + screen.id);
  for (const pin of screen.pins) {
    totalLivingPins += 1;
    assert.ok(demoHtml.includes(`data-prd="${pin.id}"`), "Demo 缺少锚点 data-prd：" + pin.id);
    assert.ok(validVerIds.has(pin.ver), "标注版本 ID 无效：" + pin.ver);
    assert.ok(pin.title && pin.body, "标注缺少标题或正文：" + pin.id);
  }
}
assert.ok(index.includes("action-prd-data.js?v="), "index.html 缺少 action-prd-data.js 引入。");
assert.ok(index.includes("ai-create-prd-data.js?v="), "index.html 缺少 ai-create-prd-data.js 引入。");
assert.ok(index.includes('id="living-demo-frame"'), "index.html 缺少动态 Demo iframe。");
assert.ok(index.includes('id="split-resizer"'), "index.html 缺少左右拖拽分隔条。");

// 校验 AI创作工作台 1211 动态交互 Demo + 15 条真实案例资源与锚点
const aiDemoHtml = await readFile(join(docs, "ai-create-demo.html"), "utf8");
assert.ok(aiDemoHtml.length > 10000, "AI创作工作台动态原型缺失或过小。");
const aiLivingRaw = (await readFile(join(docs, "ai-create-prd-data.js"), "utf8")).trim();
assert.ok(aiLivingRaw.startsWith("window.AI_CREATE_LIVING_PRD = ") && aiLivingRaw.endsWith(";"), "AI创作 PRD 数据格式错误。");
const aiLivingData = new Function("window", aiLivingRaw + "; return window.AI_CREATE_LIVING_PRD;")({});
assert.ok(aiLivingData && Array.isArray(aiLivingData.screens) && aiLivingData.screens.length === 6, "AI创作工作台应包含 6 个场景。");
assert.ok(Array.isArray(aiLivingData.cases) && aiLivingData.cases.length === 15, "AI创作工作台应包含 15 条案例。");
assert.equal(aiLivingData.cases.filter(c => c.mediaType === "图片").length, 9, "图片案例应为 9 条。");
assert.equal(aiLivingData.cases.filter(c => c.mediaType === "视频").length, 6, "视频案例应为 6 条。");
assert.equal(aiLivingData.models?.image?.length, 6, "图像可选模型应为 6 款。");
assert.equal(aiLivingData.models?.video?.length, 2, "视频可选模型应为 2 款。");

for (const c of aiLivingData.cases) {
  assert.ok((await stat(join(docs, c.cover))).size > 1000, "案例封面缺失或过小：" + c.cover);
  for (const r of c.references || []) {
    assert.ok((await stat(join(docs, r))).size > 1000, "案例原图缺失或过小：" + r);
  }
  if (c.mediaType === "视频") {
    assert.ok(c.video && (await stat(join(docs, c.video))).size > 10000, "视频文件缺失或过小：" + c.video);
    assert.ok(c.firstFrame && (await stat(join(docs, c.firstFrame))).size > 1000, "视频首帧缺失：" + c.firstFrame);
    assert.ok(c.lastFrame && (await stat(join(docs, c.lastFrame))).size > 1000, "视频尾帧缺失：" + c.lastFrame);
  }
}

let totalAiPins = 0;
for (const screen of aiLivingData.screens) {
  assert.ok(screen.id && screen.image, "AI创作场景缺少 id 或 image。");
  assert.ok((await stat(join(docs, screen.image))).size > 10000, "AI创作设计图缺失或过小：" + screen.image);
  assert.ok(Array.isArray(screen.pins) && screen.pins.length > 0, "AI创作场景缺少标注：" + screen.id);
  for (const pin of screen.pins) {
    totalAiPins += 1;
    assert.ok(aiDemoHtml.includes(`data-prd="${pin.id}"`), "AI创作 Demo 缺少锚点 data-prd：" + pin.id);
    assert.ok(pin.title && pin.body, "AI创作标注缺少标题或正文：" + pin.id);
  }
}

console.log("已校验 " + catalog.length + " 个工作台、" + catalog.reduce((sum, workspace) => sum + workspace.releases.length, 0) + " 个版本、行动 Demo(" + totalLivingPins + " 条锚点) 与 AI创作 Demo(" + totalAiPins + " 条锚点 / 15 条案例)。");
