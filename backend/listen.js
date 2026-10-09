//reviewed

importScripts("load.js");

const serviceWorkerStartedAt = Date.now();
//this handles back end messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleBackendMessage(message, sender).then((result) => {
    sendResponse(result);
  });
  // Keeps the reply open until the backend finishes.
  return true;
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === "password-popup") {
    //void ensureUnlockHash(); //will check this
    port.onDisconnect.addListener(() => {
      void clearUnlockHash();
    });
  }
});

chrome.windows.onRemoved.addListener(async (windowId) => {
  const owned = await getPrivateWindowId();
  //if (owned === windowId) { if browser not cut short
  const windows = await chrome.windows.getAll();
  if (owned === windowId && windows.length > 0) {
    //await setPrivateWindowId(null);
    await logOffFromPopup();
  }
  /**
   * if browser not cut short 
  else{
    const windows = await chrome.windows.getAll();
    if (windows.length === 0 && await isLoggedOn())
      await logOffFromPopup();
  }
  **/
});

//for tabs links redirect--------------
chrome.webNavigation.onBeforeNavigate.addListener(noteNavStart);
chrome.webNavigation.onCommitted.addListener(noteNavCommit);
chrome.tabs.onRemoved.addListener(forgetNavTab);
//-------------------

chrome.idle.setDetectionInterval(60);


chrome.idle.onStateChanged.addListener(async (idleState) => {
  if (idleState === "idle") {
    //closeOpenPopups();
  }
  else if (idleState === "locked" && Date.now() - serviceWorkerStartedAt >= 2000) {
    if (await isLoggedOn()) await logOffFromPopup();
    //else closeOpenPopups();
  }
});
