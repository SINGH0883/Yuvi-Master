// Yuvi Master - Universal Copy & Paste Enabler Popup

document.addEventListener("DOMContentLoaded", () => {
  detectCurrentTabDomain();
  initMasterToggle();
  initUpdateNotifier();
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

function renderUpdateBanner(info) {
  const banner = document.getElementById("updateBanner");
  const textEl = document.getElementById("updateText");
  const btn = document.getElementById("updateDownloadBtn");
  if (!banner || !textEl || !btn) return;

  if (info && info.hasUpdate && info.latestVersion) {
    textEl.textContent = `New version v${info.latestVersion} available`;
    banner.classList.add("visible");
    btn.onclick = () => {
      if (typeof chrome !== "undefined" && chrome.tabs && chrome.tabs.create) {
        chrome.tabs.create({ url: info.releaseUrl });
      }
    };
  } else {
    banner.classList.remove("visible");
  }
}

function initUpdateNotifier() {
  if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local) return;

  chrome.storage.local.get({ updateInfo: null }, (res) => {
    if (res.updateInfo) {
      renderUpdateBanner(res.updateInfo);
    }

    const lastChecked = res.updateInfo && res.updateInfo.checkedAt ? res.updateInfo.checkedAt : 0;
    const oneHour = 60 * 60 * 1000;
    if (Date.now() - lastChecked > oneHour && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({ action: "checkUpdate" }, (freshInfo) => {
        void chrome.runtime.lastError;
        if (freshInfo) renderUpdateBanner(freshInfo);
      });
    }
  });
}
