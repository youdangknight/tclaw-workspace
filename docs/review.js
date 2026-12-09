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

let currentWorkspace;
let currentRelease;
let activeDocument = "prd";
let pendingAnnotation;
let prototypeReady = false;
let zoomIndex = 0;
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
  const url = fileUrl(activeDocument);
  documentFrame.src = url + "?review=1" + (anchor ? "#" + anchor : "");
  documentFrame.title = currentWorkspace.name + (activeDocument === "prd" ? " PRD" : "研发任务");
  documentLink.href = url + (anchor ? "#" + anchor : "");
  annotationsRoot.hidden = currentWorkspace.kind !== "prototype" || activeDocument !== "prd";
  for (const button of document.querySelectorAll("[data-document]")) {
    button.setAttribute("aria-pressed", String(button.dataset.document === activeDocument));
  }
}

function showStage() {
  const design = currentWorkspace.kind === "design";
  stageHeading.textContent = design ? "设计稿" : "交互原型";
  stagePanel.setAttribute("aria-label", design ? "设计稿" : "交互原型");
  paneStage.textContent = design ? "设计稿" : "原型";
  prototype.hidden = design;
  designStage.hidden = !design;
  zoomDesign.hidden = !design;
  if (design) {
    const url = fileUrl("design");
    designImage.src = url;
    designImage.alt = currentWorkspace.name + "设计稿，包含首页、案例弹窗、图片输入框和输入框状态汇总";
    prototypeLink.href = url;
    prototype.src = "about:blank";
    return;
  }
  const url = fileUrl("prototype");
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

function sendAnnotation() {
  if (!prototypeReady || !pendingAnnotation || currentWorkspace.kind !== "prototype") return;
  const targetOrigin = frameOrigin === "null" ? "*" : frameOrigin;
  prototype.contentWindow.postMessage({ type: "prd:highlight", anchor: pendingAnnotation }, targetOrigin);
  pendingAnnotation = undefined;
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
  if (event.data?.type === "prd:ready") {
    prototypeReady = true;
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
zoomDesign.addEventListener("click", openLightbox);
document.querySelector("#design-hit").addEventListener("click", openLightbox);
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
