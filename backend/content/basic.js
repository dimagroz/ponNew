// Shared content-script helpers. Feature files live in this folder.


async function closeContentScript() {
  const windowId = await getPrivateOwnedWindowId();
  if (typeof windowId !== "number") return;
  notifyContentScripts({ type: SKIP_STATE_CHANGED });
}

function notifyContentScripts(message) {
  chrome.tabs.query({}, (tabs) => {
    for (const tab of tabs) {
      if (typeof tab.id !== "number") continue;
      chrome.tabs.sendMessage(tab.id, message, () => {
        void chrome.runtime.lastError;
      });
    }
  });
}
