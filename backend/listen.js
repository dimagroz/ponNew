//will review later

importScripts("load.js");

const serviceWorkerStartedAt = Date.now();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleBackendMessage(message, sender).then((result) => {
    sendResponse(result ?? undefined);
  });
  return true;
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "password-popup") return;
  //void ensureUnlockHash(); //will check this
  port.onDisconnect.addListener(() => {
    void clearUnlockHash();
  });
});

chrome.windows.onRemoved.addListener(async (windowId) => {
  const owned = await getPrivateWindowId();
  if (owned !== windowId) return;
  await setPrivateWindowId(null);
  await logOffFromPopup();
});

chrome.webNavigation.onBeforeNavigate.addListener(noteNavStart);
chrome.webNavigation.onCommitted.addListener(noteNavCommit);
chrome.tabs.onRemoved.addListener(forgetNavTab);

chrome.idle.setDetectionInterval(60);

chrome.idle.onStateChanged.addListener(async (idleState) => {
  if (idleState === "idle") {
    closeOpenPopups();
    return;
  }

  if (idleState !== "locked") return;
  if (Date.now() - serviceWorkerStartedAt < 8000) return;
  if (!(await isLoggedOn())) {
    closeOpenPopups();
    return;
  }

  await logOffFromPopup();
});
