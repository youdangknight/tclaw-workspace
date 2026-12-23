"use strict";

const workspaces = window.PRD_WORKSPACES;
function latestLivingVer(prd) {
  const vers = prd?.versions;
  return Array.isArray(vers) && vers.length ? vers[vers.length - 1].id : "1211";
}

const LIVING_CONFIGS = {
  action: {
    data: window.ACTION_LIVING_PRD,
    frameSrc: "action-1211-demo.html?v=20261223c",
    defaultVer: "1218-v0.1",
    group: "工作台",
    titlePrefix: "行动工作台 PRD",
  },
  "ai-create": {
    data: window.AI_CREATE_LIVING_PRD,
    frameSrc: "ai-create-demo.html",
    defaultVer: latestLivingVer(window.AI_CREATE_LIVING_PRD),
    group: "工作台",
    titlePrefix: "AI创作工作台 PRD",
  },
};
let activeLivingWsId = "action";
let livingPrd = LIVING_CONFIGS.action.data;

const appBody = document.querySelector("#app-body");
const toggleDirBtn = document.querySelector("#toggle-dir-btn");
const closeDirBtn = document.querySelector("#close-dir-btn");
const brandCrumb = document.querySelector("#brand-crumb");
const crumbGroup = document.querySelector("#crumb-group");
const crumbItem = document.querySelector("#crumb-item");
const workspaceNav = document.querySelector("#workspace-nav");
const workspaceMenu = document.querySelector("#workspace-menu");
const livingControls = document.querySelector("#living-controls");
const releaseControls = document.querySelector("#release-controls");
const verSelect = document.querySelector("#ver-select");
const toggleLivingDocsBtn = document.querySelector("#toggle-living-docs");

const modePrototypeBtn = document.querySelector("#mode-prototype");
const modeAnnotateBtn = document.querySelector("#mode-annotate");
const stageCountEl = document.querySelector("#stage-count");
const paneStage = document.querySelector("#pane-stage");
const paneDocs = document.querySelector("#pane-docs");

// Living PRD 舞台与一体化右侧栏节点
const livingReview = document.querySelector("#living-review");
const livingScreenSelect = document.querySelector("#living-screen-select");
const stageScaleLabel = document.querySelector("#stage-scale-label");
const stageZoomOutBtn = document.querySelector("#stage-zoom-out");
const stageZoomInBtn = document.querySelector("#stage-zoom-in");
const stageZoomFitBtn = document.querySelector("#stage-zoom-fit");
const stageCanvas = document.querySelector("#living-stage-canvas");
const stageInner = document.querySelector("#stage-inner");
const stageFrameBox = document.querySelector("#stage-frame-box");
const livingDemoFrame = document.querySelector("#living-demo-frame");
const stageOverlay = document.querySelector("#living-stage-overlay");
const stageBezierSvg = document.querySelector("#stage-bezier-svg");
const stageMarkersLayer = document.querySelector("#stage-markers-layer");
const splitResizer = document.querySelector("#split-resizer");
const solutionHeading = document.querySelector("#solution-heading");
const livingLogicBody = document.querySelector("#living-logic-body");
const livingCopyPageBtn = document.querySelector("#living-copy-page");
const livingPageNameEl = document.querySelector("#living-page-name");
const livingPageChangeChip = document.querySelector("#living-page-change-chip");
const livingStatStageEl = document.querySelector("#living-stat-stage");
const livingStatOtherEl = document.querySelector("#living-stat-other");
const livingStatChangeWrap = document.querySelector("#living-stat-change-wrap");
const livingStatChangeEl = document.querySelector("#living-stat-change");
const livingVersionChangesEl = document.querySelector("#living-version-changes");
const livingChangesCountEl = document.querySelector("#living-changes-count");
const livingChangesListEl = document.querySelector("#living-changes-list");

// 兼容旧快照与 AI创作工作台节点
const releaseSelect = document.querySelector("#release-select");
const historyList = document.querySelector("#release-history");
const review = document.querySelector("#review");
const stagePanel = document.querySelector("#stage-panel");
const stageHeading = document.querySelector("#stage-heading");
const prototype = document.querySelector("#prototype-frame");
const designStage = document.querySelector("#design-stage");
const designImage = document.querySelector("#design-image");
const designPins = document.querySelector("#design-pins");
const zoomDesign = document.querySelector("#zoom-design");
const lightbox = document.querySelector("#design-lightbox");
const lightboxCaption = document.querySelector("#lightbox-caption");
const lightboxScroll = document.querySelector("#lightbox-scroll");
const lightboxImage = document.querySelector("#lightbox-image");
const zoomLevel = document.querySelector("#zoom-level");
const zoomOut = document.querySelector("#zoom-out");
const zoomIn = document.querySelector("#zoom-in");
const documentFrame = document.querySelector("#document-frame");
const feedback = document.querySelector("#annotation-feedback");
const annotationsRoot = document.querySelector("#annotations");
const prototypeLink = document.querySelector("#open-prototype");
const documentLink = document.querySelector("#open-document");

const annotations = {
  workbench: "design-nav",
  "work-log": "design-log",
  "add-todo": "design-list",
  "join-chat": "review-dialogue",
};
const zoomSteps = [1, 1.5, 2, 3, "native"];

const actionPins = [
  { anchor: "workbench", n: "1", title: "工作台入口", body: "点击左侧「工作台」直接进入行动工作台全页。", selector: "#navigation [data-action=\"daily\"]" },
  { anchor: "work-log", n: "2", title: "工作记录", body: "打开工作记录，查看每一轮同步留下的结果。", selector: "#full-feed [data-action=\"work-log\"]" },
  { anchor: "add-todo", n: "3", title: "添加待办", body: "在待办里提交标题。说明和截止日期可以不填。", selector: "#full-feed [data-action=\"add\"]" },
  { anchor: "join-chat", n: "4", title: "加入对话", body: "按模板把任务卡片填入输入框，不覆盖已经写好的草稿。", selector: "#full-feed [data-action=\"context\"]" },
];
const sectionAnchor = {
  "design-nav": "workbench",
  "design-log": "work-log",
  "design-list": "add-todo",
  "review-dialogue": "join-chat",
};

const PROTO_W = 1080;
const PROTO_H = 680;
const EXT_CARD_W = 212;
const EXT_GUTTER = 24;

let viewMode = "living"; // "living" | "legacy"
let livingDemoReady = false;
let pendingDemoScene = "";
let reportedAnchors = [];
let lastComputedScale = 1;
let livingState = {
  screenId: livingPrd?.screens?.[0]?.id || "workbench-full",
  annotate: true,
  ver: latestLivingVer(livingPrd),
  selectedPinId: "",
  hoverPinId: "",
  docsOpen: true,
  manualScale: null,
};

let currentWorkspace;
let currentRelease;
let activeDocument = "prd";
let pendingAnnotation;
let prototypeReady = false;
let zoomIndex = 0;
let designScreens = [];
let designScreenIndex = 0;
let openPinKey = "";
const frameOrigin = location.protocol === "file:" ? "null" : location.origin;

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function readRoute() {
  const params = new URLSearchParams(location.hash.replace(/^#/, ""));
  return {
    workspaceId: params.get("w") || "",
    version: params.get("v") || "",
    screen: params.get("screen") || "",
    mode: params.get("mode") || "",
    ver: params.get("ver") || "",
  };
}

function hashFor(workspace, version) {
  if (workspace.id === "action") return version ? "v=" + encodeURIComponent(version) : "";
  const params = new URLSearchParams();
  params.set("w", workspace.id);
  if (version) params.set("v", version);
  return params.toString();
}

function livingHash() {
  const params = new URLSearchParams();
  if (activeLivingWsId !== "action") params.set("w", activeLivingWsId);
  if (livingState.screenId && livingState.screenId !== livingPrd.screens[0].id) {
    params.set("screen", livingState.screenId);
  }
  if (!livingState.annotate) params.set("mode", "prototype");
  const defVer = latestLivingVer(livingPrd);
  if (livingState.ver !== defVer) params.set("ver", livingState.ver);
  return params.toString();
}

function syncLivingHash() {
  if (viewMode !== "living") return;
  const next = livingHash();
  const nextUrl = next ? "#" + next : location.pathname + location.search;
  history.replaceState(null, "", nextUrl);
}

function navigate(hash) {
  if (location.hash.replace(/^#/, "") === hash) {
    applyRoute();
    return;
  }
  location.hash = hash;
}

function resolve(route) {
  const named = workspaces.find(workspace => workspace.id === route.workspaceId);
  if (named) {
    const matched = named.releases.find(release => release.version === route.version);
    return { workspace: named, release: matched || named.releases[0], explicit: Boolean(matched) };
  }
  if (route.version) {
    for (const workspace of workspaces) {
      const matched = workspace.releases.find(release => release.version === route.version);
      if (matched) return { workspace, release: matched, explicit: true };
    }
  }
  const workspace = workspaces.find(item => item.id === "action") || workspaces[0];
  return { workspace, release: workspace.releases[0], explicit: false };
}

function isLivingRoute(route, resolved) {
  return Boolean(LIVING_CONFIGS[resolved.workspace.id]?.data && !route.version);
}

// =========================================================================
// SVG 流程图生成器（清晰有序、严格二态、无冗长文字）
// =========================================================================

function svgIngestTimeline() {
  return `
    <div class="svg-flow-card">
      <div class="svg-flow-title">流程图 1 · 数转灰度与工作日采集窗口（北京时间）</div>
      <svg viewBox="0 0 640 165" aria-label="采集与灰度流程图">
        <defs>
          <marker id="arr1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L8 5 L0 9 z" fill="#64748b"/>
          </marker>
        </defs>
        <rect x="8" y="12" width="136" height="52" rx="8" fill="#eff6ff" stroke="#93c5fd"/>
        <text x="76" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="#1e3a8a">1. 灰度默认接入</text>
        <text x="76" y="51" text-anchor="middle" font-size="10.5" fill="#3b82f6">本人可读来源免手动授权</text>
        <line x1="144" y1="38" x2="168" y2="38" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr1)"/>

        <rect x="170" y="12" width="144" height="52" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="242" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">2. 首次历史初始化</text>
        <text x="242" y="51" text-anchor="middle" font-size="10.5" fill="#475569">未完成 OA + 回溯 24h</text>
        <line x1="314" y1="38" x2="338" y2="38" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr1)"/>

        <rect x="340" y="12" width="148" height="52" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="414" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">3. 工作日增量轮询</text>
        <text x="414" y="51" text-anchor="middle" font-size="10.5" fill="#475569">08:00–22:00 每小时错峰</text>
        <line x1="488" y1="38" x2="512" y2="38" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr1)"/>

        <rect x="514" y="12" width="118" height="52" rx="8" fill="#ecfdf5" stroke="#6ee7b7"/>
        <text x="573" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="#065f46">4. 重新汇总</text>
        <text x="573" y="51" text-anchor="middle" font-size="10.5" fill="#047857">复用增量 · 合并在途</text>

        <rect x="8" y="88" width="144" height="36" rx="6" fill="#f1f5f9" stroke="#cbd5e1"/>
        <text x="80" y="104" text-anchor="middle" font-size="11" font-weight="600" fill="#475569">00:00 – 08:00</text>
        <text x="80" y="118" text-anchor="middle" font-size="10" fill="#64748b">暂停采集与重试</text>

        <rect x="160" y="88" width="320" height="36" rx="6" fill="#eff6ff" stroke="#93c5fd"/>
        <text x="320" y="104" text-anchor="middle" font-size="11" font-weight="700" fill="#1d4ed8">08:00 – 22:00（工作日运行窗）</text>
        <text x="320" y="118" text-anchor="middle" font-size="10" fill="#2563eb">首轮补拉停采增量 · 空轮次跳过模型 · 失败单渠道独立恢复</text>

        <rect x="488" y="88" width="144" height="36" rx="6" fill="#f1f5f9" stroke="#cbd5e1"/>
        <text x="560" y="104" text-anchor="middle" font-size="11" font-weight="600" fill="#475569">22:00 起 / 休息日</text>
        <text x="560" y="118" text-anchor="middle" font-size="10" fill="#64748b">不启新轮 · 顺延下工作日</text>

        <text x="8" y="150" font-size="10.5" fill="#64748b">* 每次按稳定记录 ID 分页去重，可靠保存后再推进游标；工作记录归属以轮次开始时间为准。</text>
      </svg>
    </div>
  `;
}

function svgJudgeFlow() {
  return `
    <div class="svg-flow-card">
      <div class="svg-flow-title">流程图 2 · 来源识别与去重合并决策</div>
      <svg viewBox="0 0 640 148" aria-label="来源识别与合并流程图">
        <defs>
          <marker id="arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L8 5 L0 9 z" fill="#64748b"/>
          </marker>
        </defs>
        <rect x="8" y="22" width="112" height="46" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="64" y="43" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">收到来源记录</text>
        <text x="64" y="58" text-anchor="middle" font-size="10" fill="#64748b">5 类接入渠道</text>
        <line x1="120" y1="45" x2="146" y2="45" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr2)"/>

        <rect x="148" y="18" width="150" height="54" rx="8" fill="#eff6ff" stroke="#93c5fd"/>
        <text x="223" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e3a8a">能否关联已有任务？</text>
        <text x="223" y="56" text-anchor="middle" font-size="10" fill="#3b82f6">匹配来源 ID / 单号 / 目标</text>

        <line x1="298" y1="34" x2="352" y2="28" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr2)"/>
        <text x="323" y="25" font-size="10" font-weight="700" fill="#047857">是</text>
        <rect x="354" y="8" width="278" height="40" rx="7" fill="#ecfdf5" stroke="#6ee7b7"/>
        <text x="493" y="25" text-anchor="middle" font-size="11.5" font-weight="700" fill="#065f46">追加来源与进展 · 刷新摘要</text>
        <text x="493" y="40" text-anchor="middle" font-size="10" fill="#047857">若为权威回执，按原任务目标判断是否达到已解决</text>

        <line x1="223" y1="72" x2="223" y2="96" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr2)"/>
        <text x="230" y="89" font-size="10" font-weight="700" fill="#64748b">否</text>

        <rect x="128" y="98" width="190" height="42" rx="8" fill="#fff7ed" stroke="#fdba74"/>
        <text x="223" y="116" text-anchor="middle" font-size="11" font-weight="700" fill="#9a3412">本人负责且动作未完成？</text>
        <text x="223" y="131" text-anchor="middle" font-size="10" fill="#c2410c">点名 / OA 办理人 / 纪要负责人</text>

        <line x1="318" y1="119" x2="352" y2="119" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr2)"/>
        <text x="333" y="113" font-size="10" font-weight="700" fill="#2563eb">符合</text>
        <rect x="354" y="98" width="156" height="42" rx="7" fill="#eff6ff" stroke="#93c5fd"/>
        <text x="432" y="116" text-anchor="middle" font-size="11" font-weight="700" fill="#1e3a8a">新建「未解决」任务</text>
        <text x="432" y="131" text-anchor="middle" font-size="10" fill="#3b82f6">生成标题·依据·完成条件</text>

        <line x1="510" y1="119" x2="528" y2="119" stroke="#cbd5e1" stroke-dasharray="3 2"/>
        <rect x="528" y="98" width="104" height="42" rx="7" fill="#f1f5f9" stroke="#cbd5e1"/>
        <text x="580" y="116" text-anchor="middle" font-size="11" font-weight="600" fill="#475569">不符 → 跳过</text>
        <text x="580" y="131" text-anchor="middle" font-size="9.5" fill="#64748b">纯抄送 / 他人负责</text>
      </svg>
    </div>
  `;
}

function svgDialogueFlow() {
  return `
    <div class="svg-flow-card">
      <div class="svg-flow-title">流程图 3 · 「添加到对话 / 继续对话」与「进展」回写流</div>
      <svg viewBox="0 0 640 124" aria-label="添加到对话流程图">
        <defs>
          <marker id="arr3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L8 5 L0 9 z" fill="#64748b"/>
          </marker>
        </defs>
        <rect x="8" y="24" width="112" height="58" rx="8" fill="#f5f3ff" stroke="#c4b5fd"/>
        <text x="64" y="46" text-anchor="middle" font-size="11.5" font-weight="700" fill="#5b21b6">1. 添加到对话</text>
        <text x="64" y="62" text-anchor="middle" font-size="10" fill="#7c3aed">全页 / 侧栏入口</text>
        <text x="64" y="75" text-anchor="middle" font-size="9.5" fill="#7c3aed">已关联显示继续对话</text>
        <line x1="120" y1="53" x2="140" y2="53" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr3)"/>

        <rect x="142" y="24" width="150" height="58" rx="8" fill="#eff6ff" stroke="#93c5fd"/>
        <text x="217" y="44" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e3a8a">2. 四段式带入会话</text>
        <text x="217" y="60" text-anchor="middle" font-size="10" fill="#2563eb">标题 + 摘要 + 目标 + 详情</text>
        <text x="217" y="75" text-anchor="middle" font-size="9.5" fill="#2563eb">首次新建 · 重复返回原会话</text>
        <line x1="292" y1="53" x2="312" y2="53" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr3)"/>

        <rect x="314" y="24" width="146" height="58" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="387" y="44" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">3. 研判与对外确认</text>
        <text x="387" y="60" text-anchor="middle" font-size="10" fill="#475569">遇阻 / 待反馈保持未解决</text>
        <text x="387" y="75" text-anchor="middle" font-size="9.5" fill="#475569">对外操作先展示再确认</text>
        <line x1="460" y1="53" x2="480" y2="53" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr3)"/>

        <rect x="482" y="24" width="150" height="58" rx="8" fill="#ecfdf5" stroke="#6ee7b7"/>
        <text x="557" y="44" text-anchor="middle" font-size="11.5" font-weight="700" fill="#065f46">4. 回写「进展」/销项</text>
        <text x="557" y="60" text-anchor="middle" font-size="10" fill="#047857">中间结论写蓝色进展条</text>
        <text x="557" y="75" text-anchor="middle" font-size="9.5" fill="#047857">达成目标后更新为已解决</text>

        <text x="8" y="109" font-size="10.5" fill="#64748b">* 权限不足或等待审批时绝不假装完成，仅在卡片写入「进展」提示用户后续处理方式。</text>
      </svg>
    </div>
  `;
}

function svgStateMachine() {
  return `
    <div class="svg-flow-card">
      <div class="svg-flow-title">流程图 4 · 严格二态流转与三条销项路径</div>
      <svg viewBox="0 0 640 132" aria-label="状态二态流转图">
        <defs>
          <marker id="arr4" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L8 5 L0 9 z" fill="#2563eb"/>
          </marker>
          <marker id="arr4r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L8 5 L0 9 z" fill="#d97706"/>
          </marker>
        </defs>
        <rect x="14" y="28" width="146" height="68" rx="10" fill="#fff7ed" stroke="#fb923c" stroke-width="1.8"/>
        <text x="87" y="55" text-anchor="middle" font-size="13.5" font-weight="700" fill="#9a3412">未解决</text>
        <text x="87" y="74" text-anchor="middle" font-size="10" fill="#c2410c">采集新建 / 手动添加 / 重开</text>
        <text x="87" y="88" text-anchor="middle" font-size="9.5" fill="#c2410c">（草稿/催办/待审批保持此态）</text>

        <line x1="160" y1="44" x2="466" y2="44" stroke="#2563eb" stroke-width="1.6" marker-end="url(#arr4)"/>
        <rect x="200" y="12" width="226" height="44" rx="6" fill="#eff6ff" stroke="#93c5fd"/>
        <text x="313" y="28" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e3a8a">三条销项路径（仅由此变更为已解决）</text>
        <text x="313" y="44" text-anchor="middle" font-size="10" fill="#2563eb">① 卡片「标记已解决」 ② 对话达标确认 ③ 权威回执</text>

        <line x1="474" y1="84" x2="168" y2="84" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#arr4r)"/>
        <text x="318" y="102" text-anchor="middle" font-size="10" font-weight="600" fill="#b45309">手动重开：保留历史来源与记录，旧成功回执不再二次自动关闭</text>

        <rect x="476" y="28" width="150" height="68" rx="10" fill="#ecfdf5" stroke="#10b981" stroke-width="1.8"/>
        <text x="551" y="55" text-anchor="middle" font-size="13.5" font-weight="700" fill="#065f46">已解决</text>
        <text x="551" y="74" text-anchor="middle" font-size="10" fill="#047857">全页与侧栏计数同步更新</text>
        <text x="551" y="88" text-anchor="middle" font-size="9.5" fill="#047857">灰显 + 标题删除线</text>

        <text x="14" y="123" font-size="10.5" fill="#64748b">* 全系统仅此两态，「全部」仅作筛选视图，内部重试、等待回执均不新增状态。</text>
      </svg>
    </div>
  `;
}

function svgV1218ArchiveFlow() {
  return `
    <div class="svg-flow-card">
      <div class="svg-flow-title">流程图 1 · 全页自动 / 手动归档与单条恢复</div>
      <svg viewBox="0 0 640 116" aria-label="自动与手动归档及恢复流程图">
        <defs>
          <marker id="arrArch" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L8 5 L0 9 z" fill="#7c3aed"/>
          </marker>
        </defs>
        <rect x="8" y="16" width="194" height="54" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="105" y="37" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">1. 超 7 天自动 / 卡片手动归档</text>
        <text x="105" y="54" text-anchor="middle" font-size="10" fill="#475569">作用于全部任务 · 卡片左侧「归档」</text>
        <line x1="202" y1="43" x2="226" y2="43" stroke="#7c3aed" stroke-width="1.5" marker-end="url(#arrArch)"/>

        <rect x="228" y="16" width="184" height="54" rx="8" fill="#f5f3ff" stroke="#c4b5fd"/>
        <text x="320" y="37" text-anchor="middle" font-size="11.5" font-weight="700" fill="#5b21b6">2. 移入全页「已归档」</text>
        <text x="320" y="54" text-anchor="middle" font-size="10" fill="#7c3aed">无开关配置 · 不计主列表计数</text>
        <line x1="412" y1="43" x2="436" y2="43" stroke="#7c3aed" stroke-width="1.5" marker-end="url(#arrArch)"/>

        <rect x="438" y="16" width="194" height="54" rx="8" fill="#eff6ff" stroke="#93c5fd"/>
        <text x="535" y="37" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e3a8a">3. 列表查看并支持「恢复」</text>
        <text x="535" y="54" text-anchor="middle" font-size="10" fill="#2563eb">点击恢复回主列表 · 同步计数</text>

        <text x="8" y="96" font-size="10.5" fill="#64748b">* 侧栏空间受限不加归档按钮与弹窗入口；恢复后保留原状态与来源，且不再重复自动归档。</text>
      </svg>
    </div>
  `;
}

function svgV1218CreateToolFlow() {
  return `
    <div class="svg-flow-card">
      <div class="svg-flow-title">流程图 · 对话自然语言创建待办（1225 主流程）</div>
      <svg viewBox="0 0 420 510" aria-label="对话自然语言创建待办六步主流程图">
        <defs>
          <marker id="arrCt" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L8 5 L0 9 z" fill="#64748b"/>
          </marker>
          <marker id="arrCtOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L8 5 L0 9 z" fill="#059669"/>
          </marker>
        </defs>

        <rect x="16" y="10" width="388" height="56" rx="10" fill="#f5f3ff" stroke="#c4b5fd" stroke-width="1.2"/>
        <text x="210" y="33" text-anchor="middle" font-size="12.5" font-weight="700" fill="#5b21b6">1. 用户在对话中输入建待办语句</text>
        <text x="210" y="52" text-anchor="middle" font-size="10.5" fill="#7c3aed">（如：帮我记个待办：12月25日前完成报销审批 / 帮我记个待办）</text>
        <line x1="210" y1="66" x2="210" y2="85" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrCt)"/>

        <rect x="16" y="88" width="388" height="56" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
        <text x="210" y="111" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">2. 提取待办信息并检查近 7 天重复</text>
        <text x="210" y="130" text-anchor="middle" font-size="10.5" fill="#475569">提炼：待办标题、补充说明、截止日期（年/月/日）</text>
        <line x1="210" y1="144" x2="210" y2="163" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrCt)"/>

        <rect x="16" y="166" width="388" height="68" rx="10" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.2"/>
        <text x="210" y="189" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1e3a8a">3. 对话中弹出「待办表单卡片」</text>
        <text x="210" y="207" text-anchor="middle" font-size="10.5" fill="#1d4ed8">• 已提取字段自动预填，缺失字段留空</text>
        <text x="210" y="223" text-anchor="middle" font-size="10.5" fill="#1d4ed8">• 近 7 天有相似任务时，副标题提示《已有待办名》</text>
        <line x1="210" y1="234" x2="210" y2="253" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrCt)"/>

        <rect x="56" y="256" width="308" height="44" rx="22" fill="#fffbeb" stroke="#fcd34d" stroke-width="1.2"/>
        <text x="210" y="282" text-anchor="middle" font-size="12" font-weight="700" fill="#92400e">4. 用户在表单卡片中确认或补填</text>

        <path d="M 145 300 L 145 312 L 91 312 L 91 341" fill="none" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrCt)"/>
        <rect x="42" y="317" width="98" height="17" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="91" y="329" text-anchor="middle" font-size="9.5" fill="#475569">取消 / 不操作</text>

        <rect x="16" y="344" width="150" height="62" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>
        <text x="91" y="370" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">不创建待办</text>
        <text x="91" y="389" text-anchor="middle" font-size="10" fill="#64748b">防误建 · 工作台无变化</text>

        <path d="M 275 300 L 275 312 L 293 312 L 293 341" fill="none" stroke="#059669" stroke-width="1.5" marker-end="url(#arrCtOk)"/>
        <rect x="212" y="317" width="162" height="17" rx="8" fill="#ecfdf5" stroke="#6ee7b7"/>
        <text x="293" y="329" text-anchor="middle" font-size="9.5" fill="#047857">核对 / 补填后点「提交内容」</text>

        <rect x="182" y="344" width="222" height="62" rx="10" fill="#ecfdf5" stroke="#6ee7b7" stroke-width="1.2"/>
        <text x="293" y="370" text-anchor="middle" font-size="12" font-weight="700" fill="#065f46">5. 创建成功 · 同步落库</text>
        <text x="293" y="389" text-anchor="middle" font-size="10.5" fill="#047857">归入「手动添加 · 未解决」</text>
        <line x1="293" y1="406" x2="293" y2="425" stroke="#059669" stroke-width="1.5" marker-end="url(#arrCtOk)"/>

        <rect x="16" y="428" width="388" height="70" rx="10" fill="#f0fdf4" stroke="#86efac" stroke-width="1.2"/>
        <text x="210" y="451" text-anchor="middle" font-size="12.5" font-weight="700" fill="#166534">6. 双区域即时联动</text>
        <text x="210" y="470" text-anchor="middle" font-size="10.5" fill="#15803d">• 对话区：表单卡收起为「内容已提交」（可展开查看）</text>
        <text x="210" y="486" text-anchor="middle" font-size="10.5" fill="#15803d">• 工作台（侧栏 &amp; 全页）：新待办置顶插入，计数 +1</text>
      </svg>
    </div>
  `;
}

// =========================================================================
// pmprd 同款外部标注防重叠排布 + 贝塞尔虚线引线渲染
// =========================================================================

function layoutColumn(items, opts) {
  const sorted = [...items].sort((a, b) => a.targetY - b.targetY);
  const tops = [];
  let cursor = opts.top;
  for (const item of sorted) {
    const top = Math.max(item.targetY, cursor);
    tops.push(top);
    cursor = top + item.height + opts.gap;
  }
  let limit = opts.bottom;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const maxTop = limit - sorted[i].height;
    if (tops[i] > maxTop) tops[i] = Math.max(maxTop, opts.top);
    limit = tops[i] - opts.gap;
  }
  for (let i = 1; i < sorted.length; i++) {
    const min = tops[i - 1] + sorted[i - 1].height + opts.gap;
    if (tops[i] < min) tops[i] = min;
  }
  return new Map(sorted.map((item, i) => [item.key, tops[i]]));
}

function currentLivingScreen() {
  const found = livingPrd.screens.find(s => s.id === livingState.screenId);
  if (found && (!found.verOnly || found.verOnly === livingState.ver)) return found;
  return livingPrd.screens[0];
}

function pinMatchesVersion(pin) {
  if (activeLivingWsId === "action") return pin.ver === livingState.ver;
  return pin.ver === "1211";
}

function svgAiModeFlow() {
  return `
    <div class="svg-flow-card">
      <div class="svg-flow-title">流程图 1 · 图像 / 视频双模式切换与瀑布流联动</div>
      <svg viewBox="0 0 640 124" aria-label="双模式与瀑布流联动流程图">
        <defs>
          <marker id="arrAi1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L8 5 L0 9 z" fill="#64748b"/>
          </marker>
        </defs>
        <rect x="8" y="18" width="144" height="58" rx="8" fill="#eff6ff" stroke="#93c5fd"/>
        <text x="80" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e3a8a">默认进入「图像」</text>
        <text x="80" y="56" text-anchor="middle" font-size="10" fill="#2563eb">Nano Banana 2 · 1:1 · 2K</text>
        <text x="80" y="69" text-anchor="middle" font-size="9.5" fill="#3b82f6">下方展示 9 条图片案例</text>
        <line x1="152" y1="47" x2="182" y2="47" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrAi1)"/>

        <rect x="184" y="18" width="148" height="58" rx="8" fill="#f5f3ff" stroke="#c4b5fd"/>
        <text x="258" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#5b21b6">切换「图像 / 视频」</text>
        <text x="258" y="56" text-anchor="middle" font-size="10" fill="#7c3aed">保留已输入提示词</text>
        <text x="258" y="69" text-anchor="middle" font-size="9.5" fill="#7c3aed">参数重设为目标默认值</text>
        <line x1="332" y1="47" x2="362" y2="47" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrAi1)"/>

        <rect x="364" y="18" width="136" height="58" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="432" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">「视频」模式激活</text>
        <text x="432" y="56" text-anchor="middle" font-size="10" fill="#475569">Seedance 2.5 · 720p · 5s</text>
        <text x="432" y="69" text-anchor="middle" font-size="9.5" fill="#475569">上传位变首帧 ⇄ 尾帧</text>
        <line x1="500" y1="47" x2="526" y2="47" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrAi1)"/>

        <rect x="528" y="18" width="104" height="58" rx="8" fill="#ecfdf5" stroke="#6ee7b7"/>
        <text x="580" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#065f46">瀑布流同步</text>
        <text x="580" y="56" text-anchor="middle" font-size="10" fill="#047857">切为 6 条视频</text>
        <text x="580" y="69" text-anchor="middle" font-size="9.5" fill="#047857">悬停静音播放</text>

        <text x="8" y="106" font-size="10.5" fill="#64748b">* 输入框下方直接展示瀑布流，不设多余分类筛选条；悬停卡片即可「做同款」，点击空白区打开详情弹窗。</text>
      </svg>
    </div>
  `;
}

function svgAiRemixFlow() {
  return `
    <div class="svg-flow-card">
      <div class="svg-flow-title">流程图 2 · 案例「做同款」回填（带入原图与首尾帧）</div>
      <svg viewBox="0 0 640 120" aria-label="案例做同款回填流程图">
        <defs>
          <marker id="arrAi2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L8 5 L0 9 z" fill="#64748b"/>
          </marker>
        </defs>
        <rect x="8" y="18" width="140" height="56" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="78" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">1. 触发「做同款」</text>
        <text x="78" y="57" text-anchor="middle" font-size="10" fill="#475569">悬停按钮 / 弹窗按钮</text>
        <line x1="148" y1="46" x2="174" y2="46" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrAi2)"/>

        <rect x="176" y="18" width="144" height="56" rx="8" fill="#eff6ff" stroke="#93c5fd"/>
        <text x="248" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e3a8a">2. 模式与参数回填</text>
        <text x="248" y="57" text-anchor="middle" font-size="10" fill="#2563eb">模型 · 比例 · 清晰度/时长</text>
        <line x1="320" y1="46" x2="346" y2="46" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrAi2)"/>

        <rect x="348" y="18" width="152" height="56" rx="8" fill="#f5f3ff" stroke="#c4b5fd"/>
        <text x="424" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#5b21b6">3. 带入原图 / 首尾帧</text>
        <text x="424" y="57" text-anchor="middle" font-size="10" fill="#7c3aed">填回参考图槽或首尾帧槽</text>
        <line x1="500" y1="46" x2="526" y2="46" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrAi2)"/>

        <rect x="528" y="18" width="104" height="56" rx="8" fill="#fff7ed" stroke="#fdba74"/>
        <text x="580" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#9a3412">4. 等待确认</text>
        <text x="580" y="57" text-anchor="middle" font-size="10" fill="#c2410c">绝不自动发送</text>

        <text x="8" y="102" font-size="10.5" fill="#64748b">* 回填后自动关闭详情弹窗并滚回顶部输入框；用户可删改原图、互换首尾帧或调整提示词后再点击发送。</text>
      </svg>
    </div>
  `;
}

function svgAiChatHandoff() {
  return `
    <div class="svg-flow-card">
      <div class="svg-flow-title">流程图 3 · 发送调用 TCLaw 能力并回落默认对话框</div>
      <svg viewBox="0 0 640 120" aria-label="发送进入默认对话流程图">
        <defs>
          <marker id="arrAi3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L8 5 L0 9 z" fill="#2563eb"/>
          </marker>
        </defs>
        <rect x="8" y="18" width="144" height="56" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="80" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">1. 创作台点击发送</text>
        <text x="80" y="57" text-anchor="middle" font-size="10" fill="#475569">校验非空 + 无上传中</text>
        <line x1="152" y1="46" x2="178" y2="46" stroke="#2563eb" stroke-width="1.5" marker-end="url(#arrAi3)"/>

        <rect x="180" y="18" width="152" height="56" rx="8" fill="#eff6ff" stroke="#93c5fd"/>
        <text x="256" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e3a8a">2. 调用 TCLaw 能力</text>
        <text x="256" y="57" text-anchor="middle" font-size="10" fill="#2563eb">按部署 ID 调度生图/生视频</text>
        <line x1="332" y1="46" x2="358" y2="46" stroke="#2563eb" stroke-width="1.5" marker-end="url(#arrAi3)"/>

        <rect x="360" y="18" width="142" height="56" rx="8" fill="#ecfdf5" stroke="#6ee7b7"/>
        <text x="431" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#065f46">3. 切入标准对话流</text>
        <text x="431" y="57" text-anchor="middle" font-size="10" fill="#047857">首条带参数与附件卡</text>
        <line x1="502" y1="46" x2="528" y2="46" stroke="#2563eb" stroke-width="1.5" marker-end="url(#arrAi3)"/>

        <rect x="530" y="18" width="102" height="56" rx="8" fill="#f5f3ff" stroke="#c4b5fd"/>
        <text x="581" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="#5b21b6">4. 默认输入框</text>
        <text x="581" y="57" text-anchor="middle" font-size="10" fill="#7c3aed">不再分图片/视频框</text>

        <text x="8" y="102" font-size="10.5" fill="#64748b">* 进入对话后统一采用 TCLaw 通用默认对话框进行多轮改图/改视频，不保留创作台参数条。</text>
      </svg>
    </div>
  `;
}

function initVersionFilter() {
  if (!livingPrd || !verSelect) return;
  verSelect.replaceChildren();
  const versionsDesc = [...(livingPrd.versions || [])].reverse();
  for (const item of versionsDesc) {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.textContent = item.id === "1218-v0.1" ? "1218 V0.1" : (item.label || item.id);
    verSelect.append(opt);
  }
  verSelect.value = livingState.ver;
}

function postToDemo(payload) {
  if (!livingDemoReady || !livingDemoFrame.contentWindow) return;
  livingDemoFrame.contentWindow.postMessage(payload, frameOrigin === "null" ? "*" : frameOrigin);
}

function setLivingPane(pane) {
  livingReview.dataset.activePane = pane;
  paneStage.setAttribute("aria-pressed", String(pane === "prototype"));
  paneDocs.setAttribute("aria-pressed", String(pane === "documents"));
}

function setActiveHighlight(pinId, opts = {}) {
  const next = pinId || "";
  if (opts.toggle && livingState.selectedPinId === next) {
    livingState.selectedPinId = "";
  } else if (opts.select) {
    livingState.selectedPinId = next;
  }
  if (opts.hover !== undefined) {
    livingState.hoverPinId = opts.hover;
  }

  const activeId = livingState.hoverPinId || livingState.selectedPinId;
  stageOverlay?.classList.toggle("has-active", Boolean(activeId));

  for (const card of livingLogicBody.querySelectorAll(".anno-item[data-pin-id]")) {
    const isSel = card.dataset.pinId === livingState.selectedPinId;
    card.classList.toggle("is-active", isSel);
    if (isSel && opts.scrollSidebar) {
      card.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  for (const el of stageMarkersLayer.querySelectorAll("[data-pin-id]")) {
    const id = el.dataset.pinId;
    const isAct = id === activeId;
    el.classList.toggle("is-active", isAct);
    if (el.classList.contains("ext-focus-rect")) {
      el.hidden = !isAct;
    }
  }
  for (const path of stageBezierSvg.querySelectorAll("path[data-pin-id]")) {
    path.classList.toggle("is-active", path.dataset.pinId === activeId);
  }
}

let lastStageOuterW = 0;
let lastStageOuterH = 0;
let lastFrameStyleKey = "";
let lastOverlayKey = "";

function renderStageGeometryAndOverlay() {
  if (viewMode !== "living") return;
  const outerW = stageCanvas.offsetWidth;
  const outerH = stageCanvas.offsetHeight;
  if (!outerW || !outerH) return;
  lastStageOuterW = outerW;
  lastStageOuterH = outerH;

  const annotate = livingState.annotate;
  const fillPrototypeStage = activeLivingWsId === "action" && !annotate;
  const usableW = annotate ? Math.max(200, outerW - 14) : outerW;
  const availW = usableW;
  const availH = outerH;

  const screen = currentLivingScreen();
  const pinMap = new Map(screen.pins.map(p => [p.id, p]));
  const matchedAnchors = annotate
    ? reportedAnchors.filter(a => {
        const pin = pinMap.get(a.id);
        return Boolean(pin && pinMatchesVersion(pin));
      })
    : [];

  let needLeft = false;
  let needRight = false;
  if (annotate && availW >= 900) {
    if (matchedAnchors.length) {
      needLeft = matchedAnchors.some(a => a.x + a.w / 2 < PROTO_W / 2);
      needRight = matchedAnchors.some(a => a.x + a.w / 2 >= PROTO_W / 2);
      if (!needLeft && !needRight) needRight = true;
    } else {
      needRight = true;
    }
  } else if (annotate && availW >= 620) {
    needRight = true;
  }
  const showCards = needLeft || needRight;
  const dualCorridors = needLeft && needRight;

  const sidePad = 14;
  let fitScale = 1;
  if (fillPrototypeStage) {
    fitScale = 1;
  } else if (!annotate) {
    fitScale = Math.min((availW - 32) / PROTO_W, (availH - 32) / PROTO_H, 1);
    fitScale = Math.max(0.35, fitScale);
  } else if (dualCorridors) {
    const corridorTotal = (EXT_CARD_W + EXT_GUTTER + sidePad) * 2;
    fitScale = Math.min((availW - corridorTotal) / PROTO_W, (availH - 32) / PROTO_H, 0.92);
    fitScale = Math.max(0.38, fitScale);
  } else if (showCards) {
    const corridorSingle = EXT_CARD_W + EXT_GUTTER + sidePad * 2;
    fitScale = Math.min((availW - corridorSingle) / PROTO_W, (availH - 32) / PROTO_H, 0.92);
    fitScale = Math.max(0.36, fitScale);
  } else {
    fitScale = Math.min((availW - 24) / PROTO_W, (availH - 24) / PROTO_H, 0.85);
    fitScale = Math.max(0.32, fitScale);
  }

  const scale = livingState.manualScale != null
    ? Math.min(1.5, Math.max(0.4, livingState.manualScale))
    : fitScale;
  lastComputedScale = scale;

  const viewportW = fillPrototypeStage ? outerW : PROTO_W;
  const viewportH = fillPrototypeStage ? outerH : PROTO_H;
  const frameW = Math.floor(viewportW * scale);
  const frameH = Math.floor(viewportH * scale);

  const framePadding = fillPrototypeStage ? 0 : 16;
  let frameLeft;
  if (!showCards) {
    frameLeft = Math.max(framePadding, Math.floor((availW - frameW) / 2));
  } else if (dualCorridors) {
    frameLeft = Math.max(sidePad + EXT_CARD_W + EXT_GUTTER, Math.floor((availW - frameW) / 2));
  } else if (needRight) {
    const totalW = frameW + EXT_GUTTER + EXT_CARD_W;
    frameLeft = Math.max(sidePad, Math.floor((availW - totalW) / 2));
  } else {
    const totalW = EXT_CARD_W + EXT_GUTTER + frameW;
    frameLeft = Math.max(sidePad + EXT_CARD_W + EXT_GUTTER, Math.floor((availW - totalW) / 2) + EXT_CARD_W + EXT_GUTTER);
  }
  const frameTop = Math.max(framePadding, Math.floor((availH - frameH) / 2));

  const frameStyleKey = `${frameLeft},${frameTop},${viewportW},${viewportH},${scale}`;
  if (frameStyleKey !== lastFrameStyleKey) {
    lastFrameStyleKey = frameStyleKey;
    stageFrameBox.style.left = frameLeft + "px";
    stageFrameBox.style.top = frameTop + "px";
    stageFrameBox.style.width = frameW + "px";
    stageFrameBox.style.height = frameH + "px";
    livingDemoFrame.style.width = viewportW + "px";
    livingDemoFrame.style.height = viewportH + "px";
    livingDemoFrame.style.transform = `scale(${scale})`;
    stageScaleLabel.textContent = Math.round(scale * 100) + "%";
  }
  stageZoomFitBtn?.setAttribute("aria-pressed", String(livingState.manualScale == null));
  if (stageZoomOutBtn) stageZoomOutBtn.disabled = scale <= 0.4 + 1e-4;
  if (stageZoomInBtn) stageZoomInBtn.disabled = scale >= 1.5 - 1e-4;

  const anchorSig = annotate
    ? matchedAnchors.map(a => `${a.id}:${a.x},${a.y},${a.w},${a.h}`).join("|")
    : "";
  const overlayKey = `${activeLivingWsId}|${screen?.id || ""}|${livingState.ver}|${annotate}|${frameStyleKey}|${showCards}|${needLeft}|${needRight}|${availH}|${anchorSig}`;

  if (overlayKey === lastOverlayKey) {
    setActiveHighlight(livingState.selectedPinId, { hover: livingState.hoverPinId });
    return;
  }
  lastOverlayKey = overlayKey;

  stageBezierSvg.replaceChildren();
  stageMarkersLayer.replaceChildren();

  if (!annotate) {
    const reqW = frameLeft + frameW + framePadding;
    const reqH = frameTop + frameH + framePadding;
    stageInner.style.minWidth = reqW > outerW ? reqW + "px" : "";
    stageInner.style.height = reqH > outerH ? reqH + "px" : "";
    return;
  }

  const items = [];

  for (const a of matchedAnchors) {
    const pin = pinMap.get(a.id);
    if (!pin) continue;
    const elX = frameLeft + a.x * scale;
    const elY = frameTop + a.y * scale;
    const elW = a.w * scale;
    const elH = a.h * scale;
    let side = "right";
    if (dualCorridors) {
      side = a.x + a.w / 2 < PROTO_W / 2 ? "left" : "right";
    } else if (needLeft && !needRight) {
      side = "left";
    }
    const isTallBar = elH > 96 && elW < 36;
    const ex = side === "left" ? elX : elX + elW;
    const rawEy = isTallBar ? (elY + elH * 0.5) : (elY + Math.min(elH * 0.5, 16));
    items.push({
      pin,
      el: { x: elX, y: elY, w: elW, h: elH },
      side,
      ex,
      ey: rawEy,
      isNext: pin.ver !== "1211",
    });
  }

  // 先按左列从上到下、再右列从上到下排序，统一顺排编号（1, 2, 3...）并对同侧近距圆点避让
  items.sort((a, b) => {
    if (a.side !== b.side) return a.side === "left" ? -1 : 1;
    if (a.ey !== b.ey) return a.ey - b.ey;
    return a.ex - b.ex;
  });
  for (const side of ["left", "right"]) {
    const placed = [];
    for (const item of items) {
      if (item.side !== side) continue;
      for (const prev of placed) {
        if (Math.hypot(item.ex - prev.ex, item.ey - prev.ey) < 19) {
          item.ey = Math.min(frameTop + frameH - 8, prev.ey + 20);
        }
      }
      placed.push(item);
    }
  }
  items.forEach((item, idx) => {
    item.displayNum = idx + 1;
  });

  const leftX = frameLeft - EXT_GUTTER - EXT_CARD_W;
  const rightX = frameLeft + frameW + EXT_GUTTER;
  const activeId = livingState.hoverPinId || livingState.selectedPinId;
  stageOverlay?.classList.toggle("has-active", Boolean(activeId));

  // 第一遍：放入聚焦框、边缘编号圆点与外部卡片以测量真实卡片高度
  const cardRefs = new Map();
  for (const item of items) {
    const { pin, el, side, isNext, ex, ey, displayNum } = item;
    const isAct = pin.id === activeId;

    const focusRect = document.createElement("div");
    focusRect.className = "ext-focus-rect" + (isNext ? " is-next" : "") + (isAct ? " is-active" : "");
    focusRect.dataset.pinId = pin.id;
    focusRect.hidden = !isAct;
    focusRect.style.left = (el.x - 2) + "px";
    focusRect.style.top = (el.y - 2) + "px";
    focusRect.style.width = (el.w + 4) + "px";
    focusRect.style.height = (el.h + 4) + "px";
    stageMarkersLayer.append(focusRect);

    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "ext-pin-dot" + (isNext ? " is-next" : "") + (isAct ? " is-active" : "");
    dot.dataset.pinId = pin.id;
    dot.style.left = ex + "px";
    dot.style.top = ey + "px";
    dot.textContent = String(displayNum);
    dot.title = `${displayNum}. ${pin.title}`;
    dot.addEventListener("mouseenter", () => setActiveHighlight(pin.id, { hover: pin.id }));
    dot.addEventListener("mouseleave", () => setActiveHighlight("", { hover: "" }));
    dot.addEventListener("click", e => {
      e.stopPropagation();
      setActiveHighlight(pin.id, { select: true, toggle: true, scrollSidebar: true });
    });
    stageMarkersLayer.append(dot);

    if (showCards) {
      const card = document.createElement("div");
      card.className = "ext-anno-card" + (isNext ? " is-next" : "") + (isAct ? " is-active" : "");
      card.dataset.pinId = pin.id;
      card.style.left = (side === "left" ? leftX : rightX) + "px";
      card.style.top = "0px";
      card.innerHTML = `
        <div class="ext-card-head">
          <span class="ext-card-num">${displayNum}</span>
          <span class="ext-card-title">${esc(pin.title)}</span>
          ${isNext ? `<span class="chip chip-next">${pin.ver === "1225" ? "1225" : "V0.1"}</span>` : ""}
        </div>
        <p class="ext-card-body">${esc(pin.body)}</p>
      `;
      card.addEventListener("mouseenter", () => setActiveHighlight(pin.id, { hover: pin.id }));
      card.addEventListener("mouseleave", () => setActiveHighlight("", { hover: "" }));
      card.addEventListener("click", e => {
        e.stopPropagation();
        setActiveHighlight(pin.id, { select: true, toggle: true, scrollSidebar: true });
      });
      stageMarkersLayer.append(card);
      cardRefs.set(pin.id, card);
    }
  }

  let maxBottom = frameTop + frameH + 18;
  if (showCards && items.length) {
    const tops = new Map();
    const layoutBottom = Math.max(frameTop + frameH, availH - 16);
    for (const side of ["left", "right"]) {
      const col = items
        .filter(i => i.side === side)
        .map(i => ({
          key: i.pin.id,
          targetY: i.ey - 16,
          height: cardRefs.get(i.pin.id)?.offsetHeight || 72,
        }));
      if (!col.length) continue;
      layoutColumn(col, { top: 14, bottom: layoutBottom, gap: 8 }).forEach((v, k) => tops.set(k, v));
    }

    for (const item of items) {
      const card = cardRefs.get(item.pin.id);
      if (!card) continue;
      const top = tops.get(item.pin.id) ?? 14;
      card.style.top = top + "px";
      maxBottom = Math.max(maxBottom, top + (card.offsetHeight || 72) + 18);

      const cx = item.side === "left" ? leftX + EXT_CARD_W : rightX;
      const cy = top + 16;
      const dx = (item.ex - cx) * 0.5;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", `M${cx},${cy} C${cx + dx},${cy} ${item.ex - dx},${item.ey} ${item.ex},${item.ey}`);
      path.setAttribute("class", "ext-bezier" + (item.isNext ? " is-next" : "") + (item.pin.id === activeId ? " is-active" : ""));
      path.dataset.pinId = item.pin.id;
      stageBezierSvg.append(path);
    }
  }

  const reqW = frameLeft + frameW + (needRight ? EXT_GUTTER + EXT_CARD_W + sidePad : 16);
  stageInner.style.minWidth = reqW > usableW ? reqW + "px" : "";
  stageInner.style.height = maxBottom > outerH ? Math.ceil(maxBottom) + "px" : "";
}

function renderLivingScreenTabs() {
  if (!livingScreenSelect) return;
  livingScreenSelect.replaceChildren();
  const activeScreen = currentLivingScreen();
  for (const screen of livingPrd.screens) {
    if (screen.verOnly && screen.verOnly !== livingState.ver) continue;
    const opt = document.createElement("option");
    opt.value = screen.id;
    opt.textContent = screen.shortTitle;
    livingScreenSelect.append(opt);
  }
  livingScreenSelect.value = activeScreen.id;
}

function renderAiCreate1218Html() {
  const s = livingPrd.v1218Solution;
  return `
    <section class="sol-block">
      <div class="sol-head"><h3>后管配置</h3></div>
      <ul class="ordered-points ai-iteration-points">
        <li><strong>模型管理</strong> · ${esc(s.modelManagement)}</li>
        <li><strong>案例管理</strong> · ${esc(s.caseManagement)}</li>
      </ul>
      <div class="ai-iteration-links">
        <a class="jump-link-btn" href="ai-create-admin-1218.html" target="_blank" rel="noopener">模型管理原型 ↗</a>
        <a class="jump-link-btn" href="ai-create-admin-1218.html#cases" target="_blank" rel="noopener">案例管理原型 ↗</a>
      </div>
    </section>
    <section class="sol-block">
      <div class="sol-head"><h3>新增模型</h3></div>
      <ul class="ai-iteration-models">
        ${s.models.map(model => `<li>${esc(model.name)}</li>`).join("")}
      </ul>
      <p class="sol-lead">${esc(s.modelStatus)}</p>
      <button type="button" class="jump-link-btn" data-jump-screen="image-params">查看模型下拉</button>
    </section>
  `;
}

function renderAiCreateSolutionHtml() {
  const s = livingPrd.v1211Solution;
  const models = livingPrd.models;
  const allCases = livingPrd.cases || [];
  return `
    <section class="sol-block" id="sec-1">
      <div class="sol-head">
        <h3>一、模块定位与模式联动</h3>
      </div>
      <p class="sol-lead">${esc(s.tagline)}</p>
      <div class="kpi-strip">
        ${s.highlights.map(h => `<div class="kpi-card"><strong>${esc(h.value)}</strong><span>${esc(h.label)}</span></div>`).join("")}
      </div>
      ${svgAiModeFlow()}
    </section>

    <section class="sol-block" id="sec-2">
      <div class="sol-head"><h3>二、输入规则与 SIT 模型清单</h3></div>
      <div class="table-wrap">
        <table class="prd-table">
          <thead><tr><th>维度</th><th>图像模式</th><th>视频模式</th></tr></thead>
          <tbody>
            ${s.inputComparisonTable.map(r => `
              <tr><td><strong>${esc(r.item)}</strong></td><td>${esc(r.imageRule)}</td><td>${esc(r.videoRule)}</td></tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      <div class="sol-sub">SIT 实测可选项模型清单（仅透出已确认项）</div>
      <div class="table-wrap">
        <table class="prd-table">
          <thead><tr><th>模态</th><th>下拉名称</th><th>MaaS 部署 ID</th><th>适用场景 / SIT 状态</th></tr></thead>
          <tbody>
            ${models.image.map(m => `
              <tr>
                <td>文生图</td>
                <td><strong>${esc(m.name)}</strong>${m.isDefault ? ` <span class="chip chip-ok">默认</span>` : ""}</td>
                <td><span class="code-id">${esc(m.deployId)}</span></td>
                <td>${esc(m.desc)}（${esc(m.sitStatus)}）</td>
              </tr>
            `).join("")}
            ${models.video.map(m => `
              <tr>
                <td>文生视频</td>
                <td><strong>${esc(m.name)}</strong>${m.isDefault ? ` <span class="chip chip-ok">默认</span>` : ""}</td>
                <td><span class="code-id">${esc(m.deployId)}</span></td>
                <td>${esc(m.desc)}（${esc(m.sitStatus)}）</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </section>

    <section class="sol-block" id="sec-3">
      <div class="sol-head"><h3>三、瀑布流案例与「做同款」规则</h3></div>
      ${svgAiRemixFlow()}
      <div class="table-wrap">
        <table class="prd-table">
          <thead><tr><th>回填字段</th><th>卡片悬停「做同款」</th><th>详情弹窗「做同款」</th></tr></thead>
          <tbody>
            ${s.remixMatrixTable.map(r => `
              <tr><td><strong>${esc(r.field)}</strong></td><td>${esc(r.fromCard)}</td><td>${esc(r.fromModal)}</td></tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </section>

    <section class="sol-block" id="sec-4">
      <div class="sol-head"><h3>四、发送调用 TCLaw 能力与默认对话衔接</h3></div>
      ${svgAiChatHandoff()}
      <ol class="ordered-points">
        ${s.chatHandoffRules.map(r => `<li>${esc(r)}</li>`).join("")}
      </ol>
      <div class="sol-sub">发送调用参数契约（提交至 TCLaw 默认对话）</div>
      <div class="prompt-box">${esc(s.dispatchPayloadTemplate)}</div>
    </section>

    <section class="sol-block" id="sec-5">
      <div class="sol-head"><h3>五、15 条内置案例与联调验收</h3></div>
      <div class="sol-sub">静态内置案例清单（9 图片 + 6 视频）</div>
      <div class="table-wrap">
        <table class="prd-table">
          <thead><tr><th>ID</th><th>类型</th><th>案例标题</th><th>模型 · 规格</th></tr></thead>
          <tbody>
            ${allCases.map(c => `
              <tr>
                <td><span class="code-id">${esc(c.id)}</span></td>
                <td>${esc(c.mediaType)}</td>
                <td><strong>${esc(c.title)}</strong></td>
                <td>${esc(c.model)} · ${esc(c.ratio)} · ${esc(c.clarity)}${c.duration ? " · " + esc(c.duration) : ""}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      <div class="sol-sub">界面场景导览（点击切换左侧原型）</div>
      <div class="table-wrap">
        <table class="prd-table">
          <thead><tr><th>画面</th><th>核心职责</th></tr></thead>
          <tbody>
            ${livingPrd.screens.map(sc => `
              <tr>
                <td><button type="button" class="jump-link-btn" data-jump-screen="${esc(sc.id)}">${esc(sc.shortTitle)}</button></td>
                <td>${esc(sc.summary)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      <div class="sol-sub">核心联调验收标准</div>
      <div class="table-wrap">
        <table class="prd-table">
          <thead><tr><th>验收项</th><th>通过标准</th></tr></thead>
          <tbody>
            ${s.acceptanceTable.map(row => `<tr><td><strong>${esc(row.area)}</strong></td><td>${esc(row.rule)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderSidebarContent() {
  const screen = currentLivingScreen();
  const visiblePins = screen.pins.filter(pinMatchesVersion);
  stageCountEl.textContent = String(visiblePins.length);

  const isAiCreate = activeLivingWsId === "ai-create";
  const isV1218 = !isAiCreate && livingState.ver === "1218-v0.1";
  const isV1225 = !isAiCreate && livingState.ver === "1225";
  const isAi1218 = isAiCreate && livingState.ver === "1218";
  solutionHeading.textContent = isV1225 ? "1225 版本 · PRD" : isV1218 ? "1218（V0.1）· PRD" : isAi1218 ? "1218 版本 · PRD" : "1211 版本 · PRD";

  if (isAiCreate) {
    livingLogicBody.innerHTML = isAi1218 ? renderAiCreate1218Html() : renderAiCreateSolutionHtml();
  } else if (isV1225) {
    const d = livingPrd.v1225Solution;
    livingLogicBody.innerHTML = `
      <section class="sol-block" id="sec-delta">
        <div class="sol-head">
          <h3>一、迭代目标与 1218 对比</h3>
        </div>
        <p class="sol-lead">${esc(d.tagline)}</p>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>维度</th><th>1218 版本</th><th>1225 版本</th></tr></thead>
            <tbody>
              ${d.deltaTable.map(r => `
                <tr><td><strong>${esc(r.dim)}</strong></td><td>${esc(r.v1218)}</td><td>${esc(r.v1225)}</td></tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="sol-block" id="sec-create">
        <div class="sol-head"><h3>二、特性 1 · 对话自然语言一键创建待办</h3></div>
        <p class="sol-lead">${esc(d.toolSpec.summary)}</p>
        ${svgV1218CreateToolFlow()}
        <div class="sol-sub">意图路由与触发边界（模型原生判断）</div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>判定类型</th><th>典型用户表达</th><th>系统行为</th></tr></thead>
            <tbody>
              ${d.toolSpec.triggerMatrix.map(row => `
                <tr><td><strong>${esc(row.type)}</strong></td><td>${esc(row.examples)}</td><td>${esc(row.behavior)}</td></tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="sol-sub">信息提取与日期规则</div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>字段</th><th>必填</th><th>业务规则</th></tr></thead>
            <tbody>
              ${d.toolSpec.extractRules.map(p => `
                <tr><td><strong>${esc(p.item)}</strong></td><td>${esc(p.req)}</td><td>${esc(p.rule)}</td></tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="prompt-box">${esc(d.toolSpec.dedupAndReceipt)}</div>
        ${d.toolSpec.toolPrompt ? `
        <details class="tool-prompt-details" style="margin-top:8px">
          <summary style="cursor:pointer;font-size:12px;font-weight:650;color:#1e3a8a">展开查看：给研发的 action_workbench_create_todo 工具描述模板</summary>
          <pre class="prompt-box" style="white-space:pre-wrap;font-family:inherit;line-height:1.55;margin-top:6px">${esc(d.toolSpec.toolPrompt)}</pre>
        </details>` : ""}
      </section>

      <section class="sol-block" id="sec-reg">
        <div class="sol-head"><h3>三、核心回归用例与评测集</h3></div>
        ${d.toolSpec.evalSummary ? `<p class="sol-lead" style="margin-bottom:8px">${esc(d.toolSpec.evalSummary)}</p>` : ""}
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">
          <a href="assets/v1225-create-todo-eval-dataset.json" download style="display:inline-flex;align-items:center;padding:5px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;color:#0f172a;font-size:12px;font-weight:600;text-decoration:none">下载 56 条评测集 (JSON)</a>
          <a href="assets/v1225-create-todo-eval-dataset.csv" download style="display:inline-flex;align-items:center;padding:5px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;color:#0f172a;font-size:12px;font-weight:600;text-decoration:none">下载 56 条评测集 (CSV/Excel)</a>
        </div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>操作场景</th><th>预期结果</th></tr></thead>
            <tbody>
              ${d.regressionTable.map(r => `<tr><td>${esc(r.scene)}</td><td>${esc(r.expected)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  } else if (isV1218) {
    const d = livingPrd.v1218Solution;
    livingLogicBody.innerHTML = `
      <section class="sol-block" id="sec-delta">
        <div class="sol-head">
          <h3>一、迭代目标与 1211 对比</h3>
        </div>
        <p class="sol-lead">${esc(d.tagline)}</p>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>维度</th><th>1211 版本（已确定）</th><th>1218 版本（V0.1）</th></tr></thead>
            <tbody>
              ${d.deltaTable.map(r => `
                <tr><td><strong>${esc(r.dim)}</strong></td><td>${esc(r.v1211)}</td><td>${esc(r.v1218)}</td></tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="sol-block" id="sec-meeting">
        <div class="sol-head"><h3>二、特性 1 · 接入会议纪要行动项</h3></div>
        <ol class="ordered-points">
          ${d.meetingRules.map(r => `<li>${esc(r)}</li>`).join("")}
        </ol>
      </section>

      <section class="sol-block" id="sec-archive">
        <div class="sol-head"><h3>三、特性 2 · 全页「已归档」（自动/手动归档、恢复与分页）</h3></div>
        ${svgV1218ArchiveFlow()}
        <ol class="ordered-points">
          ${d.archiveRules.map(r => `<li>${esc(r)}</li>`).join("")}
        </ol>
      </section>

      ${d.dedupAndAutoClose ? `
      <section class="sol-block" id="sec-dedup-autoclose">
        <div class="sol-head"><h3>四、特性 3 · 跨源去重与自动更新「已解决」</h3></div>
        <div class="sol-sub">跨源去重与防误合并规则</div>
        <ol class="ordered-points">
          ${d.dedupAndAutoClose.dedupRules.map(r => `<li>${esc(r)}</li>`).join("")}
        </ol>
        <div class="sol-sub">下次刷新自动置为「已解决」规则</div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>来源类别</th><th>触发条件与防误关边界</th></tr></thead>
            <tbody>
              ${d.dedupAndAutoClose.autoCloseTable.map(r => `
                <tr>
                  <td><strong>${esc(r.category)}</strong></td>
                  <td><div><strong>触发：</strong>${esc(r.trigger)}</div><small style="color:var(--muted)">防误关：${esc(r.guard)}</small></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>` : ""}

      ${d.completionGuidance ? `
      <section class="sol-block" id="sec-completion-guidance">
        <div class="sol-head"><h3>五、特性 4 · 任务完成判定与用户完成引导</h3></div>
        <div class="sol-sub">来源分类与兜底原则</div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>处理方式</th><th>适用来源</th><th>业务规则</th></tr></thead>
            <tbody>
              ${d.completionGuidance.sourceRoutingTable.map(r => `
                <tr>
                  <td><span class="chip ${r.mode === "自动判断完成" ? "chip-ok" : "chip-next"}">${esc(r.mode)}</span></td>
                  <td><strong>${esc(r.sources)}</strong></td>
                  <td>${esc(r.rule)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <ol class="ordered-points">
          ${d.completionGuidance.routingBoundaries.map(r => `<li>${esc(r)}</li>`).join("")}
        </ol>
        <div class="sol-sub">各类来源「已完成」判定规则</div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>来源</th><th>视为「已完成」的条件</th><th>保持「未解决」或降级说明</th></tr></thead>
            <tbody>
              ${d.completionGuidance.judgeCriteriaTable.map(r => `
                <tr>
                  <td><strong>${esc(r.source)}</strong></td>
                  <td>${esc(r.done)}</td>
                  <td>${esc(r.keepOrFallback)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="sol-sub">对话内「完成引导」交互规则</div>
        <ol class="ordered-points">
          ${d.completionGuidance.dialogGuideRules.map(r => `<li>${esc(r)}</li>`).join("")}
        </ol>
        <div class="sol-sub">通用状态底线</div>
        <ol class="ordered-points">
          ${d.completionGuidance.bottomLines.map(r => `<li>${esc(r)}</li>`).join("")}
        </ol>
      </section>` : ""}

      <section class="sol-block" id="sec-reg">
        <div class="sol-head"><h3>六、核心回归用例</h3></div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>操作场景</th><th>预期结果</th></tr></thead>
            <tbody>
              ${d.regressionTable.map(r => `<tr><td>${esc(r.scene)}</td><td>${esc(r.expected)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  } else {
    const s = livingPrd.v1211Solution;
    livingLogicBody.innerHTML = `
      <section class="sol-block" id="sec-1">
        <div class="sol-head">
          <h3>一、模块定位与多源接入（1211 实装 4 类 · 纪要预留）</h3>
        </div>
        <p class="sol-lead">${esc(s.tagline)}</p>
        <div class="kpi-strip">
          ${s.highlights.map(h => `<div class="kpi-card"><strong>${esc(h.value)}</strong><span>${esc(h.label)}</span></div>`).join("")}
        </div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>系统与数据</th><th>读取与定位</th><th>结果回流</th></tr></thead>
            <tbody>
              ${s.sourceTable.map(row => `
                <tr><td><strong>${esc(row.system)}</strong></td><td>${esc(row.read)}</td><td>${esc(row.writeback)}</td></tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="sol-block" id="sec-2">
        <div class="sol-head"><h3>二、采集窗口、识别与去重合并</h3></div>
        ${svgIngestTimeline()}
        <ol class="ordered-points">
          ${s.ingestRules.map(r => `<li>${esc(r)}</li>`).join("")}
        </ol>
        ${svgJudgeFlow()}
        <div class="sol-sub">来源判断与合并对照</div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>来源情况</th><th>系统判断与处理</th></tr></thead>
            <tbody>
              ${s.judgeTable.map(row => `<tr><td><strong>${esc(row.caseText)}</strong></td><td>${esc(row.handle)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="sol-block" id="sec-3">
        <div class="sol-head"><h3>三、证据绑定与「添加到对话」</h3></div>
        <ol class="ordered-points">
          ${s.evidenceRules.map(r => `<li>${esc(r)}</li>`).join("")}
        </ol>
        ${svgDialogueFlow()}
        <ol class="ordered-points">
          ${s.promptRules.map(r => `<li>${esc(r)}</li>`).join("")}
        </ol>
        <div class="sol-sub">带入对话格式（四段式）</div>
        <div class="prompt-box">${esc(s.promptTemplate)}</div>
      </section>

      <section class="sol-block" id="sec-4">
        <div class="sol-head"><h3>四、任务状态、销项路径与异常回流</h3></div>
        ${svgStateMachine()}
        <div class="sol-sub">按原始目标判定「已解决」示例</div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>任务目标</th><th>标记已解决条件</th><th>保持未解决情况</th></tr></thead>
            <tbody>
              ${s.goalTable.map(row => `<tr><td><strong>${esc(row.target)}</strong></td><td>${esc(row.done)}</td><td>${esc(row.keepOpen)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
        <div class="sol-sub">异常与结果回流规则</div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>情况</th><th>系统与界面表现</th></tr></thead>
            <tbody>
              ${s.exceptionTable.map(row => `<tr><td><strong>${esc(row.scene)}</strong></td><td>${esc(row.effect)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="sol-block" id="sec-5">
        <div class="sol-head"><h3>五、工作记录、界面模块与联调验收</h3></div>
        <div class="sol-sub">最近 7 天工作记录规则</div>
        <ol class="ordered-points">
          ${s.workLogRules.map(r => `<li>${esc(r)}</li>`).join("")}
        </ol>
        <div class="sol-sub">1211 界面模块导览（点击切换左侧场景）</div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>画面</th><th>核心职责</th></tr></thead>
            <tbody>
              ${s.uiSummaryTable.map(row => `
                <tr>
                  <td><button type="button" class="jump-link-btn" data-jump-screen="${esc(row.screenId)}">${esc(row.name)}</button></td>
                  <td>${esc(row.desc)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="sol-sub">核心联调验收要点</div>
        <div class="table-wrap">
          <table class="prd-table">
            <thead><tr><th>验收项</th><th>通过标准</th></tr></thead>
            <tbody>
              ${s.acceptanceTable.map(row => `<tr><td><strong>${esc(row.area)}</strong></td><td>${esc(row.rule)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  for (const card of livingLogicBody.querySelectorAll(".anno-item[data-pin-id]")) {
    const pid = card.dataset.pinId;
    card.addEventListener("mouseenter", () => setActiveHighlight(pid, { hover: pid }));
    card.addEventListener("mouseleave", () => setActiveHighlight("", { hover: "" }));
    card.addEventListener("click", e => {
      const locateBtn = e.target.closest("[data-locate-pin]");
      if (!livingState.annotate || locateBtn) {
        if (!livingState.annotate) setAnnotate(true);
        setActiveHighlight(pid, { select: true });
        postToDemo({ type: "demo:highlight", pinId: pid });
      } else {
        const toggleNext = livingState.selectedPinId === pid ? "" : pid;
        setActiveHighlight(pid, { select: true, toggle: true });
        postToDemo({ type: "demo:highlight", pinId: toggleNext });
      }
    });
  }

  for (const btn of livingLogicBody.querySelectorAll("[data-jump-screen]")) {
    btn.addEventListener("click", () => {
      livingState.screenId = btn.dataset.jumpScreen;
      livingState.selectedPinId = "";
      renderLivingScreenTabs();
      renderSidebarContent();
      syncLivingHash();
      postToDemo({ type: "demo:scene", screenId: btn.dataset.jumpScreen });
    });
  }

  renderLivingPageMeta();
}

function getLivingVersionChanges() {
  if (!livingPrd) return [];
  if (activeLivingWsId === "action" && livingState.ver !== "1211") {
    const items = [];
    for (const screen of livingPrd.screens || []) {
      for (const pin of screen.pins || []) {
        if (pin.ver === livingState.ver) {
          items.push({
            title: pin.title,
            screenId: screen.id,
            screenName: screen.shortTitle,
            pinId: pin.id,
            desc: pin.body,
          });
        }
      }
    }
    return items;
  }
  if (activeLivingWsId === "ai-create" && livingState.ver === "1218") {
    const s = livingPrd.v1218Solution;
    if (!s) return [];
    return [
      {
        title: "后管 · 模型管理",
        screenId: "",
        screenName: "后管原型",
        href: "ai-create-admin-1218.html",
        desc: s.modelManagement,
      },
      {
        title: "后管 · 案例管理",
        screenId: "",
        screenName: "后管原型",
        href: "ai-create-admin-1218.html#cases",
        desc: s.caseManagement,
      },
      {
        title: "新增候选模型：" + (s.models || []).map(m => m.name).join(" / "),
        screenId: "image-params",
        screenName: "图片输入与参数",
        pinId: "ai-model-panel",
        desc: s.modelStatus,
      },
    ];
  }
  return [];
}

function updateLivingMetaCounters() {
  if (!livingPrd || !livingStatStageEl || !livingStatOtherEl) return;
  const screen = currentLivingScreen();
  const visiblePins = (screen?.pins || []).filter(pinMatchesVersion);
  let onStageCount = visiblePins.length;
  if (reportedAnchors.length > 0) {
    const anchorIds = new Set(reportedAnchors.map(a => a.id));
    onStageCount = visiblePins.filter(p => anchorIds.has(p.id)).length;
  }
  const otherCount = Math.max(0, visiblePins.length - onStageCount);
  livingStatStageEl.textContent = String(onStageCount);
  livingStatOtherEl.textContent = String(otherCount);
}

function renderLivingPageMeta() {
  if (!livingPrd || !livingPageNameEl) return;
  const screen = currentLivingScreen();
  const changes = getLivingVersionChanges();
  const pageChanges = changes.filter(item => item.screenId && item.screenId === screen?.id);
  const pageChangeCount = pageChanges.length;

  livingPageNameEl.textContent = screen?.shortTitle || "—";
  livingPageNameEl.title = screen?.title || "";

  if (livingPageChangeChip) {
    livingPageChangeChip.hidden = pageChangeCount === 0;
  }
  if (livingStatChangeWrap && livingStatChangeEl) {
    livingStatChangeWrap.hidden = pageChangeCount === 0;
    livingStatChangeEl.textContent = String(pageChangeCount);
  }
  if (livingChangesCountEl) {
    livingChangesCountEl.textContent = String(changes.length);
  }

  if (livingChangesListEl) {
    if (changes.length === 0) {
      const targetVer = livingPrd.versions?.find(v => v.id !== livingState.ver);
      livingChangesListEl.innerHTML = `
        <div class="living-change-empty">
          <span>当前为基线版本，暂无增量改动。</span>
          ${targetVer ? `<button type="button" class="living-change-switch" data-switch-ver="${esc(targetVer.id)}">查看 ${esc(targetVer.label)}</button>` : ""}
        </div>
      `;
    } else {
      livingChangesListEl.innerHTML = changes.map(item => {
        if (item.href) {
          return `
            <a class="living-change-item" href="${esc(item.href)}" target="_blank" rel="noopener">
              <span class="living-change-tag">${esc(item.screenName)} ↗</span>
              <span class="living-change-title">${esc(item.title)}</span>
            </a>
          `;
        }
        return `
          <button type="button" class="living-change-item" data-change-screen="${esc(item.screenId)}" data-change-pin="${esc(item.pinId || "")}">
            <span class="living-change-tag">${esc(item.screenName)}</span>
            <span class="living-change-title">${esc(item.title)}</span>
          </button>
        `;
      }).join("");
    }
  }

  updateLivingMetaCounters();
}

function buildLivingAiPacket() {
  if (!livingPrd) return "";
  const screen = currentLivingScreen();
  const visiblePins = (screen?.pins || []).filter(pinMatchesVersion);
  const verObj = livingPrd.versions?.find(v => v.id === livingState.ver);
  const verLabel = verObj?.label || livingState.ver;
  const changes = getLivingVersionChanges();
  const isAiCreate = activeLivingWsId === "ai-create";

  const lines = [
    `# ${livingPrd.meta?.name || "TCLaw 工作台"}（${verLabel}）`,
    "",
    `## 当前页面：${screen?.title || screen?.shortTitle || "—"}`,
  ];
  if (screen?.summary) {
    lines.push("", screen.summary);
  }

  lines.push("", `## 舞台批注（${visiblePins.length} 条）`);
  if (visiblePins.length) {
    visiblePins.forEach((pin, idx) => {
      const mark = pin.ver !== "1211" ? ` [${pin.ver}]` : "";
      lines.push(`${idx + 1}. **${pin.title}**${mark}（\`data-prd="${pin.id}"\`）：${pin.body}`);
    });
  } else {
    lines.push("（当前版本该页面无额外批注）");
  }

  if (changes.length) {
    lines.push("", `## 本版改动清单（${changes.length} 项）`);
    changes.forEach((item, idx) => {
      lines.push(`${idx + 1}. [${item.screenName}] ${item.title}：${item.desc}`);
    });
  }

  lines.push("", "## 核心 PRD 规则与契约");
  if (isAiCreate) {
    if (livingState.ver === "1218") {
      const s = livingPrd.v1218Solution;
      lines.push(
        `- 模型管理：${s.modelManagement}`,
        `- 案例管理：${s.caseManagement}`,
        `- 新增模型（${s.modelStatus}）：${(s.models || []).map(m => m.name).join("、")}`
      );
    } else {
      const s = livingPrd.v1211Solution;
      const models = livingPrd.models;
      lines.push(s.tagline, "", "### SIT 模型清单");
      for (const m of models?.image || []) {
        lines.push(`- [图像] ${m.name}${m.isDefault ? "（默认）" : ""} | \`${m.deployId}\` | ${m.desc}（${m.sitStatus}）`);
      }
      for (const m of models?.video || []) {
        lines.push(`- [视频] ${m.name}${m.isDefault ? "（默认）" : ""} | \`${m.deployId}\` | ${m.desc}（${m.sitStatus}）`);
      }
      lines.push("", "### 对话衔接规则", ...(s.chatHandoffRules || []).map(r => `- ${r}`));
      if (s.dispatchPayloadTemplate) {
        lines.push("", "### 发送调用参数契约", "```", s.dispatchPayloadTemplate, "```");
      }
    }
  } else if (livingState.ver === "1225") {
    const d = livingPrd.v1225Solution;
    lines.push(d.tagline, "", "### 增量对比");
    for (const r of d.deltaTable || []) {
      lines.push(`- **${r.dim}**：1218「${r.v1218}」 → 1225「${r.v1225}」`);
    }
    if (d.toolSpec) {
      lines.push("", "### 对话自然语言一键创建待办", d.toolSpec.summary, "", "意图路由与触发边界（模型原生判断）：");
      for (const row of d.toolSpec.triggerMatrix || []) {
        lines.push(`- **${row.type}**：${row.examples} → ${row.behavior}`);
      }
      lines.push("", "信息提取与日期规则：");
      for (const p of d.toolSpec.extractRules || []) {
        lines.push(`- **${p.item}**（${p.req}）：${p.rule}`);
      }
      lines.push("", `表单交互与防重规则：${d.toolSpec.dedupAndReceipt}`);
      if (d.toolSpec.toolPrompt) {
        lines.push("", "工具描述模板（action_workbench_create_todo）：", "```", d.toolSpec.toolPrompt, "```");
      }
      if (d.toolSpec.evalSummary) {
        lines.push("", `评测数据集：${d.toolSpec.evalSummary}`);
      }
    }
  } else if (livingState.ver === "1218-v0.1") {
    const d = livingPrd.v1218Solution;
    lines.push(d.tagline, "", "### 增量对比");
    for (const r of d.deltaTable || []) {
      lines.push(`- **${r.dim}**：1211「${r.v1211}」 → 1218「${r.v1218}」`);
    }
    if (d.meetingRules?.length) {
      lines.push("", "### 接入会议纪要行动项", ...d.meetingRules.map((r, i) => `${i + 1}. ${r}`));
    }
    if (d.archiveRules?.length) {
      lines.push("", "### 全页「已归档」", ...d.archiveRules.map((r, i) => `${i + 1}. ${r}`));
    }
    if (d.dedupAndAutoClose) {
      lines.push("", "### 跨源去重与自动更新「已解决」", "", "#### 跨源去重与防误合并规则");
      for (const [i, rule] of (d.dedupAndAutoClose.dedupRules || []).entries()) {
        lines.push(`${i + 1}. ${rule}`);
      }
      lines.push("", "#### 下次刷新自动置为「已解决」规则");
      for (const a of d.dedupAndAutoClose.autoCloseTable || []) {
        lines.push(`- **${a.category}**：触发—${a.trigger}｜防误关—${a.guard}`);
      }
    }
    if (d.completionGuidance) {
      lines.push("", "### 任务完成判定与用户完成引导", "", "#### 来源分类与兜底原则");
      for (const s of d.completionGuidance.sourceRoutingTable || []) {
        lines.push(`- **${s.mode}**（${s.sources}）：${s.rule}`);
      }
      for (const b of d.completionGuidance.routingBoundaries || []) {
        lines.push(`- ${b}`);
      }
      lines.push("", "#### 各类来源「已完成」判定规则");
      for (const j of d.completionGuidance.judgeCriteriaTable || []) {
        lines.push(`- **${j.source}**：已完成—${j.done}｜保持/降级—${j.keepOrFallback}`);
      }
      lines.push("", "#### 对话内「完成引导」与底线", ...(d.completionGuidance.dialogGuideRules || []).map(r => `- ${r}`), ...(d.completionGuidance.bottomLines || []).map(r => `- ${r}`));
    }
  } else {
    const s = livingPrd.v1211Solution;
    lines.push(s.tagline, "", "### 数据源接入");
    for (const r of s.sourceTable || []) {
      lines.push(`- **${r.system}**：读取「${r.read}」｜回流「${r.writeback}」`);
    }
    lines.push("", "### 对话带入四段式模板", "```", s.promptTemplate || "", "```");
    lines.push("", "### 核心联调验收", ...(s.acceptanceTable || []).map(r => `- **${r.area}**：${r.rule}`));
  }

  return lines.join("\n");
}

function renderLivingModeControls() {
  const on = livingState.annotate;
  livingReview.dataset.annotate = on ? "on" : "off";
  modePrototypeBtn.setAttribute("aria-pressed", String(!on));
  modeAnnotateBtn.setAttribute("aria-pressed", String(on));
  livingReview.dataset.docs = livingState.docsOpen ? "open" : "closed";
  const label = livingState.docsOpen ? "收起文档" : "展开文档";
  toggleLivingDocsBtn.setAttribute("aria-pressed", String(livingState.docsOpen));
  toggleLivingDocsBtn.setAttribute("aria-label", label);
  toggleLivingDocsBtn.title = label;
  requestAnimationFrame(renderStageGeometryAndOverlay);
}

function renderLivingView() {
  if (verSelect) {
    verSelect.value = livingState.ver;
  }
  renderLivingScreenTabs();
  renderSidebarContent();
  renderLivingModeControls();
  postToDemo({ type: "demo:version", version: livingState.ver });
  postToDemo({ type: "demo:annotate", on: livingState.annotate });
  postToDemo({ type: "demo:measure" });
}

function switchTopShellMode(mode) {
  viewMode = mode;
  const isLiving = mode === "living";
  livingReview.hidden = !isLiving;
  livingControls.hidden = !isLiving;
  review.hidden = isLiving;
  releaseControls.hidden = isLiving;

  if (isLiving) {
    modePrototypeBtn.textContent = "原型";
    paneStage.textContent = "原型";
    paneDocs.textContent = "PRD 方案";
  } else {
    modePrototypeBtn.textContent = "原型";
    paneStage.textContent = "原型";
    paneDocs.textContent = "需求";
  }
}

// =========================================================================
// 监听点阵舞台尺寸变化 + 左右可拖拽分隔条
// =========================================================================

if (typeof ResizeObserver !== "undefined" && stageCanvas) {
  let resizeRaf = 0;
  const ro = new ResizeObserver(() => {
    if (viewMode !== "living") return;
    const ow = stageCanvas.offsetWidth;
    const oh = stageCanvas.offsetHeight;
    if (Math.abs(ow - lastStageOuterW) <= 1 && Math.abs(oh - lastStageOuterH) <= 1) return;
    lastStageOuterW = ow;
    lastStageOuterH = oh;
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      renderStageGeometryAndOverlay();
    });
  });
  ro.observe(stageCanvas, { box: "border-box" });
}

(function setupSplitResize() {
  if (!splitResizer) return;
  let dragging = false;
  splitResizer.addEventListener("pointerdown", e => {
    dragging = true;
    document.body.classList.add("is-resizing");
    splitResizer.setPointerCapture(e.pointerId);
  });
  splitResizer.addEventListener("pointermove", e => {
    if (!dragging) return;
    const rect = livingReview.getBoundingClientRect();
    const rawSide = rect.right - e.clientX - 10;
    const minSide = 340;
    const maxSide = Math.max(minSide, Math.min(rect.width - 360, Math.floor(rect.width * 0.68)));
    const next = Math.max(minSide, Math.min(maxSide, rawSide));
    livingReview.style.setProperty("--sidebar-w", next + "px");
    renderStageGeometryAndOverlay();
  });
  const stopDrag = () => {
    if (!dragging) return;
    dragging = false;
    document.body.classList.remove("is-resizing");
    renderStageGeometryAndOverlay();
  };
  splitResizer.addEventListener("pointerup", stopDrag);
  splitResizer.addEventListener("pointercancel", stopDrag);
})();

// =========================================================================
// Legacy 历史快照与 AI创作工作台兼容逻辑
// =========================================================================

function fileUrl(key) {
  const base = currentWorkspace.dir.split("/").concat(currentRelease.version).map(encodeURIComponent).join("/");
  return base + "/" + encodeURIComponent(currentWorkspace.files[key]);
}

function setPane(pane) {
  if (viewMode === "living") {
    setLivingPane(pane);
    return;
  }
  review.dataset.activePane = pane;
  for (const button of document.querySelectorAll("[data-pane]")) {
    button.setAttribute("aria-pressed", String(button.dataset.pane === pane));
  }
}

function setDocument(documentType, anchor = "") {
  activeDocument = documentType;
  const checking = documentType === "check";
  documentFrame.hidden = checking;
  document.querySelector("#validator").hidden = !checking;
  document.querySelector("#page-meta").hidden = checking || documentType === "tasks";
  document.querySelector("#copy-page").hidden = checking;
  annotationsRoot.hidden = checking || currentWorkspace.kind !== "prototype" || documentType !== "prd";
  for (const button of document.querySelectorAll("[data-document]")) {
    button.setAttribute("aria-pressed", String(button.dataset.document === activeDocument));
  }
  if (checking) {
    renderValidator();
    documentLink.href = fileUrl("prd");
    return;
  }
  const url = fileUrl(activeDocument);
  documentFrame.src = url + "?review=1" + (anchor ? "#" + anchor : "");
  documentFrame.title = currentWorkspace.name + (activeDocument === "prd" ? " PRD" : "研发任务");
  documentLink.href = url + (anchor ? "#" + anchor : "");
  if (activeDocument === "prd") watchPrd();
  refreshShellMeta();
}

let prdWatch = 0;

function watchPrd() {
  clearInterval(prdWatch);
  const started = Date.now();
  prdWatch = setInterval(() => {
    if (Date.now() - started > 8000) clearInterval(prdWatch);
    let doc;
    try { doc = documentFrame.contentDocument; } catch { return; }
    if (!doc?.documentElement || doc.readyState === "loading") return;
    if (!String(doc.location?.href || "").includes("prd")) return;
    clearInterval(prdWatch);
    bindPrdAnnotations();
  }, 40);
}

function pinKey(screenIndex, pinIndex) {
  return screenIndex + ":" + pinIndex;
}

function noteText(item) {
  const title = (item.querySelector("b")?.textContent || "").replace(/。$/, "").trim();
  const body = item.textContent.replace(item.querySelector("b")?.textContent || "", "").replace("定位", "").replace(/^\d+\s*/, "").trim();
  return { title, body };
}

function collectScreens(doc) {
  return [...doc.querySelectorAll(".plate")].flatMap(plate => {
    const image = plate.querySelector(".screen img");
    const pins = [...plate.querySelectorAll(".pin")];
    const notes = [...plate.querySelectorAll(".annotations li")];
    if (!image || !pins.length) return [];
    const sectionId = plate.closest("section")?.id || "";
    return [{
      id: sectionId,
      caption: plate.querySelector("figcaption")?.textContent?.trim() || "设计稿",
      src: image.src,
      pins: pins.map(pin => {
        const n = pin.textContent.trim();
        const note = notes.find(item => item.querySelector(".pin-key")?.textContent?.trim() === n);
        return {
          n,
          left: pin.style.getPropertyValue("--left") || "50%",
          top: pin.style.getPropertyValue("--top") || "50%",
          sectionId,
          ...noteText(note || pin),
          pin,
          screen: pin.closest(".screen"),
        };
      }),
    }];
  });
}

function renderDesignPins() {
  const screen = designScreens[designScreenIndex];
  designPins.replaceChildren();
  document.querySelector("#design-cards").replaceChildren();
  if (!screen) return;
  screen.pins.forEach((pin, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "anno-pin";
    button.textContent = pin.n;
    button.style.left = pin.left;
    button.style.top = pin.top;
    button.setAttribute("aria-label", "说明 " + pin.n + " " + pin.title);
    const key = pinKey(designScreenIndex, index);
    if (openPinKey === key) button.classList.add("is-open");
    button.addEventListener("click", event => {
      event.stopPropagation();
      locateDesign(designScreenIndex, openPinKey === key ? -1 : index);
    });
    designPins.append(button);
    if (review.dataset.annotate === "off") return;
    document.querySelector("#design-cards").append(makeCard(pin, openPinKey === key));
  });
}

function makeCard(pin, selected) {
  const card = document.createElement("aside");
  card.className = "anno-card" + (selected ? " is-open" : "");
  const title = document.createElement("strong");
  title.textContent = pin.n + "  " + pin.title;
  const body = document.createElement("p");
  body.textContent = pin.body;
  card.append(title, body);
  return card;
}

function showPrdCards(screen, pinIndex) {
  screen.pins.forEach((pin, index) => pin.pin.classList.toggle("is-open", index === pinIndex));
}

function updateLivingAnnotationMode(on) {
  if (livingState.annotate !== on && activeLivingWsId === "action") {
    livingState.manualScale = null;
  }
  livingState.annotate = on;
  if (!on) {
    livingState.selectedPinId = "";
    livingState.hoverPinId = "";
  }
}

function setAnnotate(on) {
  if (viewMode === "living") {
    updateLivingAnnotationMode(on);
    renderLivingModeControls();
    postToDemo({ type: "demo:annotate", on });
    if (on) postToDemo({ type: "demo:measure" });
    syncLivingHash();
    return;
  }
  review.dataset.annotate = on ? "on" : "off";
  modePrototypeBtn.setAttribute("aria-pressed", String(!on));
  modeAnnotateBtn.setAttribute("aria-pressed", String(on));
  const doc = prototype.contentDocument;
  if (doc) doc.documentElement.dataset.annotate = on ? "on" : "off";
  renderDesignPins();
  renderPrototypeCallouts();
  const screen = designScreens[designScreenIndex];
  if (screen) showPrdCards(screen, -1);
  if (on) return;
  documentFrame.contentDocument?.querySelectorAll(".anno-card").forEach(node => node.remove());
  documentFrame.contentDocument?.querySelectorAll(".pin.is-open").forEach(node => node.classList.remove("is-open"));
  prototype.contentDocument?.querySelector(".review-card")?.remove();
}

function locateDesign(screenIndex, pinIndex) {
  if (pinIndex >= 0 && review.dataset.annotate !== "on") setAnnotate(true);
  const pin = pinIndex >= 0 ? designScreens[screenIndex]?.pins[pinIndex] : undefined;
  if (currentWorkspace.id === "ai-create") {
    designScreenIndex = screenIndex;
    openPinKey = pin ? pinKey(screenIndex, pinIndex) : "";
    renderPrototypeCallouts();
    refreshShellMeta();
    if (pin) prototype.contentWindow?.postMessage({ type: "prd:show", page: designScreens[screenIndex].id }, frameOrigin === "null" ? "*" : frameOrigin);
  } else openPinKey = pinIndex >= 0 ? pinKey(screenIndex, pinIndex) : "";
  const screen = designScreens[screenIndex];
  if (!pin || !screen) {
    const doc = documentFrame.contentDocument;
    doc?.querySelectorAll(".anno-card").forEach(node => node.remove());
    doc?.querySelectorAll(".pin.is-open").forEach(node => node.classList.remove("is-open"));
    return;
  }
  showPrdCards(screen, pinIndex);
  const anchor = sectionAnchor[pin.sectionId];
  if (currentWorkspace.kind === "prototype" && anchor) {
    pendingAnnotation = anchor;
    sendAnnotation(pin);
  }
}

function bindPrdAnnotations() {
  const doc = documentFrame.contentDocument;
  if (!doc || doc.documentElement.dataset.reviewBound === "1") return;
  doc.documentElement.dataset.reviewBound = "1";
  const style = doc.createElement("style");
  const hidePlates = currentWorkspace?.id === "ai-create" ? ".plate{display:none !important}" : "";
  style.textContent = hidePlates + ".pin{pointer-events:auto;cursor:pointer}.pin.is-open{background:#21549a;box-shadow:0 0 0 1px #21549a}.locate{margin-left:6px;padding:1px 6px;border:1px solid #bfd5f1;border-radius:999px;background:#fff;color:#21549a;font:12px/1.4 inherit;cursor:pointer}";
  doc.head.append(style);
  designScreens = collectScreens(doc);
  designScreens.forEach((screen, screenIndex) => {
    screen.pins.forEach((pin, pinIndex) => {
      pin.pin.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        const key = pinKey(screenIndex, pinIndex);
        locateDesign(screenIndex, openPinKey === key ? -1 : pinIndex);
      });
      const button = doc.createElement("button");
      button.type = "button";
      button.className = "locate";
      button.textContent = "定位";
      const note = pin.pin.closest(".plate")?.querySelectorAll(".annotations li")[pinIndex];
      note?.append(button);
      button.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        locateDesign(screenIndex, pinIndex);
      });
    });
  });
  pendingPage && applyPrototypePage();
  renderPrototypeCallouts();
  refreshShellMeta();
}

let pendingPage = "";

function applyPrototypePage() {
  const index = designScreens.findIndex(screen => screen.id === pendingPage);
  if (index < 0) return;
  if (designScreenIndex !== index) openPinKey = "";
  designScreenIndex = index;
  renderPrototypeCallouts();
  refreshShellMeta();
}

function uniquePins(pins) {
  const seen = new Set();
  return pins.filter(pin => {
    if (seen.has(pin.n)) return false;
    seen.add(pin.n);
    return true;
  });
}

function annotationTotal() {
  const fromDoc = designScreens.reduce((sum, screen) => sum + uniquePins(screen.pins).length, 0);
  return fromDoc || (currentWorkspace?.kind === "prototype" ? actionPins.length : 0);
}

function stagedPins() {
  if (currentWorkspace?.kind === "design") return uniquePins(designScreens[designScreenIndex]?.pins || []);
  return actionPins.filter(spec => prototype.contentDocument?.querySelector(`[data-review-pin="${spec.anchor}"]`));
}

function refreshShellMeta() {
  const staged = stagedPins();
  document.querySelector("#annotation-count").textContent = "批注 " + annotationTotal();
  stageCountEl.textContent = String(staged.length);
  const pageName = currentWorkspace?.kind === "design"
    ? (designScreens[designScreenIndex]?.caption || "设计稿")
    : "交互原型";
  document.querySelector("#page-name").textContent = pageName;
  const others = Math.max(0, annotationTotal() - staged.length);
  document.querySelector("#page-stats").textContent = "舞台批注 " + staged.length + "    本页其他 " + others;
  const list = document.querySelector("#stage-notes");
  list.replaceChildren();
  staged.forEach((pin, index) => {
    const row = document.createElement("div");
    row.className = "stage-note";
    const badge = document.createElement("b");
    badge.textContent = pin.n;
    const text = document.createElement("span");
    text.textContent = pin.title;
    const detail = document.createElement("small");
    detail.textContent = pin.body;
    text.append(detail);
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "定位";
    button.addEventListener("click", () => {
      if (currentWorkspace.kind === "design") locateDesign(designScreenIndex, index);
      else {
        pendingAnnotation = pin.anchor;
        sendAnnotation(pin);
      }
    });
    row.append(badge, text, button);
    list.append(row);
  });
}

function currentPacket() {
  const staged = stagedPins();
  const title = document.querySelector("#page-name").textContent;
  return ["# " + title, "", "## 批注", ...staged.map(pin => pin.n + ". " + pin.title + "\n" + pin.body)].join("\n\n");
}

function renderValidator() {
  const box = document.querySelector("#validator");
  const issues = [];
  designScreens.forEach(screen => {
    screen.pins.forEach(pin => {
      if (!pin.title || !pin.body) issues.push(screen.caption + " 的编号 " + pin.n + " 缺少说明。");
    });
  });
  if (currentWorkspace?.kind === "prototype") {
    const doc = prototype.contentDocument;
    actionPins.forEach(spec => {
      if (!doc?.querySelector(spec.selector)) issues.push("原型里没有「" + spec.title + "」对应的元素。");
    });
  }
  if (currentWorkspace?.kind === "design" && !designScreens.length) issues.push("PRD 里没有带编号的设计稿。");
  const covered = designScreens.reduce((sum, screen) => sum + screen.pins.filter(pin => pin.title && pin.body).length, 0);
  const total = annotationTotal();
  box.replaceChildren();
  const heading = document.createElement("h3");
  heading.textContent = issues.length ? "发现 " + issues.length + " 项问题" : "校验通过";
  const summary = document.createElement("p");
  summary.textContent = total ? "说明覆盖 " + covered + " / " + total + "。" : "还没有批注。";
  const list = document.createElement("ul");
  if (!issues.length) {
    const item = document.createElement("li");
    item.textContent = "编号、说明和设计稿都对得上。";
    list.append(item);
  } else {
    issues.forEach(issue => {
      const item = document.createElement("li");
      item.textContent = issue;
      list.append(item);
    });
  }
  box.append(heading, summary, list);
}

function renderPrototypeCallouts() {
  const list = document.querySelector("#anno-page");
  const title = document.querySelector("#anno-title");
  list.replaceChildren();
  if (currentWorkspace?.id === "ai-create") {
    const screen = designScreens[designScreenIndex];
    title.textContent = screen?.caption || "标注";
    const seen = new Set();
    (screen?.pins || []).forEach((pin, index) => {
      if (seen.has(pin.n)) return;
      seen.add(pin.n);
      const card = makeCard(pin, openPinKey === pinKey(designScreenIndex, index));
      card.addEventListener("click", () => locateDesign(designScreenIndex, index));
      list.append(card);
    });
    if (!list.childElementCount) {
      const empty = document.createElement("p");
      empty.textContent = designScreens.length
        ? "在原型里进入对应页面后，这里展开这一页的标注。"
        : "正在读取这一页的标注。";
      list.append(empty);
    }
    return;
  }
  title.textContent = "行动工作台";
  actionPins.forEach(spec => {
    const card = makeCard(spec, false);
    card.addEventListener("click", () => {
      if (review.dataset.annotate !== "on") setAnnotate(true);
      pendingAnnotation = spec.anchor;
      sendAnnotation(spec);
    });
    list.append(card);
  });
}

function ensurePrototypePins() {
  const doc = prototype.contentDocument;
  if (!doc?.head) return;
  if (!doc.getElementById("review-pin-style")) {
    const style = doc.createElement("style");
    style.id = "review-pin-style";
    style.textContent = ".review-pin{position:absolute;z-index:30;width:22px;height:22px;padding:0;border:2px solid #fff;border-radius:50%;background:#a22548;color:#fff;font:750 12px/1 sans-serif;box-shadow:0 0 0 1px #a22548;cursor:pointer}.review-pin.is-open{background:#21549a;box-shadow:0 0 0 1px #21549a}.review-card{position:fixed;z-index:40;width:min(280px,70vw);padding:10px 12px;border-radius:10px;background:#fff;color:#25314a;box-shadow:0 10px 28px #26395533}.review-card strong{display:block;margin-bottom:4px}.review-card p{margin:0;color:#596b85;font-size:12px;line-height:1.55}html[data-annotate=off] .review-pin,html[data-annotate=off] .review-card{display:none}";
    doc.head.append(style);
  }
  for (const spec of actionPins) {
    const target = [...doc.querySelectorAll(spec.selector)].find(element => element.getClientRects().length) || doc.querySelector(spec.selector);
    if (!target || target.querySelector(".review-pin")) continue;
    if (doc.defaultView.getComputedStyle(target).position === "static") target.style.position = "relative";
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "review-pin";
    button.dataset.reviewPin = spec.anchor;
    button.textContent = spec.n;
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      showPrototypeCard(spec.anchor, spec);
    });
    target.append(button);
  }
}

function showPrototypeCard(anchor, note) {
  const doc = prototype.contentDocument;
  if (!doc) return;
  ensurePrototypePins();
  doc.querySelectorAll(".review-card").forEach(node => node.remove());
  doc.querySelectorAll(".review-pin").forEach(node => node.classList.toggle("is-open", node.dataset.reviewPin === anchor));
  const pin = doc.querySelector(`[data-review-pin="${anchor}"]`);
  const card = doc.createElement("aside");
  card.className = "review-card";
  const title = doc.createElement("strong");
  title.textContent = (note.n || "") + "  " + note.title;
  const body = doc.createElement("p");
  body.textContent = note.body;
  card.append(title, body);
  doc.body.append(card);
  const rect = pin?.getBoundingClientRect();
  const width = 280;
  if (!rect) {
    card.style.top = "16px";
    card.style.right = "16px";
    return;
  }
  const left = rect.right + 12 + width > doc.documentElement.clientWidth ? rect.left - width - 12 : rect.right + 12;
  card.style.left = Math.max(8, left) + "px";
  card.style.top = Math.max(8, rect.top) + "px";
}

function showStage() {
  stageHeading.textContent = "交互原型";
  stagePanel.setAttribute("aria-label", "交互原型");
  paneStage.textContent = "原型";
  prototype.hidden = false;
  designStage.hidden = true;
  document.querySelector("#stage-callouts").hidden = true;
  zoomDesign.hidden = true;
  designScreens = [];
  openPinKey = "";
  designPins.replaceChildren();
  const url = currentWorkspace.id === "ai-create" ? "ai-prototype.html" : fileUrl("prototype");
  prototype.src = url;
  prototype.title = currentWorkspace.name + "交互原型";
  prototypeLink.href = url;
}

function renderReleaseList(workspace) {
  releaseSelect.replaceChildren();
  historyList.replaceChildren();
  releaseSelect.add(new Option("最新 · " + workspace.releases[0].version, ""));
  for (const release of workspace.releases) {
    releaseSelect.add(new Option(release.version, release.version));
    const entry = document.createElement("div");
    entry.className = "release-entry";
    const link = document.createElement("a");
    link.href = "#" + hashFor(workspace, release.version);
    link.textContent = release.version;
    const date = document.createElement("time");
    date.dateTime = release.date;
    date.textContent = release.date;
    const summary = document.createElement("p");
    summary.textContent = release.summary;
    entry.append(link, date, summary);
    historyList.append(entry);
  }
}

function setDirOpen(open, persist = true) {
  if (!appBody) return;
  appBody.dataset.dir = open ? "open" : "closed";
  toggleDirBtn?.setAttribute("aria-pressed", String(open));
  if (persist) {
    try {
      localStorage.setItem("tclaw_prd_dir_open", open ? "1" : "0");
    } catch {}
  }
  requestAnimationFrame(renderStageGeometryAndOverlay);
}

(function initDirPanel() {
  let saved = null;
  try {
    saved = localStorage.getItem("tclaw_prd_dir_open");
  } catch {}
  setDirOpen(false, false);
})();

function applyRoute() {
  const route = readRoute();
  const { workspace, release, explicit } = resolve(route);

  for (const button of workspaceNav.querySelectorAll("[data-workspace]")) {
    const isAct = button.dataset.workspace === workspace.id;
    button.setAttribute("aria-pressed", String(isAct));
  }
  if (crumbGroup) crumbGroup.textContent = LIVING_CONFIGS[workspace.id]?.group || "工作台";
  if (crumbItem) crumbItem.textContent = workspace.name;

  if (isLivingRoute(route, { workspace, release, explicit })) {
    const cfg = LIVING_CONFIGS[workspace.id];
    const wsChanged = activeLivingWsId !== workspace.id || viewMode !== "living";
    activeLivingWsId = workspace.id;
    livingPrd = cfg.data;
    livingReview.dataset.ws = activeLivingWsId;
    currentWorkspace = workspace;
    currentRelease = release;

    if (wsChanged) {
      livingState.screenId = livingPrd.screens[0].id;
      livingState.ver = latestLivingVer(livingPrd);
      livingState.selectedPinId = "";
      livingState.hoverPinId = "";
      livingState.manualScale = null;
      initVersionFilter();
    } else {
      initVersionFilter();
    }

    if (route.screen && livingPrd.screens.some(s => s.id === route.screen)) {
      livingState.screenId = route.screen;
    }
    if (route.mode === "prototype" || route.mode === "solution" || route.mode === "logic") updateLivingAnnotationMode(false);
    else if (route.mode === "annotate") updateLivingAnnotationMode(true);
    livingState.ver = livingPrd.versions.some(v => v.id === route.ver) ? route.ver : latestLivingVer(livingPrd);

    if (livingDemoFrame.getAttribute("src") !== cfg.frameSrc) {
      livingDemoReady = false;
      reportedAnchors = [];
      livingDemoFrame.setAttribute("src", cfg.frameSrc);
      livingDemoFrame.title = cfg.titlePrefix;
    }

    switchTopShellMode("living");
    document.title = activeLivingWsId === "ai-create"
      ? `TCLaw · AI创作工作台 PRD (${livingState.ver})`
      : `TCLaw · 行动工作台 PRD (${livingState.ver === "1218-v0.1" ? "1218 V0.1" : livingState.ver})`;
    if (lightbox.open) lightbox.close();
    renderLivingView();
    if (livingDemoReady) postToDemo({ type: "demo:scene", screenId: livingState.screenId });
    return;
  }

  const same = viewMode === "legacy" && currentWorkspace?.id === workspace.id && currentRelease?.version === release.version;
  currentWorkspace = workspace;
  currentRelease = release;
  switchTopShellMode("legacy");
  document.title = "TCLaw · " + workspace.name;
  renderReleaseList(workspace);
  releaseSelect.value = explicit ? release.version : "";
  const legacyOn = review.dataset.annotate !== "off";
  modePrototypeBtn.setAttribute("aria-pressed", String(!legacyOn));
  modeAnnotateBtn.setAttribute("aria-pressed", String(legacyOn));
  if (same) return;
  pendingAnnotation = undefined;
  prototypeReady = false;
  feedback.hidden = true;
  if (lightbox.open) lightbox.close();
  showStage();
  setDocument(activeDocument);
}

function sendAnnotation(note) {
  if (!prototypeReady || !pendingAnnotation || currentWorkspace.kind !== "prototype") return;
  if (review.dataset.annotate !== "on") setAnnotate(true);
  const anchor = pendingAnnotation;
  const targetOrigin = frameOrigin === "null" ? "*" : frameOrigin;
  prototype.contentWindow.postMessage({ type: "prd:highlight", anchor }, targetOrigin);
  pendingAnnotation = undefined;
  const spec = note || actionPins.find(item => item.anchor === anchor);
  if (spec) setTimeout(() => showPrototypeCard(anchor, spec), 80);
}

function applyZoom() {
  const step = zoomSteps[zoomIndex];
  zoomOut.disabled = zoomIndex === 0;
  zoomIn.disabled = zoomIndex === zoomSteps.length - 1;
  if (step === "native") {
    const width = lightboxImage.naturalWidth || 0;
    lightboxImage.style.width = width ? width + "px" : "100%";
    zoomLevel.textContent = "原始尺寸";
    return;
  }
  lightboxImage.style.width = (step * 100) + "%";
  zoomLevel.textContent = step === 1 ? "适应宽度" : Math.round(step * 100) + "%";
}

function setZoom(index) {
  zoomIndex = Math.max(0, Math.min(zoomSteps.length - 1, index));
  applyZoom();
}

function openLightboxFor(src, caption) {
  if (!src) return;
  lightboxCaption.textContent = caption || "设计稿";
  lightboxImage.alt = caption || "设计稿";
  if (lightboxImage.src !== src) lightboxImage.src = src;
  zoomIndex = 0;
  applyZoom();
  lightbox.showModal();
}

const existingWorkspaces = new Set([...workspaceNav.querySelectorAll("[data-workspace]")].map(button => button.dataset.workspace));
for (const workspace of workspaces) {
  if (existingWorkspaces.has(workspace.id)) continue;
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.workspace = workspace.id;
  button.textContent = workspace.name;
  button.setAttribute("aria-pressed", "false");
  workspaceNav.append(button);
}

// 接收 iframe 消息
window.addEventListener("message", event => {
  if (event.origin !== frameOrigin) return;

  if (event.source === livingDemoFrame?.contentWindow) {
    const d = event.data;
    if (!d || typeof d.type !== "string") return;
    if (d.type === "demo:ready") {
      livingDemoReady = true;
      postToDemo({ type: "demo:version", version: livingState.ver });
      postToDemo({ type: "demo:annotate", on: livingState.annotate });
      if (livingState.screenId !== livingPrd.screens[0].id) {
        pendingDemoScene = livingState.screenId;
        postToDemo({ type: "demo:scene", screenId: livingState.screenId });
      } else {
        pendingDemoScene = "";
        postToDemo({ type: "demo:measure" });
      }
      return;
    }
    if (d.type === "demo:anchors") {
      if (pendingDemoScene) {
        if (d.screenId !== pendingDemoScene) return;
        pendingDemoScene = "";
      }
      const matchesAnnotationViewport = d.viewport?.w === PROTO_W && d.viewport?.h === PROTO_H;
      reportedAnchors = matchesAnnotationViewport && Array.isArray(d.anchors) ? d.anchors : [];
      if (d.screenId && livingPrd.screens.some(s => s.id === d.screenId) && d.screenId !== livingState.screenId) {
        livingState.screenId = d.screenId;
        livingState.selectedPinId = "";
        renderLivingScreenTabs();
        renderSidebarContent();
        syncLivingHash();
      } else {
        updateLivingMetaCounters();
      }
      renderStageGeometryAndOverlay();
      return;
    }
    if (d.type === "demo:scene-change") {
      if (d.screenId && livingPrd.screens.some(s => s.id === d.screenId) && d.screenId !== livingState.screenId) {
        livingState.screenId = d.screenId;
        livingState.selectedPinId = "";
        renderLivingScreenTabs();
        renderSidebarContent();
        syncLivingHash();
      }
      return;
    }
    return;
  }

  if (event.source !== prototype.contentWindow) return;
  if (event.data?.type === "prd:page") {
    pendingPage = event.data.page;
    applyPrototypePage();
    return;
  }
  if (event.data?.type === "prd:show") return;
  if (event.data?.type === "prd:ready") {
    prototypeReady = true;
    ensurePrototypePins();
    renderPrototypeCallouts();
    sendAnnotation();
  }
  if (event.data?.type === "prd:anchor-result") {
    feedback.textContent = event.data.found ? "已定位到原型。" : "这个版本暂时找不到对应的原型元素。";
    feedback.hidden = false;
  }
});

// 顶栏与舞台事件绑定
livingScreenSelect?.addEventListener("change", () => {
  livingState.screenId = livingScreenSelect.value;
  livingState.selectedPinId = "";
  renderLivingScreenTabs();
  renderSidebarContent();
  syncLivingHash();
  postToDemo({ type: "demo:scene", screenId: livingState.screenId });
});

verSelect?.addEventListener("change", () => {
  const nextVer = verSelect.value;
  if (!nextVer || nextVer === livingState.ver) return;
  livingState.ver = nextVer;
  livingState.selectedPinId = "";
  livingState.hoverPinId = "";
  const curScreen = livingPrd.screens.find(s => s.id === livingState.screenId);
  if (curScreen?.verOnly && curScreen.verOnly !== livingState.ver) {
    livingState.screenId = livingPrd.screens[0].id;
    postToDemo({ type: "demo:scene", screenId: livingState.screenId });
  }
  document.title = activeLivingWsId === "ai-create"
    ? `TCLaw · AI创作工作台 PRD (${livingState.ver})`
    : `TCLaw · 行动工作台 PRD (${livingState.ver === "1218-v0.1" ? "1218 V0.1" : livingState.ver})`;
  renderLivingView();
  syncLivingHash();
});

stageZoomOutBtn?.addEventListener("click", () => {
  const base = livingState.manualScale ?? lastComputedScale;
  livingState.manualScale = Math.max(0.4, Math.round((base - 0.1) * 100) / 100);
  renderStageGeometryAndOverlay();
});

stageZoomInBtn?.addEventListener("click", () => {
  const base = livingState.manualScale ?? lastComputedScale;
  livingState.manualScale = Math.min(1.5, Math.round((base + 0.1) * 100) / 100);
  renderStageGeometryAndOverlay();
});

stageZoomFitBtn?.addEventListener("click", () => {
  livingState.manualScale = null;
  renderStageGeometryAndOverlay();
});

stageCanvas?.addEventListener("wheel", e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  const base = livingState.manualScale ?? lastComputedScale;
  const delta = e.deltaY < 0 ? 0.05 : -0.05;
  livingState.manualScale = Math.min(1.5, Math.max(0.4, Math.round((base + delta) * 100) / 100));
  renderStageGeometryAndOverlay();
}, { passive: false });

stageCanvas?.addEventListener("dblclick", e => {
  if (e.target.closest(".ext-anno-card, .ext-pin-dot, .stage-frame-box")) return;
  livingState.manualScale = null;
  renderStageGeometryAndOverlay();
});

window.addEventListener("keydown", e => {
  if (viewMode !== "living" || lightbox.open) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) return;
  if (e.key === "a" || e.key === "A") {
    setAnnotate(!livingState.annotate);
  }
});

toggleLivingDocsBtn.addEventListener("click", () => {
  livingState.docsOpen = !livingState.docsOpen;
  renderLivingModeControls();
});

livingChangesListEl?.addEventListener("click", e => {
  const switchBtn = e.target.closest("[data-switch-ver]");
  if (switchBtn) {
    const nextVer = switchBtn.dataset.switchVer;
    if (nextVer && nextVer !== livingState.ver && livingPrd.versions.some(v => v.id === nextVer)) {
      livingState.ver = nextVer;
      livingState.selectedPinId = "";
      livingState.hoverPinId = "";
      document.title = activeLivingWsId === "ai-create"
        ? `TCLaw · AI创作工作台 PRD (${livingState.ver})`
        : `TCLaw · 行动工作台 PRD (${livingState.ver === "1218-v0.1" ? "1218 V0.1" : livingState.ver})`;
      renderLivingView();
      syncLivingHash();
    }
    return;
  }

  const changeBtn = e.target.closest("[data-change-screen]");
  if (!changeBtn) return;
  const targetScreen = changeBtn.dataset.changeScreen;
  const targetPin = changeBtn.dataset.changePin || "";
  if (!targetScreen) return;

  if (!livingState.annotate) {
    updateLivingAnnotationMode(true);
    renderLivingModeControls();
    postToDemo({ type: "demo:annotate", on: true });
  }
  const screenChanged = livingState.screenId !== targetScreen;
  livingState.screenId = targetScreen;
  livingState.selectedPinId = targetPin;
  renderLivingScreenTabs();
  renderSidebarContent();
  syncLivingHash();
  if (screenChanged) {
    postToDemo({ type: "demo:scene", screenId: targetScreen });
  }
  if (targetPin) {
    setTimeout(() => {
      setActiveHighlight(targetPin, { select: true });
      postToDemo({ type: "demo:highlight", pinId: targetPin });
    }, screenChanged ? 120 : 0);
  }
});

livingCopyPageBtn?.addEventListener("click", async () => {
  const text = buildLivingAiPacket();
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;left:-9999px;opacity:0;";
      document.body.append(ta);
      ta.select();
      copied = document.execCommand("copy");
      ta.remove();
    } catch {
      copied = false;
    }
  }
  livingCopyPageBtn.textContent = copied ? "已复制" : "复制失败";
  livingCopyPageBtn.classList.toggle("is-copied", copied);
  setTimeout(() => {
    livingCopyPageBtn.textContent = "复制当前页给 AI";
    livingCopyPageBtn.classList.remove("is-copied");
  }, 1600);
});

stageCanvas.addEventListener("click", event => {
  if (event.target.closest(".ext-anno-card, .ext-pin-dot")) return;
  if (livingState.selectedPinId) {
    setActiveHighlight("", { select: true });
    postToDemo({ type: "demo:highlight", pinId: "" });
  }
});

releaseSelect.addEventListener("change", () => navigate(hashFor(currentWorkspace, releaseSelect.value)));
window.addEventListener("hashchange", applyRoute);
historyList.addEventListener("click", event => {
  if (event.target.closest("a")) historyList.closest("details").open = false;
});
toggleDirBtn?.addEventListener("click", () => {
  setDirOpen(appBody?.dataset.dir !== "open");
});
closeDirBtn?.addEventListener("click", () => {
  setDirOpen(false);
});
workspaceNav.addEventListener("click", event => {
  const button = event.target.closest("[data-workspace]");
  if (!button) return;
  workspaceMenu.open = false;
  const targetId = button.dataset.workspace;
  if (LIVING_CONFIGS[targetId]?.data) {
    if (viewMode === "living" && activeLivingWsId === targetId) return;
    navigate(targetId === "action" ? "" : "w=" + encodeURIComponent(targetId));
    return;
  }
  if (targetId === currentWorkspace?.id && viewMode === "legacy") return;
  const workspace = workspaces.find(item => item.id === targetId);
  if (workspace) navigate(hashFor(workspace, ""));
});
document.addEventListener("click", event => {
  if (workspaceMenu?.open && !workspaceMenu.contains(event.target)) workspaceMenu.open = false;
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && workspaceMenu?.open) {
    workspaceMenu.open = false;
    workspaceMenu.querySelector("summary")?.focus();
  }
});
for (const button of document.querySelectorAll("[data-pane]")) {
  button.addEventListener("click", () => setPane(button.dataset.pane));
}
for (const button of document.querySelectorAll("[data-document]")) {
  button.addEventListener("click", () => setDocument(button.dataset.document));
}
for (const button of document.querySelectorAll("[data-annotation]")) {
  button.addEventListener("click", () => {
    if (currentWorkspace.kind !== "prototype") return;
    const anchor = button.dataset.annotation;
    setDocument("prd", annotations[anchor]);
    setPane("prototype");
    pendingAnnotation = anchor;
    sendAnnotation();
  });
}
documentFrame.addEventListener("load", () => {
  if (activeDocument === "prd") bindPrdAnnotations();
});
modePrototypeBtn.addEventListener("click", () => setAnnotate(false));
modeAnnotateBtn.addEventListener("click", () => setAnnotate(true));
document.querySelector("#toggle-docs").addEventListener("click", () => {
  const closed = review.dataset.docs !== "closed";
  review.dataset.docs = closed ? "closed" : "open";
  const button = document.querySelector("#toggle-docs");
  button.textContent = closed ? "展开文档" : "收起文档";
  button.setAttribute("aria-pressed", String(!closed));
});
document.querySelector("#copy-page").addEventListener("click", async () => {
  const button = document.querySelector("#copy-page");
  const text = currentPacket();
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "已复制";
  } catch {
    button.textContent = "复制失败";
  }
  setTimeout(() => { button.textContent = "复制当前页给 AI"; }, 1600);
});
designPins.addEventListener("click", event => {
  if (event.target !== designPins) return;
  if (openPinKey) locateDesign(designScreenIndex, -1);
  else openLightboxFor(designImage.src, currentWorkspace.name + "设计稿");
});
zoomDesign.addEventListener("click", () => openLightboxFor(designImage.src, currentWorkspace.name + "设计稿"));
zoomOut.addEventListener("click", () => setZoom(zoomIndex - 1));
zoomIn.addEventListener("click", () => setZoom(zoomIndex + 1));
document.querySelector("#zoom-fit").addEventListener("click", () => setZoom(0));
document.querySelector("#zoom-native").addEventListener("click", () => setZoom(zoomSteps.length - 1));
document.querySelector("#lightbox-close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", event => {
  if (event.target === lightbox) lightbox.close();
});
lightboxImage.addEventListener("load", applyZoom);
lightboxScroll.addEventListener("wheel", event => {
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault();
  setZoom(zoomIndex + (event.deltaY < 0 ? 1 : -1));
}, { passive: false });

applyRoute();
