// Yuvi Master - Background Update Notifier (GitHub Releases)

const GITHUB_LATEST_RELEASE_API =
  "https://api.github.com/repos/SINGH0883/Yuvi-Master/releases/latest";
const DEFAULT_RELEASE_URL =
  "https://github.com/SINGH0883/Yuvi-Master/releases/latest";

function compareVersions(latest, current) {
  const a = String(latest || "").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const b = String(current || "").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const numA = a[i] || 0;
    const numB = b[i] || 0;
    if (numA > numB) return 1;
    if (numA < numB) return -1;
  }
  return 0;
}

async function checkForUpdates() {
  try {
    const response = await fetch(GITHUB_LATEST_RELEASE_API, {
      headers: { Accept: "application/vnd.github+json" },
      cache: "no-store"
    });
    if (!response.ok) return null;

    const data = await response.json();
    const latestTag = data.tag_name || "";
    const currentVersion = chrome.runtime.getManifest().version;
    const hasUpdate = compareVersions(latestTag, currentVersion) > 0;

    const updateInfo = {
      hasUpdate,
      latestVersion: latestTag.replace(/^v/i, ""),
      releaseUrl: data.html_url || DEFAULT_RELEASE_URL,
      checkedAt: Date.now()
    };

    await chrome.storage.local.set({ updateInfo });

    if (hasUpdate) {
      await chrome.action.setBadgeText({ text: "NEW" });
      await chrome.action.setBadgeBackgroundColor({ color: "#10b981" });
    } else {
      await chrome.action.setBadgeText({ text: "" });
    }

    return updateInfo;
  } catch (e) {
    return null;
  }
}

chrome.runtime.onInstalled.addListener(() => {
  checkForUpdates();
});

chrome.runtime.onStartup.addListener(() => {
  checkForUpdates();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.action === "checkUpdate") {
    checkForUpdates().then((info) => sendResponse(info));
    return true;
  }
});
