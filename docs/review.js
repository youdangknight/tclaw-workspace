"use strict";

const releases = window.PRD_RELEASES;
const releaseSelect = document.querySelector("#release-select");
const historyList = document.querySelector("#release-history");
const review = document.querySelector("#review");
const prototype = document.querySelector("#prototype-frame");
const documentFrame = document.querySelector("#document-frame");
const feedback = document.querySelector("#annotation-feedback");
const prototypeLink = document.querySelector("#open-prototype");
const documentLink = document.querySelector("#open-document");
const fileNames = {
  prototype: "TCLaw-行动工作台-定稿2.0.html",
  prd: "TCLaw-行动工作台-一期PRD-2.0.html",
  tasks: "tasks.html",
};
const annotations = {
  workbench: "design-nav",
  "work-log": "design-log",
  "add-todo": "design-list",
  "join-chat": "review-dialogue",
  "customize-nav": "design-nav",
  "float-widget": "design-chat",
};

let currentRelease;
let activeDocument = "prd";
let pendingAnnotation;
let prototypeReady = false;
const frameOrigin = location.protocol === "file:" ? "null" : location.origin;

function relativeFile(name) {
  return "versions/" + encodeURIComponent(currentRelease.version) + "/" + encodeURIComponent(fileNames[name]);
}

function setPane(pane) {
  review.dataset.activePane = pane;
  for (const button of document.querySelectorAll("[data-pane]")) {
    button.setAttribute("aria-pressed", String(button.dataset.pane === pane));
  }
}

function setDocument(documentType, anchor = "") {
  activeDocument = documentType;
  const url = relativeFile(activeDocument);
  documentFrame.src = url + "?review=1" + (anchor ? "#" + anchor : "");
  documentFrame.title = activeDocument === "prd" ? "行动工作台 PRD" : "行动工作台研发任务";
  documentLink.href = url + (anchor ? "#" + anchor : "");
  document.querySelector("#annotations").hidden = activeDocument !== "prd";
  for (const button of document.querySelectorAll("[data-document]")) {
    button.setAttribute("aria-pressed", String(button.dataset.document === activeDocument));
  }
}

function selectRelease() {
  const requested = new URLSearchParams(location.hash.slice(1)).get("v") || "";
  const matched = releases.find(release => release.version === requested);
  const selected = matched || releases[0];
  releaseSelect.value = matched ? requested : "";
  if (currentRelease === selected) return;
  currentRelease = selected;
  pendingAnnotation = undefined;
  prototypeReady = false;
  feedback.hidden = true;
  prototype.src = relativeFile("prototype");
  prototypeLink.href = relativeFile("prototype");
  setDocument(activeDocument);
}

function sendAnnotation() {
  if (!prototypeReady || !pendingAnnotation) return;
  const targetOrigin = frameOrigin === "null" ? "*" : frameOrigin;
  prototype.contentWindow.postMessage({ type: "prd:highlight", anchor: pendingAnnotation }, targetOrigin);
  pendingAnnotation = undefined;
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

releaseSelect.add(new Option("最新 · " + releases[0].version, ""));
for (const release of releases) {
  releaseSelect.add(new Option(release.version, release.version));
  const entry = document.createElement("div");
  entry.className = "release-entry";
  const link = document.createElement("a");
  link.href = "#v=" + encodeURIComponent(release.version);
  link.textContent = release.version;
  const date = document.createElement("time");
  date.dateTime = release.date;
  date.textContent = release.date;
  const summary = document.createElement("p");
  summary.textContent = release.summary;
  entry.append(link, date, summary);
  historyList.append(entry);
}

releaseSelect.addEventListener("change", () => {
  location.hash = releaseSelect.value ? "v=" + encodeURIComponent(releaseSelect.value) : "";
});
window.addEventListener("hashchange", selectRelease);
historyList.addEventListener("click", event => {
  if (event.target.closest("a")) historyList.closest("details").open = false;
});
for (const button of document.querySelectorAll("[data-pane]")) {
  button.addEventListener("click", () => setPane(button.dataset.pane));
}
for (const button of document.querySelectorAll("[data-document]")) {
  button.addEventListener("click", () => setDocument(button.dataset.document));
}
for (const button of document.querySelectorAll("[data-annotation]")) {
  button.addEventListener("click", () => {
    const anchor = button.dataset.annotation;
    setDocument("prd", annotations[anchor]);
    setPane("prototype");
    pendingAnnotation = anchor;
    sendAnnotation();
  });
}

selectRelease();
