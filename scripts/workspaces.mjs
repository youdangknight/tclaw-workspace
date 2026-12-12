import { isAbsolute, join, relative, sep } from "node:path";

export const manifestPrefix = "window.PRD_WORKSPACES = ";

export const workspaces = [
  {
    id: "action",
    name: "行动工作台",
    kind: "prototype",
    dir: "versions",
    tasksTitle: "行动工作台研发任务",
    sources: {
      prd: "source/TCLaw-行动工作台-一期PRD-2.0.html",
      prototype: "source/TCLaw-行动工作台-定稿2.0.html",
      tasks: "source/tasks.md",
      bridge: "scripts/prototype-bridge.js",
    },
    files: {
      prototype: "TCLaw-行动工作台-定稿2.0.html",
      prd: "TCLaw-行动工作台-一期PRD-2.0.html",
      tasks: "tasks.html",
    },
    bridgeOutput: "prototype-bridge.js",
  },
  {
    id: "ai-create",
    name: "AI创作工作台",
    kind: "design",
    dir: "versions/ai-create",
    tasksTitle: "AI创作工作台研发任务",
    sources: {
      design: "source/ai-create/design.png",
      prd: "source/ai-create/prd.html",
      tasks: "source/ai-create/tasks.md",
    },
    assetDir: "source/ai-create/screens",
    files: {
      design: "design.png",
      prd: "prd.html",
      tasks: "tasks.html",
    },
  },
];

export function workspaceById(id) {
  return workspaces.find(workspace => workspace.id === id);
}

export function relativeSnapshot(workspace, version) {
  if (!/^\d+\.\d+(?:\.\d+)?$/.test(version ?? "")) throw new Error("版本号无效。");
  if (!workspace || !/^versions(?:\/[a-z0-9-]+)*$/.test(workspace.dir ?? "")) {
    throw new Error("工作台目录无效。");
  }
  return workspace.dir + "/" + version;
}

export function snapshotDirectory(docsRoot, workspace, version) {
  const destination = join(docsRoot, relativeSnapshot(workspace, version));
  const versionsRoot = join(docsRoot, "versions");
  const rel = relative(versionsRoot, destination);
  if (!rel || rel === ".." || rel.split(sep).includes("..") || isAbsolute(rel)) {
    throw new Error("版本目录超出评审项目。");
  }
  return destination;
}
