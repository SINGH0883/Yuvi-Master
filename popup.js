// Yuvi Master - Universal Copy & Paste Enabler Popup

document.addEventListener("DOMContentLoaded", () => {
  detectCurrentTabDomain();
  initMasterToggle();
});

function detectCurrentTabDomain() {
  const domainEl = document.getElementById("currentDomain");
  if (!domainEl) return;

  if (typeof chrome === "undefined" || !chrome.tabs || !chrome.tabs.query) {
    domainEl.textContent = "All Web Pages";
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs && tabs[0] && tabs[0].url) {
      try {
        const urlObj = new URL(tabs[0].url);
        if (urlObj.protocol.startsWith("http")) {
          const host = urlObj.hostname.replace(/^www\./, "");
          domainEl.textContent = host;
          domainEl.title = host;
          return;
        }
      } catch (e) {}
    }
    domainEl.textContent = "All Web Pages";
    domainEl.title = "All Web Pages";
  });
}

function updateStatusUI(enabled) {
  const badge = document.getElementById("statusBadge");
  const statusText = document.getElementById("statusText");
  if (!badge || !statusText) return;

  if (enabled) {
    badge.classList.remove("paused");
    statusText.textContent = "Unlocked";
  } else {
    badge.classList.add("paused");
    statusText.textContent = "Paused";
  }
}

function initMasterToggle() {
  const toggle = document.getElementById("masterToggle");
  if (!toggle) return;

  if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local) {
    updateStatusUI(true);
    return;
  }

  chrome.storage.local.get({ yuviMasterEnabled: true }, (res) => {
    const enabled = res.yuviMasterEnabled !== false;
    toggle.checked = enabled;
    updateStatusUI(enabled);
  });

  toggle.addEventListener("change", () => {
    const enabled = toggle.checked;
    chrome.storage.local.set({ yuviMasterEnabled: enabled });
    updateStatusUI(enabled);
  });
}
