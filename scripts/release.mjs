import { mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [version, date, ...summaryWords] = process.argv.slice(2);
const summary = summaryWords.join(" ").trim();
if (!/^\d+\.\d+(?:\.\d+)?$/.test(version ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") || !summary) {
  throw new Error('用法：node scripts/release.mjs 2.1 YYYY-MM-DD "本次变更"');
}
const parsedDate = new Date(date);
if (Number.isNaN(parsedDate.valueOf()) || parsedDate.toISOString().slice(0, 10) !== date) {
  throw new Error("版本日期无效。");
}

const root = fileURLToPath(new URL("../", import.meta.url));
const source = join(root, "source");
const docs = join(root, "docs");
const versions = join(docs, "versions");
const manifest = join(docs, "versions.js");
const destination = join(versions, version);
const manifestPrefix = "window.PRD_RELEASES = ";
const prdFile = "TCLaw-行动工作台-一期PRD-2.0.html";
const prototypeFile = "TCLaw-行动工作台-定稿2.0.html";

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return false;
  }
}

function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function renderTasks(markdown) {
  const blocks = markdown.trim().split(/\r?\n\s*\r?\n/);
  const markup = blocks.map(block => {
    const lines = block.split(/\r?\n/);
    const heading = /^(#{1,3}) (.+)$/.exec(lines[0]);
    if (heading && lines.length === 1) {
      const level = heading[1].length;
      return "<h" + level + ">" + escapeHtml(heading[2]) + "</h" + level + ">";
    }
    if (lines.every(line => line.startsWith("|"))) {
      const cells = line => line.trim().slice(1, -1).split("|").map(value => escapeHtml(value.trim()));
      const header = "<thead><tr><th scope=\"col\">" + cells(lines[0]).join("</th><th scope=\"col\">") + "</th></tr></thead>";
      const rows = lines.slice(2).map(line => "<tr><td>" + cells(line).join("</td><td>") + "</td></tr>").join("");
      return "<div class=\"table\"><table>" + header + "<tbody>" + rows + "</tbody></table></div>";
    }
    if (lines.every(line => /^\d+\. /.test(line))) {
      return "<ol>" + lines.map(line => "<li>" + escapeHtml(line.replace(/^\d+\. /, "")) + "</li>").join("") + "</ol>";
    }
    return "<p>" + escapeHtml(block) + "</p>";
  }).join("\n");
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>一期研发任务</title><style>body{margin:0;padding:18px;color:#25314a;font:14px/1.65 "Microsoft YaHei UI",sans-serif}h1{font-size:20px}h2{font-size:17px;margin-top:24px}.table{overflow:auto}table{border-collapse:collapse;font-size:13px;min-width:560px}td,th{text-align:left;vertical-align:top;border:1px solid #dce5f0;padding:7px}th{background:#edf4fd}td:nth-child(1),td:nth-child(3){white-space:nowrap}</style><main>' + markup + "</main></html>";
}

function decoratePrd(prd) {
  const embedded = '<script>if (new URLSearchParams(location.search).has("review")) document.documentElement.classList.add("review-frame");</script><style>.review-frame{scroll-behavior:auto}.review-frame body{background:white}.review-frame .masthead,.review-frame .body>nav{display:none}.review-frame .body{display:block;padding:0}.review-frame section{margin:0;border:0;border-radius:0;padding:16px 13px}.review-frame footer{padding:0 13px 10px}</style>';
  if (!prd.includes("</head>")) throw new Error("PRD 文件缺少 head 结束标签。");
  return prd.replace("</head>", embedded + "</head>");
}

function decoratePrototype(html) {
  if (!html.includes("</body>")) throw new Error("原型文件缺少 body 结束标签。");
  return html
    .replaceAll("tclaw-feed-scenes-v2", "tclaw-review-records-" + version)
    .replaceAll("tclaw-action-wb-v3", "tclaw-review-records-" + version)
    .replaceAll("tclaw-workspace-nav-v1", "tclaw-review-settings-" + version)
    .replaceAll("tclaw-workspace-nav-v3", "tclaw-review-settings-" + version)
    .replace("</body>", '<script src="prototype-bridge.js"></script></body>');
}

const catalog = await exists(manifest)
  ? JSON.parse((await readFile(manifest, "utf8")).trim().slice(manifestPrefix.length).replace(/;$/, ""))
  : [];
if (catalog.some(release => release.version === version) || await exists(destination)) {
  throw new Error("该版本已保存。请使用新的版本号。");
}
const [prd, prototype, tasks, bridge] = await Promise.all([
  readFile(join(source, prdFile), "utf8"),
  readFile(join(source, prototypeFile), "utf8"),
  readFile(join(source, "tasks.md"), "utf8"),
  readFile(new URL("prototype-bridge.js", import.meta.url), "utf8"),
]);
const prdSnapshot = decoratePrd(prd);
const prototypeSnapshot = decoratePrototype(prototype);
const tasksSnapshot = renderTasks(tasks);

await mkdir(versions, { recursive: true });
const staging = await mkdtemp(join(root, ".release-"));
if (dirname(staging) !== dirname(join(root, "scratch")) || dirname(destination) !== versions) {
  throw new Error("版本目录超出评审项目。");
}
const snapshot = join(staging, "snapshot");
let moved = false;
try {
  await mkdir(snapshot);
  await Promise.all([
    writeFile(join(snapshot, prdFile), prdSnapshot),
    writeFile(join(snapshot, prototypeFile), prototypeSnapshot),
    writeFile(join(snapshot, "tasks.html"), tasksSnapshot),
    writeFile(join(snapshot, "prototype-bridge.js"), bridge),
    writeFile(join(staging, "versions.js"), manifestPrefix + JSON.stringify([{ version, date, summary }, ...catalog], null, 2) + ";\n"),
  ]);
  await rename(snapshot, destination);
  moved = true;
  await rename(join(staging, "versions.js"), manifest);
} catch (error) {
  if (moved) await rename(destination, snapshot);
  throw error;
} finally {
  await rm(staging, { recursive: true, force: true });
}

console.log("已归档 " + version + "，评审入口已指向该版本。");
