"use strict";

(() => {
  const entry = '#navigation [data-action="daily"]';
  const targets = {
    workbench: entry,
    "work-log": '#full-feed [data-action="work-log"]',
    "add-todo": '#full-feed [data-action="add"]',
    "join-chat": '#full-feed [data-action="context"]',
  };
  const visible = element => Boolean(element && element.getClientRects().length);
  const parentOrigin = location.protocol === "file:" ? "null" : location.origin;
  const respond = data => window.parent.postMessage(data, parentOrigin === "null" ? "*" : parentOrigin);
  let highlighted;

  const style = document.createElement("style");
  style.textContent = ".prd-highlight { outline: 3px solid #2970bf !important; outline-offset: 2px; }";
  if (window.parent !== window) {
    style.textContent += "#full-feed { min-width: 0; } .full-feed .filterline { flex-wrap: wrap; } .full-feed .workbench-row { flex-wrap: wrap; }";
  }
  document.head.append(style);

  window.addEventListener("message", event => {
    if (event.source !== window.parent || event.origin !== parentOrigin || event.data?.type !== "prd:highlight") return;
    const anchor = event.data.anchor;
    if (!Object.hasOwn(targets, anchor)) return;
    const selector = targets[anchor];
    let target = Array.from(document.querySelectorAll(selector)).find(visible);
    if (!target && anchor !== "workbench") {
      document.querySelector(entry)?.click();
      if (anchor === "add-todo") document.querySelector('#full-feed [data-action="tab"][data-value="todo"]')?.click();
      target = Array.from(document.querySelectorAll(selector)).find(visible);
    }
    highlighted?.classList.remove("prd-highlight");
    highlighted = target;
    if (target) {
      target.classList.add("prd-highlight");
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    respond({ type: "prd:anchor-result", found: Boolean(target) });
  });

  respond({ type: "prd:ready" });
})();
