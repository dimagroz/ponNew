// Log off (session side only. Sync snapshot stays in sync-logoff.js.)


async function logOffFromPopup() {
  await closeView();
  await syncAtLogoff();
  await cleanup();
  await debugSession();

  return true;
}

async function debugSession() {
  await readDebugSessions();
  await clearDebugSessions();
}

async function closeView() {
  closeOpenPopups();
  await closePrivateWindowIfNeeded();
}

async function cleanup() {
  await closeContentScript();
  await setActionPopupFromPassword();
  await sessionStore("clear");
}

function closeOpenPopups() {
  chrome.runtime.sendMessage({ type: CLOSE_POPUPS }, () => {
    void chrome.runtime.lastError;
  });
}

async function closePrivateWindowIfNeeded() {
  const settings = await getSettings("logoff");
  if (settings.closePrivate) {
    if (settings.oneWindow) await closeTrackedPrivateWindow();
    else await closeAllPrivateWindows();
  }
}

async function closeTrackedPrivateWindow() {
  const windowId = await getPrivateOwnedWindowId();
  if (typeof windowId === "number") await removePrivateWindow(windowId);
}

async function closeAllPrivateWindows() {
  const windows = await chrome.windows.getAll();
  for (let index = 0; index < windows.length; index++) {
    if (windows[index].incognito) await removePrivateWindow(windows[index].id);
  }
}

async function removePrivateWindow(windowId) {
  try {
    await chrome.windows.remove(windowId);
  } catch (_error) {
    // The window is already gone.
  }
}
