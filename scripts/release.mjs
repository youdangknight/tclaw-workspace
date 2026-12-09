import { mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { manifestPrefix, snapshotDirectory, workspaceById, workspaces } from "./workspaces.mjs";

const usage = '用法：node scripts/release.mjs [--workspace 工作台] 版本号 YYYY-MM-DD "本次变更"';
const args = process.argv.slice(2);
let workspaceId = "action";
if (args[0] === "--workspace") {
  workspaceId = args[1];
  args.splice(0, 2);
}
const [version, date, ...summaryWords] = args;
const summary = summaryWords.join(" ").trim();
const workspace = workspaceById(workspaceId);
if (!workspace || !/^\d+\.\d+(?:\.\d+)?$/.test(version ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") || !summary) {
  throw new Error(usage + "\n已登记工作台：" + workspaces.map(item => item.id).join("、") + "。省略 --workspace 时发布行动工作台。");
}
const parsedDate = new Date(date);
if (Number.isNaN(parsedDate.valueOf()) || parsedDate.toISOString().slice(0, 10) !== date) {
  throw new Error("版本日期无效。");
}

const root = fileURLToPath(new URL("../", import.meta.url));
const docs = join(root, "docs");
const manifest = join(docs, "versions.js");
const destination = snapshotDirectory(docs, workspace, version);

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

function renderTasks(markdown, title) {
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
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + escapeHtml(title) + '</title><style>body{margin:0;padding:18px;color:#25314a;font:14px/1.65 "Microsoft YaHei UI",sans-serif}h1{font-size:20px}h2{font-size:17px;margin-top:24px}.table{overflow:auto}table{border-collapse:collapse;font-size:13px;min-width:560px}td,th{text-align:left;vertical-align:top;border:1px solid #dce5f0;padding:7px}th{background:#edf4fd}td:nth-child(1),td:nth-child(3){white-space:nowrap}</style><main>' + markup + "</main></html>";
}

function decoratePrd(prd) {
  const embedded = '<script>if (new URLSearchParams(location.search).has("review")) document.documentElement.classList.add("review-frame");</script><style>.review-frame{scroll-behavior:auto}.review-frame body{background:white}.review-frame .masthead,.review-frame .body>nav{display:none}.review-frame .body{display:block;padding:0}.review-frame section{margin:0;border:0;border-radius:0;padding:16px 13px}.review-frame footer{padding:0 13px 10px}</style>';
  if (!prd.includes("</head>")) throw new Error("PRD 文件缺少 head 结束标签。");
  return prd.replace("</head>", embedded + "</head>");
}

function decoratePrototype(html, releaseVersion) {
  if (!html.includes("</body>")) throw new Error("原型文件缺少 body 结束标签。");
  return html
    .replaceAll("tclaw-feed-scenes-v2", "tclaw-review-records-" + releaseVersion)
    .replaceAll("tclaw-workspace-nav-v1", "tclaw-review-settings-" + releaseVersion)
    .replace("</body>", '<script src="prototype-bridge.js"></script></body>');
}

function assertFileName(name) {
  if (typeof name !== "string" || !/^(?:screens\/)?[^\\/]+$/.test(name) || name.includes("..")) {
    throw new Error("版本文件名无效。");
  }
}

async function snapshotFiles() {
  if (workspace.kind === "prototype") {
    const [prd, prototype, tasks, bridge] = await Promise.all([
      readFile(join(root, workspace.sources.prd), "utf8"),
      readFile(join(root, workspace.sources.prototype), "utf8"),
      readFile(join(root, workspace.sources.tasks), "utf8"),
      readFile(join(root, workspace.sources.bridge), "utf8"),
    ]);
    return [
      [workspace.files.prd, decoratePrd(prd)],
      [workspace.files.prototype, decoratePrototype(prototype, version)],
      [workspace.files.tasks, renderTasks(tasks, workspace.tasksTitle)],
      [workspace.bridgeOutput, bridge],
    ];
  }
  if (workspace.kind === "design") {
    const [design, prd, tasks] = await Promise.all([
      readFile(join(root, workspace.sources.design)),
      readFile(join(root, workspace.sources.prd), "utf8"),
      readFile(join(root, workspace.sources.tasks), "utf8"),
    ]);
    const outputs = [
      [workspace.files.design, design],
      [workspace.files.prd, decoratePrd(prd)],
      [workspace.files.tasks, renderTasks(tasks, workspace.tasksTitle)],
    ];
    if (workspace.assetDir) {
      const assetDir = join(root, workspace.assetDir);
      for (const name of await readdir(assetDir)) {
        assertFileName(name);
        outputs.push(["screens/" + name, await readFile(join(assetDir, name))]);
      }
    }
    return outputs;
  }
  throw new Error("未知的工作台类型。");
}

function placeWorkspace(catalog) {
  let entry = catalog.find(item => item.id === workspace.id);
  if (!entry) {
    entry = {
      id: workspace.id,
      name: workspace.name,
      kind: workspace.kind,
      dir: workspace.dir,
      files: workspace.files,
      releases: [],
    };
    const registryIndex = workspaces.findIndex(item => item.id === workspace.id);
    let insertAt = catalog.length;
    for (let index = 0; index < catalog.length; index += 1) {
      const other = workspaces.findIndex(item => item.id === catalog[index].id);
      if (other === -1 || other > registryIndex) {
        insertAt = index;
        break;
      }
    }
    catalog.splice(insertAt, 0, entry);
  }
  entry.name = workspace.name;
  entry.kind = workspace.kind;
  entry.dir = workspace.dir;
  entry.files = workspace.files;
  return entry;
}

const raw = await exists(manifest) ? (await readFile(manifest, "utf8")).trim() : manifestPrefix + "[];";
if (!raw.startsWith(manifestPrefix) || !raw.endsWith(";")) throw new Error("版本清单格式错误。");
const catalog = JSON.parse(raw.slice(manifestPrefix.length, -1));
if (!Array.isArray(catalog)) throw new Error("版本清单格式错误。");
const entry = placeWorkspace(catalog);
if (entry.releases.some(release => release.version === version) || await exists(destination)) {
  throw new Error("该版本已保存。请使用新的版本号。");
}
entry.releases.unshift({ version, date, summary });
const outputs = await snapshotFiles();
for (const [name] of outputs) assertFileName(name);

await mkdir(dirname(destination), { recursive: true });
const staging = await mkdtemp(join(root, ".release-"));
if (dirname(staging) !== dirname(join(root, "scratch"))) {
  throw new Error("版本目录超出评审项目。");
}
const snapshot = join(staging, "snapshot");
let moved = false;
try {
  await mkdir(snapshot);
  await Promise.all(outputs.map(async ([name, data]) => {
    const target = join(snapshot, name);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, data);
  }));
  await writeFile(join(staging, "versions.js"), manifestPrefix + JSON.stringify(catalog, null, 2) + ";\n");
  await rename(snapshot, destination);
  moved = true;
  await rename(join(staging, "versions.js"), manifest);
} catch (error) {
  if (moved) await rename(destination, snapshot);
  throw error;
} finally {
  await rm(staging, { recursive: true, force: true });
}

const lead = workspace.id === "action" ? "评审入口已指向该版本。" : "该工作台的最新版本已更新。";
console.log("已归档 " + workspace.name + " " + version + "，" + lead);
