// Yuvi Master — Universal Copy & Paste Enabler Content Script
// Automatically unlocks copy, cut, paste, and text selection on ALL websites at all times.

let storedText = "";
let isEnabled = true;

const USER_SELECT_CSS = `
  *, *::before, *::after {
    -webkit-user-select: text !important;
    -moz-user-select: text !important;
    -ms-user-select: text !important;
    user-select: text !important;
  }
`;

// -------------------------------------------------------------
// 1. CSS USER-SELECT ENFORCER (ENABLES SELECTION EVERYWHERE)
// -------------------------------------------------------------
function removeSelectionStyle(root) {
  if (!root) return;
  const el = root.getElementById
    ? root.getElementById("yuvi-master-enable-select")
    : root.querySelector && root.querySelector("#yuvi-master-enable-select");
  if (el) el.remove();
}

function injectSelectionStyle(root) {
  if (!isEnabled || !root) return;
  const target = root === document ? (document.head || document.documentElement) : root;
  if (!target) return;
  if (root.getElementById && root.getElementById("yuvi-master-enable-select")) return;
  if (target.querySelector && target.querySelector("#yuvi-master-enable-select")) return;

  const style = document.createElement("style");
  style.id = "yuvi-master-enable-select";
  style.textContent = USER_SELECT_CSS;
  target.appendChild(style);
}

function enableTextSelectionCSS() {
  if (!isEnabled) {
    removeSelectionStyle(document);
    if (document.documentElement) {
      const elements = document.querySelectorAll("*");
      for (let i = 0; i < elements.length; i++) {
        if (elements[i].shadowRoot) removeSelectionStyle(elements[i].shadowRoot);
      }
    }
    return;
  }
  injectSelectionStyle(document);
  if (!document.documentElement) return;
  const elements = document.querySelectorAll("*");
  for (let i = 0; i < elements.length; i++) {
    if (elements[i].shadowRoot) {
      injectSelectionStyle(elements[i].shadowRoot);
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", enableTextSelectionCSS);
}
enableTextSelectionCSS();

// -------------------------------------------------------------
// 2. UNBLOCK INLINE EVENT HANDLERS (ONCOPY, ONPASTE, ONCONTEXTMENU)
// -------------------------------------------------------------
function unblockInlineHandlers() {
  if (!isEnabled) return;
  try {
    enableTextSelectionCSS();
    document.oncopy = null;
    document.oncut = null;
    document.onpaste = null;
    document.oncontextmenu = null;
    document.onselectstart = null;
    document.ondragstart = null;
    window.oncopy = null;
    window.oncut = null;
    window.onpaste = null;
    window.oncontextmenu = null;
    window.onselectstart = null;
    window.ondragstart = null;
  } catch (e) {}
}

unblockInlineHandlers();
setInterval(unblockInlineHandlers, 1500);

if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
  chrome.storage.local.get({ yuviMasterEnabled: true }, (res) => {
    isEnabled = res.yuviMasterEnabled !== false;
    enableTextSelectionCSS();
    if (isEnabled) unblockInlineHandlers();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.yuviMasterEnabled) {
      isEnabled = changes.yuviMasterEnabled.newValue !== false;
      enableTextSelectionCSS();
      if (isEnabled) unblockInlineHandlers();
    }
  });
}

if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.action === "forceUnlock") {
      isEnabled = true;
      unblockInlineHandlers();
      sendResponse({ ok: true });
    }
  });
}

// -------------------------------------------------------------
// 3. COPY, CUT, CONTEXTMENU & SELECTSTART UNBLOCKERS (WINDOW CAPTURE)
// -------------------------------------------------------------
function saveActiveSelection() {
  const selection = window.getSelection ? window.getSelection().toString() : "";
  if (selection) {
    storedText = selection;
  }
  return selection;
}

window.addEventListener("copy", (e) => {
  if (!isEnabled) return;
  saveActiveSelection();
  e.stopPropagation();
}, true);

window.addEventListener("cut", (e) => {
  if (!isEnabled) return;
  saveActiveSelection();
  e.stopPropagation();
}, true);

window.addEventListener("contextmenu", (e) => {
  if (!isEnabled) return;
  e.stopPropagation();
}, true);

window.addEventListener("selectstart", (e) => {
  if (!isEnabled) return;
  e.stopPropagation();
}, true);

window.addEventListener("dragstart", (e) => {
  if (!isEnabled) return;
  e.stopPropagation();
}, true);

// -------------------------------------------------------------
// 4. SMART PASTE ENGINE (CTRL+V / CMD+V OVERRIDE & INJECTION)
// -------------------------------------------------------------
window.addEventListener("keydown", async (e) => {
  if (!isEnabled) return;
  const key = e.key ? e.key.toLowerCase() : "";
  const isCtrlOrCmd = e.ctrlKey || e.metaKey;

  // Unblock Copy & Cut key combinations
  if (isCtrlOrCmd && (key === "c" || key === "x")) {
    e.stopPropagation();
    saveActiveSelection();
    return;
  }

  // Force Paste execution on Ctrl+V / Cmd+V
  if (isCtrlOrCmd && key === "v") {
    e.preventDefault();
    e.stopPropagation();

    let text = storedText;

    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText) text = clipText;
    } catch (err) {
      console.log("Clipboard API read blocked, using stored memory buffer");
    }

    insertTextSmart(text);
  }
}, true);

// -------------------------------------------------------------
// 5. UNIVERSAL DOM TEXT INSERTER (REACTIVE FORM COMPATIBLE)
// -------------------------------------------------------------
function insertTextSmart(text) {
  if (!text) return;

  const el = document.activeElement;
  if (!el) return;

  // Standard INPUT / TEXTAREA
  if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;

    el.value =
      el.value.substring(0, start) +
      text +
      el.value.substring(end);

    el.selectionStart = el.selectionEnd = start + text.length;

    // Dispatch native reactive events for React/Vue/Angular/Svelte
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }

  // ContentEditable elements (Rich Text Editors)
  if (el.isContentEditable) {
    document.execCommand("insertText", false, text);
    return;
  }

  // Fallback focus & execCommand
  el.focus();
  document.execCommand("insertText", false, text);
}