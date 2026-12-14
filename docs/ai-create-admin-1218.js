"use strict";

const $ = selector => document.querySelector(selector);
const original = window.AI_CREATE_LIVING_PRD;
const storageKey = "tclaw-ai-admin-1218-v1";
const groups = {
  image: {
    label: "图像",
    ratios: ["1:1", "21:9", "16:9", "4:3", "3:2", "3:4", "4:5", "9:16", "9:21"],
    resolutions: ["高清2K", "超清4K"],
    defaultResolution: "高清2K",
  },
  video: {
    label: "视频",
    ratios: ["1:1", "21:9", "16:9", "4:3", "3:4", "9:16"],
    resolutions: ["480p", "720p", "1080p"],
    defaultResolution: "720p",
  },
};
const labels = {
  enabled: "已启用", disabled: "已停用", draft: "待配置",
  public: "已上架", unpublished: "未上架",
};
const imageAccept = "image/png,image/jpeg,image/webp,image/gif,image/avif";
const videoAccept = "video/mp4,video/webm";
const modelMenu = $("#preview-model");
const recordList = $("#record-list");
const editor = $("#editor");
const form = $("#editor-form");
const preview = $("#preview");
const error = $("#editor-error");
const mediaCache = new Map();
let assetsDb;
let page = "models";
let filter = "all";
let editing;
let previewType = "image";
let caseDrag;

function defaults(type) {
  return {
    type, ratios: [...groups[type].ratios], resolutions: [...groups[type].resolutions],
    defaultRatio: "1:1", defaultResolution: groups[type].defaultResolution,
    custom: type === "image",
    minDuration: 4, maxDuration: 12, defaultDuration: 5,
  };
}

function seedData() {
  const models = Object.keys(groups).flatMap(type => original.models[type].map(model => ({
    ...defaults(type), id: model.id, name: model.name, deployId: model.deployId,
    status: "enabled", isDefault: Boolean(model.isDefault),
  })));
  for (const { id, name, type } of original.v1218Solution.models) {
    models.push({ id, name, type, status: "draft", deployId: "", ratios: [], resolutions: [] });
  }
  const cases = original.cases.map(item => ({
    ...item,
    type: item.mediaType === "视频" ? "video" : "image",
    modelId: models.find(model => model.name === item.model)?.id || "",
    status: "public",
  }));
  return { models, cases };
}

function loadConfig() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(data?.models) && Array.isArray(data.cases)) return data;
  } catch {
    $("#page-message").textContent = "暂时无法读取之前的配置，已载入示例。";
  }
  return seedData();
}

let config = loadConfig();

function saveConfig(next, message) {
  localStorage.setItem(storageKey, JSON.stringify(next));
  config = next;
  renderList();
  $("#page-message").textContent = message;
}

function escape(value = "") {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));
}

function options(values, selected) {
  return values.map(value => {
    const [id, title] = Array.isArray(value) ? value : [value, value];
    return `<option value="${escape(id)}"${id === selected ? " selected" : ""}>${escape(title)}</option>`;
  }).join("");
}

function field(title, content, full = false) {
  return `<label class="field${full ? " full" : ""}">${title}${content}</label>`;
}

function input(name, value, attrs = "") {
  return `<input name="${name}" value="${escape(value)}" ${attrs}>`;
}

function select(name, values, selected, attrs = "") {
  return `<select name="${name}" ${attrs}>${options(values, selected)}</select>`;
}

function textValue(data, name) {
  return String(data.get(name) || "").trim();
}

function modelFor(id) {
  return config.models.find(model => model.id === id);
}

function activeModels(type) {
  return config.models.filter(model => model.type === type && model.status === "enabled");
}

function statusBadge(status) {
  return `<span class="status ${status}">${labels[status]}</span>`;
}

function button(label, action, id, disabled = false) {
  return `<button type="button" class="table-button" data-action="${action}" data-id="${escape(id)}"${disabled ? " disabled" : ""}>${label}</button>`;
}

function picture(ref, label = "") {
  return `<img class="thumb" data-media="${escape(ref)}" alt="${escape(label)}" loading="lazy">`;
}

function database() {
  assetsDb ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(storageKey, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("media");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return assetsDb;
}

async function storeMedia(files) {
  if (!files.length) return;
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("media", "readwrite");
    for (const [id, file] of files) transaction.objectStore("media").put(file, id);
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  });
}

function mediaUrl(ref) {
  if (!ref.startsWith("upload:")) return safeLink(ref);
  if (!mediaCache.has(ref)) {
    mediaCache.set(ref, database().then(db => new Promise((resolve, reject) => {
      const request = db.transaction("media").objectStore("media").get(ref);
      request.onsuccess = () => resolve(request.result ? URL.createObjectURL(request.result) : "");
      request.onerror = () => reject(request.error);
    })));
  }
  return mediaCache.get(ref);
}

function safeLink(value) {
  if (/^assets\/ai-create\/cases\/[\w.-]+$/.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {}
  return "";
}

function hydrateMedia(root) {
  for (const [attribute, property] of [["media", "src"], ["poster", "poster"]]) {
    for (const element of root.querySelectorAll(`[data-${attribute}]`)) {
      Promise.resolve(mediaUrl(element.dataset[attribute])).then(url => {
        if (url && element.isConnected) element[property] = url;
      }).catch(() => {
        if (element.isConnected) element.title = "素材暂时无法读取";
      });
    }
  }
}

function renderList() {
  finishCaseDrag();
  const isModel = page === "models";
  const term = $("#search").value.trim().toLowerCase();
  const displayed = config[page].filter(item =>
    (filter === "all" || item.type === filter) &&
    (isModel ? item.name : item.title).toLowerCase().includes(term)
  );
  if (!isModel && filter === "all") {
    displayed.sort((left, right) => left.type.localeCompare(right.type));
  }
  const headers = isModel
    ? ["模型", "类型", "参数", "状态", "操作"]
    : ["优先级", "案例", "模型与参数", "状态", "操作"];
  const priorities = new Map();
  const counts = { image: 0, video: 0 };
  if (!isModel) {
    for (const item of config.cases) priorities.set(item.id, ++counts[item.type]);
  }
  const rows = displayed.map(item => isModel ? modelRow(item) : caseRow(item, priorities.get(item.id)));
  recordList.innerHTML = rows.length
    ? `<table class="${isModel ? "model-table" : "case-table"}"><thead><tr>${headers.map(name => `<th scope="col">${name}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`
    : '<p class="empty">没有符合条件的记录。</p>';
  $("#record-count").textContent = `共 ${displayed.length} ${isModel ? "个模型" : "条案例"}`;
  hydrateMedia(recordList);
}

function modelRow(model) {
  const tags = model.isDefault ? '<span class="status default">默认</span>' : "";
  const ratios = model.ratios.length ? model.ratios.length + " 种比例" + (model.custom ? " + 自定义" : "") : "";
  const params = [ratios, model.resolutions.join(" / ")].filter(Boolean);
  return `<tr>
    <td><span class="record-title">${escape(model.name)}</span>${tags}</td>
    <td>${groups[model.type].label}</td>
    <td><span class="table-params">${escape(params.join(" · ") || "—")}</span></td>
    <td>${statusBadge(model.status)}</td>
    <td>${button("编辑", "edit", model.id)}</td>
  </tr>`;
}

function caseRow(item, priority) {
  const title = modelFor(item.modelId)?.name || "待选模型";
  const params = [item.ratio, item.clarity, item.durationSec ? item.durationSec + "s" : ""].filter(Boolean);
  return `<tr data-case-id="${escape(item.id)}" data-case-type="${item.type}">
    <td class="priority-cell"><button type="button" class="sort-handle" data-sort-case aria-label="${escape(item.title)}，${groups[item.type].label}优先级 ${priority}" aria-describedby="sort-help" title="拖动调整同类案例顺序"><span class="grip" aria-hidden="true"></span><span>${priority}</span></button></td>
    <td><div class="case-name">${picture(item.cover || "")}<div><div class="record-title">${escape(item.title)}</div><small class="model-subtitle">${escape([groups[item.type].label, item.category].filter(Boolean).join(" · "))}</small></div></div></td>
    <td><div>${escape(title)}</div><small class="model-subtitle">${escape(params.join(" · "))}</small></td>
    <td>${statusBadge(item.status)}</td>
    <td>${button("编辑", "edit", item.id)}</td>
  </tr>`;
}

function setPage(next) {
  page = next;
  filter = "all";
  const isModel = page === "models";
  for (const control of document.querySelectorAll("[data-page]")) {
    if (control.dataset.page === page) control.setAttribute("aria-current", "page");
    else control.removeAttribute("aria-current");
  }
  $("#page-title").textContent = isModel ? "模型管理" : "案例管理";
  $("#add-record").textContent = isModel ? "＋ 新增模型" : "＋ 新增案例";
  const search = $("#search");
  search.placeholder = isModel ? "搜索模型名称" : "搜索案例标题";
  search.setAttribute("aria-label", search.placeholder);
  search.value = "";
  $("#page-message").textContent = "";
  setFilter("all");
}

function setFilter(type) {
  filter = type;
  for (const control of $("#filters").querySelectorAll("button")) {
    control.setAttribute("aria-pressed", String(control.dataset.type === type));
  }
  renderList();
}

function checkboxes(title, name, allowed, checked) {
  const controls = allowed.map(value =>
    `<label><input type="checkbox" name="${name}" value="${escape(value)}"${checked.includes(value) ? " checked" : ""}> ${escape(value)}</label>`
  );
  return `<fieldset class="full"><legend>${title}</legend><div class="checks">${controls.join("")}</div></fieldset>`;
}

function editModel(type, record = {}) {
  const model = { ...defaults(type), ...record };
  const modelTypes = Object.entries(groups).map(([id, meta]) => [id, meta.label]);
  $("#editor-fields").innerHTML = `<div class="fields">
    ${field("模型名称", input("name", model.name, 'required maxlength="80"'))}
    ${field("使用场景", select("type", modelTypes, type))}
    ${field("接入标识", input("deployId", model.deployId, 'placeholder="启用前填写能力网关模型 ID" maxlength="160"'))}
    ${field("状态", select("status", [["draft", "待配置"], ["enabled", "启用"], ["disabled", "停用"]], model.status))}
    <label class="inline full"><input type="checkbox" name="isDefault"${model.isDefault ? " checked" : ""}> 设为此模式的默认模型</label>
  </div><h3>对话框参数</h3><div class="fields" id="model-parameters"></div>`;
  renderModelParams(type, record.ratios ? model : { ...model, ratios: [], resolutions: [], custom: false });
}

function renderModelParams(type, model) {
  const group = groups[type];
  const ratios = [...new Set([...group.ratios, ...model.ratios])];
  const resolutions = [...new Set([...group.resolutions, ...model.resolutions])];
  const custom = `<label class="inline full"><input type="checkbox" name="custom"${model.custom ? " checked" : ""}> 允许自定义宽高</label>`;
  const duration = [
    field("最短时长（秒）", input("minDuration", model.minDuration, 'type="number" min="1" step="1"')),
    field("最长时长（秒）", input("maxDuration", model.maxDuration, 'type="number" min="1" step="1"')),
    field("默认时长（秒）", input("defaultDuration", model.defaultDuration, 'type="number" min="1" step="1"')),
  ].join("");
  $("#model-parameters").innerHTML = `
    ${checkboxes("支持比例", "ratios", ratios, model.ratios)}
    ${checkboxes("支持分辨率", "resolutions", resolutions, model.resolutions)}
    ${field("默认比例", select("defaultRatio", ["", ...model.ratios], model.defaultRatio))}
    ${field("默认分辨率", select("defaultResolution", ["", ...model.resolutions], model.defaultResolution))}
    ${type === "image" ? custom : duration}`;
}

function updateModelDefaults() {
  const data = new FormData(form);
  for (const [choices, key] of [["ratios", "defaultRatio"], ["resolutions", "defaultResolution"]]) {
    const control = form.elements[key];
    const available = data.getAll(choices);
    control.innerHTML = options(available.length ? available : [""], control.value);
  }
}

function caseAsset(name, label, accept, existing = "") {
  const description = existing.startsWith("upload:") ? '<p class="hint">已上传素材</p>' : "";
  const previewMarkup = existing && accept === imageAccept ? picture(existing, label) : "";
  return `<div class="field">
    <span>${label}</span>
    <div class="media-existing">${previewMarkup}${description}</div>
    <label class="file-picker">上传${label}<input type="file" name="${name}File" accept="${accept}"></label>
    <details class="asset-link"><summary>使用素材链接</summary>${input(name, existing.startsWith("upload:") ? "" : existing, 'placeholder="HTTPS 素材地址" aria-label="素材链接"')}</details>
    ${existing ? `<label class="inline"><input type="checkbox" name="${name}Clear"> 移除现有${label}</label>` : ""}
  </div>`;
}

function caseMedia(type, item) {
  if (type === "video") {
    return [
      caseAsset("video", "结果视频", videoAccept, item.video || ""),
      caseAsset("cover", "封面", imageAccept, item.cover || ""),
      caseAsset("firstFrame", "首帧", imageAccept, item.firstFrame || ""),
      caseAsset("lastFrame", "尾帧", imageAccept, item.lastFrame || ""),
    ].join("");
  }
  const refs = item.references || [];
  return `${caseAsset("cover", "结果图", imageAccept, item.cover || "")}
    <div class="field"><span>参考原图（选填，最多 4 张）</span>
      <div class="media-existing">${refs.map(ref => picture(ref, "参考原图")).join("")}</div>
      ${refs.length ? '<label class="inline"><input type="checkbox" name="clearRefs"> 清除现有参考图</label>' : ""}
      <label class="file-picker">添加参考图<input type="file" name="referenceFiles" multiple accept="${imageAccept}"></label>
    </div>`;
}

function renderCaseType(type, item) {
  const candidates = activeModels(type);
  const old = modelFor(item.modelId);
  const choices = candidates.map(model => [model.id, model.name]);
  if (old?.type === type && old.status !== "enabled") choices.push([old.id, old.name + "（未启用）"]);
  const defaultId = candidates.find(model => model.isDefault)?.id || "";
  $("#case-type-fields").innerHTML = `<div class="fields">
    ${field("生成模型", select("modelId", [["", "选择模型"], ...choices], item.modelId || defaultId))}
    ${field("画幅比例", select("ratio", [], ""))}
    ${field("清晰度 / 分辨率", select("clarity", [], ""))}
    ${type === "video" ? field("时长（秒）", input("durationSec", item.durationSec || "", 'type="number" min="1" step="1"')) : ""}
  </div><h3>案例素材</h3><div class="fields assets">${caseMedia(type, item)}</div>`;
  updateCaseOptions(item);
  hydrateMedia($("#case-type-fields"));
}

function updateCaseOptions(item = {}) {
  const model = modelFor(form.elements.modelId.value);
  form.elements.ratio.innerHTML = options(model?.ratios || [], item.ratio || model?.defaultRatio);
  form.elements.clarity.innerHTML = options(model?.resolutions || [], item.clarity || model?.defaultResolution);
  if (form.elements.durationSec) {
    const control = form.elements.durationSec;
    control.min = model?.minDuration || 1;
    control.max = model?.maxDuration || "";
    control.value = item.durationSec || model?.defaultDuration || "";
  }
}

function editCase(type, item = {}) {
  const mediaTypes = Object.entries(groups).map(([id, group]) => [id, group.label]);
  $("#editor-fields").innerHTML = `<div class="fields">
    ${field("案例标题", input("title", item.title, 'required maxlength="120"'), true)}
    ${field("案例类型", select("type", mediaTypes, type, item.id ? "disabled" : ""))}
    ${field("分类（选填）", input("category", item.category, 'maxlength="30" placeholder="例如：电商带货"'))}
    ${field("上架状态", select("status", [["unpublished", "未上架"], ["public", "已上架"]], item.status))}
  </div><h3>做同款参数</h3><div id="case-type-fields"></div><h3>提示词</h3>
  ${field('<span class="sr-only">提示词</span>', `<textarea name="prompt" rows="5" placeholder="填写做同款时带入对话框的提示词">${escape(item.prompt)}</textarea>`)}`;
  renderCaseType(type, item);
}

function openEditor(id) {
  editing = config[page].find(item => item.id === id);
  const type = editing?.type || (filter === "all" ? "image" : filter);
  $("#editor-title").textContent = (editing ? "编辑" : "新增") + (page === "models" ? "模型" : "案例");
  error.textContent = "";
  if (page === "models") editModel(type, editing);
  else editCase(type, editing);
  editor.showModal();
}

function validDuration(value, model) {
  return Number.isInteger(value) && value >= model.minDuration && value <= model.maxDuration;
}

function caseFits(item, model) {
  return model?.status === "enabled" && item.type === model.type
    && model.ratios.includes(item.ratio) && model.resolutions.includes(item.clarity)
    && (model.type === "image" || validDuration(item.durationSec, model));
}

function saveModel(data) {
  const model = {
    id: editing?.id || crypto.randomUUID(), name: textValue(data, "name"),
    type: textValue(data, "type"), deployId: textValue(data, "deployId"),
    status: textValue(data, "status"), ratios: data.getAll("ratios"), resolutions: data.getAll("resolutions"),
    defaultRatio: textValue(data, "defaultRatio"), defaultResolution: textValue(data, "defaultResolution"),
    isDefault: data.has("isDefault"), custom: data.has("custom"),
    minDuration: Number(data.get("minDuration")), maxDuration: Number(data.get("maxDuration")),
    defaultDuration: Number(data.get("defaultDuration")),
  };
  if (!model.name) throw Error("请填写模型名称。");
  if (config.models.some(item => item.id !== model.id && item.type === model.type && item.name === model.name)) {
    throw Error("同一模式下已有同名模型。");
  }
  if (model.status === "enabled") {
    if (!model.deployId || !model.ratios.includes(model.defaultRatio) || !model.resolutions.includes(model.defaultResolution)) {
      throw Error("启用前请填写接入标识，选择支持比例、分辨率及对应默认值。");
    }
    if (model.type === "video" && (model.minDuration < 1 || !validDuration(model.defaultDuration, model))) {
      throw Error("请填写视频时长范围，默认时长需在范围内。");
    }
  } else if (model.isDefault) {
    throw Error("请先启用模型，再设为默认。");
  }
  const affected = config.cases.find(item =>
    item.status === "public" && item.modelId === model.id && !caseFits(item, model)
  );
  if (affected) throw Error(`「${affected.title}」仍在使用此模型参数。请先调整或下架案例。`);
  const models = config.models.map(item => {
    if (item.id === model.id) return model;
    return model.isDefault && item.type === model.type ? { ...item, isDefault: false } : item;
  });
  if (!editing) models.push(model);
  for (const type of Object.keys(groups)) {
    if (!models.some(item => item.type === type && item.status === "enabled" && item.isDefault)) {
      throw Error(`请先为${groups[type].label}模式设置另一款已启用的默认模型。`);
    }
  }
  saveConfig({ ...config, models }, "模型配置已保存。");
}

function stagedFile(file, accept, files) {
  if (!accept.split(",").includes(file.type)) throw Error("素材格式与所选类型不匹配。");
  const ref = "upload:" + crypto.randomUUID();
  files.push([ref, file]);
  return ref;
}

function caseAssetValue(data, name, accept, files) {
  const file = data.get(name + "File");
  if (file?.size) return stagedFile(file, accept, files);
  if (data.has(name + "Clear")) return "";
  const value = textValue(data, name);
  if (!value) return editing?.[name]?.startsWith("upload:") ? editing[name] : "";
  const safe = safeLink(value);
  if (!safe) throw Error("请上传素材或输入有效的 HTTPS 素材地址。");
  return safe;
}

async function saveCase(data) {
  const type = form.elements.type.value;
  const files = [];
  const item = {
    id: editing?.id || crypto.randomUUID(), type, title: textValue(data, "title"),
    category: textValue(data, "category"), status: textValue(data, "status"),
    modelId: textValue(data, "modelId"), ratio: textValue(data, "ratio"),
    clarity: textValue(data, "clarity"), durationSec: Number(data.get("durationSec")) || null,
    prompt: textValue(data, "prompt"), cover: caseAssetValue(data, "cover", imageAccept, files),
  };
  if (!item.title) throw Error("请填写案例标题。");
  if (type === "video") {
    item.video = caseAssetValue(data, "video", videoAccept, files);
    item.firstFrame = caseAssetValue(data, "firstFrame", imageAccept, files);
    item.lastFrame = caseAssetValue(data, "lastFrame", imageAccept, files);
    item.cover ||= item.firstFrame;
    item.references = [item.firstFrame, item.lastFrame].filter(Boolean);
  } else {
    const current = data.has("clearRefs") ? [] : editing?.references || [];
    const added = data.getAll("referenceFiles").filter(file => file.size);
    if (current.length + added.length > 4) throw Error("最多可添加 4 张参考原图。");
    item.references = [...current, ...added.map(file => stagedFile(file, imageAccept, files))];
  }
  if (item.status === "public") {
    if (!item.prompt || (type === "video" ? !item.video : !item.cover)) throw Error("上架前请填写提示词并添加生成结果。");
    if (!caseFits(item, modelFor(item.modelId))) throw Error("上架前请选用同类型已启用模型及其支持的参数。");
  }
  await storeMedia(files);
  const cases = editing ? config.cases.map(record => record.id === item.id ? item : record) : [...config.cases, item];
  saveConfig({ ...config, cases }, item.status === "public" ? "案例已上架。" : "案例已保存为未上架。");
}

function moveCase(id, targetId, after) {
  const source = config.cases.find(item => item.id === id);
  if (!source || id === targetId) return;
  const peers = config.cases.filter(item => item.type === source.type && item.id !== id);
  const target = peers.findIndex(item => item.id === targetId);
  if (target < 0) return;
  peers.splice(target + Number(after), 0, source);
  let index = 0;
  const cases = config.cases.map(item => item.type === source.type ? peers[index++] : item);
  if (cases.every((item, position) => item === config.cases[position])) return;
  try {
    saveConfig({ ...config, cases }, `已调整「${source.title}」的优先级。`);
  } catch {
    $("#page-message").textContent = "无法保存展示顺序，请检查浏览器存储。";
  }
  recordList.querySelector(`[data-case-id="${CSS.escape(id)}"] [data-sort-case]`)?.focus({ preventScroll: true });
}

function finishCaseDrag() {
  if (!caseDrag) return;
  const { handle, pointerId, row, target, scrollFrame } = caseDrag;
  caseDrag = null;
  cancelAnimationFrame(scrollFrame);
  row.classList.remove("dragging");
  target?.classList.remove("drop-before", "drop-after");
  if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
}

recordList.addEventListener("pointerdown", event => {
  const handle = event.target.closest("[data-sort-case]");
  if (!handle || !event.isPrimary || event.button !== 0 || caseDrag) return;
  const row = handle.closest("[data-case-id]");
  event.preventDefault();
  handle.focus({ preventScroll: true });
  handle.setPointerCapture(event.pointerId);
  caseDrag = { handle, row, pointerId: event.pointerId, target: null, after: false, scrollFrame: 0 };
  row.classList.add("dragging");
});

function updateCaseDrop(x, y) {
  const { row } = caseDrag;
  const target = document.elementFromPoint(x, y)?.closest("[data-case-id]");
  caseDrag.target?.classList.remove("drop-before", "drop-after");
  caseDrag.target = null;
  if (!target || target === row || target.dataset.caseType !== row.dataset.caseType) return;
  const bounds = target.getBoundingClientRect();
  caseDrag.after = y > bounds.top + bounds.height / 2;
  caseDrag.target = target;
  target.classList.add(caseDrag.after ? "drop-after" : "drop-before");
}

function scrollCaseDrag() {
  caseDrag.scrollFrame = 0;
  const { x, y } = caseDrag;
  const step = y < 56 ? -12 : y > innerHeight - 56 ? 12 : 0;
  if (!step) return;
  const previous = scrollY;
  window.scrollBy(0, step);
  if (scrollY === previous) return;
  updateCaseDrop(x, y);
  caseDrag.scrollFrame = requestAnimationFrame(scrollCaseDrag);
}

recordList.addEventListener("pointermove", event => {
  if (caseDrag?.pointerId !== event.pointerId) return;
  caseDrag.x = event.clientX;
  caseDrag.y = event.clientY;
  updateCaseDrop(caseDrag.x, caseDrag.y);
  if (!caseDrag.scrollFrame) caseDrag.scrollFrame = requestAnimationFrame(scrollCaseDrag);
});

recordList.addEventListener("pointerup", event => {
  if (caseDrag?.pointerId !== event.pointerId) return;
  updateCaseDrop(event.clientX, event.clientY);
  const { row, target, after } = caseDrag;
  finishCaseDrag();
  if (target) moveCase(row.dataset.caseId, target.dataset.caseId, after);
});

for (const eventName of ["pointercancel", "lostpointercapture"]) {
  recordList.addEventListener(eventName, event => {
    if (caseDrag?.pointerId === event.pointerId) finishCaseDrag();
  });
}

recordList.addEventListener("keydown", event => {
  const row = event.target.closest("[data-sort-case]")?.closest("[data-case-id]");
  if (!row || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
  event.preventDefault();
  const after = event.key === "ArrowDown";
  const peers = config.cases.filter(item => item.type === row.dataset.caseType);
  const index = peers.findIndex(item => item.id === row.dataset.caseId);
  const target = peers[index + (after ? 1 : -1)];
  if (target) moveCase(row.dataset.caseId, target.id, after);
});

function setPreviewParams(caseData) {
  const model = modelFor(modelMenu.value);
  const ratios = [...model.ratios, ...(model.custom ? [["custom", "自定义"]] : [])];
  $("#preview-ratio").innerHTML = options(ratios, caseData?.ratio || model.defaultRatio);
  $("#preview-custom").hidden = $("#preview-ratio").value !== "custom";
  $("#preview-resolution").innerHTML = options(model.resolutions, caseData?.clarity || model.defaultResolution);
  $("#preview-duration-field").hidden = previewType !== "video";
  const duration = $("#preview-duration");
  duration.min = model.minDuration;
  duration.max = model.maxDuration;
  duration.value = caseData?.durationSec || model.defaultDuration;
}

function previewGallery() {
  const gallery = $("#preview-cases");
  const cases = config.cases.filter(item => item.type === previewType && item.status === "public");
  gallery.innerHTML = cases.map(item => {
    const art = item.type === "video"
      ? `<video controls preload="none" data-media="${escape(item.video)}" data-poster="${escape(item.cover)}" aria-label="${escape(item.title)}"></video>`
      : picture(item.cover, item.title);
    return `<article>${art}<div class="card-body"><strong>${escape(item.title)}</strong>
      <small>${escape(modelFor(item.modelId)?.name)} · ${escape(item.ratio)} · ${escape(item.clarity)}</small>
      ${button("做同款", "remix", item.id)}</div></article>`;
  }).join("") || '<p class="empty">当前模式暂无上架案例。</p>';
  hydrateMedia(gallery);
}

function renderPreview(type, caseData) {
  previewType = type;
  for (const control of $("#preview-modes").querySelectorAll("button")) {
    control.setAttribute("aria-pressed", String(control.dataset.type === type));
  }
  const models = activeModels(type);
  const selected = caseData?.modelId || models.find(model => model.isDefault)?.id;
  modelMenu.innerHTML = options(models.map(model => [model.id, model.name]), selected);
  setPreviewParams(caseData);
  const attachments = $("#composer-assets");
  const refs = type === "image"
    ? (caseData?.references || []).map((ref, index) => [ref, `参考图 ${index + 1}`])
    : [[caseData?.firstFrame, "首帧"], [caseData?.lastFrame, "尾帧"]].filter(([ref]) => ref);
  attachments.innerHTML = refs.map(([ref, label]) => `<figure>${picture(ref, label)}<figcaption>${label}</figcaption></figure>`).join("");
  attachments.hidden = !refs.length;
  hydrateMedia(attachments);
  previewGallery();
}

$(".sidebar").addEventListener("click", event => {
  const control = event.target.closest("[data-page]");
  if (control) setPage(control.dataset.page);
});
$("#filters").addEventListener("click", event => {
  const control = event.target.closest("[data-type]");
  if (control) setFilter(control.dataset.type);
});
$("#search").addEventListener("input", renderList);
$("#add-record").addEventListener("click", () => openEditor());
recordList.addEventListener("click", event => {
  const control = event.target.closest('[data-action="edit"]');
  if (control) openEditor(control.dataset.id);
});

for (const control of document.querySelectorAll("[data-close]")) {
  control.addEventListener("click", () => {
    if (!form.hasAttribute("aria-busy")) $("#" + control.dataset.close).close();
  });
}

editor.addEventListener("cancel", event => {
  if (form.hasAttribute("aria-busy")) event.preventDefault();
});

form.addEventListener("change", event => {
  const { name, value } = event.target;
  if (page === "models" && name === "type") {
    renderModelParams(value, { ...defaults(value), ratios: [], resolutions: [], custom: false });
  } else if (page === "models" && (name === "ratios" || name === "resolutions")) {
    updateModelDefaults();
  } else if (page === "cases" && name === "type") {
    renderCaseType(value, {});
  } else if (page === "cases" && name === "modelId") {
    updateCaseOptions();
  }
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (form.hasAttribute("aria-busy")) return;
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  form.setAttribute("aria-busy", "true");
  error.textContent = "";
  try {
    const data = new FormData(form);
    if (page === "models") saveModel(data);
    else await saveCase(data);
    editor.close();
  } catch (failure) {
    error.textContent = failure instanceof DOMException ? "无法保存，请检查浏览器存储后重试。" : failure.message;
  } finally {
    form.removeAttribute("aria-busy");
    submit.disabled = false;
  }
});

$("#open-preview").addEventListener("click", () => {
  $("#composer-prompt").value = "";
  renderPreview("image");
  preview.showModal();
});
$("#preview-modes").addEventListener("click", event => {
  const control = event.target.closest("[data-type]");
  if (control && control.dataset.type !== previewType) renderPreview(control.dataset.type);
});
modelMenu.addEventListener("change", () => setPreviewParams());
$("#preview-ratio").addEventListener("change", event => {
  $("#preview-custom").hidden = event.target.value !== "custom";
});
$("#preview-cases").addEventListener("click", event => {
  const control = event.target.closest('[data-action="remix"]');
  if (!control) return;
  const item = config.cases.find(record => record.id === control.dataset.id);
  renderPreview(item.type, item);
  const prompt = $("#composer-prompt");
  prompt.value = item.prompt;
  prompt.focus();
  $("#preview-message").textContent = "已带入案例提示词、模型参数和参考素材。";
});

setPage(location.hash === "#cases" ? "cases" : "models");
