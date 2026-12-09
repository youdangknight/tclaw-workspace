"use strict";

const workspaces = window.PRD_WORKSPACES;
const workspaceNav = document.querySelector("#workspace-nav");
const releaseSelect = document.querySelector("#release-select");
const historyList = document.querySelector("#release-history");
const review = document.querySelector("#review");
const stagePanel = document.querySelector("#stage-panel");
const stageHeading = document.querySelector("#stage-heading");
const paneStage = document.querySelector("#pane-stage");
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

function readRoute() {
  const params = new URLSearchParams(location.hash.replace(/^#/, ""));
  return { workspaceId: params.get("w") || "", version: params.get("v") || "" };
}

function hashFor(workspace, version) {
  if (workspace.id === "action") return version ? "v=" + encodeURIComponent(version) : "";
  const params = new URLSearchParams();
  params.set("w", workspace.id);
  if (version) params.set("v", version);
  return params.toString();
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

function fileUrl(key) {
  const base = currentWorkspace.dir.split("/").concat(currentRelease.version).map(encodeURIComponent).join("/");
  return base + "/" + encodeURIComponent(currentWorkspace.files[key]);
}

function setPane(pane) {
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

function cardOnLeft(left) {
  return parseFloat(left) > 58;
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

function showDesignScreen(screenIndex, pinIndex) {
  const screen = designScreens[screenIndex];
  if (!screen) return;
  designScreenIndex = screenIndex;
  openPinKey = pinIndex >= 0 ? pinKey(screenIndex, pinIndex) : "";
  if (designImage.src !== screen.src) designImage.src = screen.src;
  designImage.alt = screen.caption;
  stageHeading.textContent = screen.caption;
  prototypeLink.href = screen.src;
  renderDesignPins();
  if (pinIndex >= 0) screen.pins[pinIndex].pin.scrollIntoView({ block: "nearest", inline: "nearest" });
  refreshShellMeta();
}

function showPrdCards(screen, pinIndex) {
  screen.pins.forEach((pin, index) => pin.pin.classList.toggle("is-open", index === pinIndex));
}

function setAnnotate(on) {
  review.dataset.annotate = on ? "on" : "off";
  document.querySelector("#mode-prototype").setAttribute("aria-pressed", String(!on));
  document.querySelector("#mode-annotate").setAttribute("aria-pressed", String(on));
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
  document.querySelector("#stage-count").textContent = String(staged.length);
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

function applyRoute() {
  const { workspace, release, explicit } = resolve(readRoute());
  const same = currentWorkspace?.id === workspace.id && currentRelease?.version === release.version;
  currentWorkspace = workspace;
  currentRelease = release;
  document.title = "TCLaw · " + workspace.name;
  for (const button of workspaceNav.querySelectorAll("[data-workspace]")) {
    button.setAttribute("aria-pressed", String(button.dataset.workspace === workspace.id));
  }
  renderReleaseList(workspace);
  releaseSelect.value = explicit ? release.version : "";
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

function openLightbox() {
  if (!designImage.getAttribute("src")) return;
  lightboxCaption.textContent = currentWorkspace.name + "设计稿";
  lightboxImage.alt = designImage.alt;
  if (lightboxImage.src !== designImage.src) lightboxImage.src = designImage.src;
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

window.addEventListener("message", event => {
  if (event.source !== prototype.contentWindow || event.origin !== frameOrigin) return;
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

releaseSelect.addEventListener("change", () => navigate(hashFor(currentWorkspace, releaseSelect.value)));
window.addEventListener("hashchange", applyRoute);
historyList.addEventListener("click", event => {
  if (event.target.closest("a")) historyList.closest("details").open = false;
});
workspaceNav.addEventListener("click", event => {
  const button = event.target.closest("[data-workspace]");
  if (!button || button.dataset.workspace === currentWorkspace?.id) return;
  const workspace = workspaces.find(item => item.id === button.dataset.workspace);
  if (workspace) navigate(hashFor(workspace, ""));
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
document.querySelector("#mode-prototype").addEventListener("click", () => setAnnotate(false));
document.querySelector("#mode-annotate").addEventListener("click", () => setAnnotate(true));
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
  else openLightbox();
});
zoomDesign.addEventListener("click", openLightbox);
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
