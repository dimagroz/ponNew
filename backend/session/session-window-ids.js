// The private window is the only saved window id.
// Open and search tabs there. With no private window, use the focused window.


async function getPrivateWindowId() {
  return await storage("get", PRIVATE_WINDOW_KEY);
}

async function setPrivateWindowId(windowId) {
  await storage("set", PRIVATE_WINDOW_KEY, windowId);
}

async function getPrivateOwnedWindowId() {
  const windowId = await getPrivateWindowId();
  //if (typeof windowId !== "number") return null;

  try {
    const win = await chrome.windows.get(windowId);
    if (win?.incognito) return windowId;
  } catch (_error) {
    // The window this extension opened is gone.
  }
  await setPrivateWindowId(null);
  return null;
}

async function getFocusedWindowId() {
  const win = await chrome.windows.getLastFocused();
  return win.id;
}

async function getTabWindowId() {
  const privateId = await getPrivateOwnedWindowId();
  if (privateId) return privateId; //removed the is num check
  return getFocusedWindowId();
}
