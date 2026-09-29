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
  const settings = await getSettings("automatic");
  if (!settings.closePrivate) return;

  const windowId = await getPrivateOwnedWindowId();
  if (typeof windowId !== "number") return;

  try {
    const win = await chrome.windows.get(windowId);
    if (!win?.incognito) return;
    await chrome.windows.remove(windowId);
  } catch (_error) {
    // The tracked window is already gone.
  }
}
