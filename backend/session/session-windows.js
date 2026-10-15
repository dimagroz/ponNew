// Chrome windows and tabs.
//need to review this(later)

// Tabs

function getActiveTabUrl() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      void chrome.runtime.lastError;
      resolve(tabs?.[0]?.url ?? "");
    });
  });
}

async function getTrackedWindowTabs() {
  const windowId = await getTabWindowId();
  if (typeof windowId !== "number") return [];

  const tabs = await chrome.tabs.query({ windowId });
  return (tabs ?? []).map((tab) => ({
    id: tab.id,
    url: tab.url ?? "",
    windowId: tab.windowId,
    index: tab.index,
    active: tab.active,
    lastAccessed: tab.lastAccessed ?? 0,
  }));
}

async function openUrlsFromExtension(urls) {
  const list = (urls ?? []).map((url) => makeURLfromID(url)).filter(Boolean);
  if (list.length === 0) return { opened: 0 };

  const settings = await getSettings("automatic");
  if (settings.autoPrivate && !(await getPrivateOwnedWindowId())) {
    return withPrivateWindowLock(async () => {
      const existing = await getPrivateOwnedWindowId();
      if (existing) return openUrlsInWindow(list, existing);
      const win = await createOwnedPrivateWindow(list);
      return { opened: list.length, windowId: win?.id ?? null };
    });
  }

  return openUrlsInWindow(list, await getTabWindowId());
}

async function focusTabByUrl(url) {
  const id = storedIdForUrl(url);
  const windowId = await getTabWindowId();
  if (typeof windowId !== "number") return { focused: false };

  const tabs = await chrome.tabs.query({ windowId });
  let match = null;
  for (let index = 0; index < tabs.length; index++) {
    const tabUrl = tabs[index].url;
    if (tabUrl && storedIdForUrl(tabUrl) === id) match = tabs[index];
  }
  if (match) {
    await chrome.tabs.update(match.id, { active: true });
    if (windowId !== (await getFocusedWindowId())) {
      await chrome.windows.update(windowId, { focused: true });
    }
    return { focused: true };
  }
  return { focused: false };
}

async function closeWindowByUrl(url, setHome) {
  const id = storedIdForUrl(url);
  const windowId = await getTabWindowId();
  if (typeof windowId !== "number") return false;

  const tabs = await chrome.tabs.query({ windowId });
  const ids = [];
  for (let index = 0; index < tabs.length; index++) {
    const tabUrl = tabs[index].url;
    if (tabUrl && storedIdForUrl(tabUrl) === id) ids.push(tabs[index].id);
  }

  if (!ids.length) return false;
  if (setHome) {
    for (let index = 0; index < ids.length; index++) {
      await chrome.tabs.update(ids[index], { url: "chrome://newtab/" });
    }
  } else {
    await chrome.tabs.remove(ids);
  }
  return true;
}

async function openUrlsInWindow(list, windowId) {
  for (let index = 0; index < list.length; index += 1) {
    const createInfo = { url: list[index], active: index === 0 };
    if (typeof windowId === "number") createInfo.windowId = windowId;
    await chrome.tabs.create(createInfo);
  }

  if (typeof windowId === "number" && windowId !== (await getFocusedWindowId())) {
    await chrome.windows.update(windowId, { focused: true });
  }

  return { opened: list.length, windowId };
}

// Private window

async function getPrivateWindowState() {
  const windowId = await getPrivateOwnedWindowId();
  const focused = await getFocusedWindowId();
  return {
    exists: Boolean(windowId),
    isCurrent: Boolean(windowId && windowId === focused),
    windowId,
  };
}

async function openOrFocusPrivateWindow() {
  return withPrivateWindowLock(async () => {
    const existing = await getPrivateOwnedWindowId();

    if (existing) {
      if (existing === (await getFocusedWindowId())) {
        return { exists: true, isCurrent: true, windowId: existing };
      }
      await chrome.windows.update(existing, { focused: true });
      return { exists: true, isCurrent: false, windowId: existing };
    }

    const win = await createOwnedPrivateWindow();
    return { exists: true, isCurrent: false, windowId: win?.id ?? null };
  });
}

// Helper functions

let privateWindowLock = Promise.resolve();

function withPrivateWindowLock(work) {
  const run = privateWindowLock.then(work, work);
  privateWindowLock = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function createOwnedPrivateWindow(urls = []) {
  const createInfo = {
    incognito: true,
    focused: true,
    state: "maximized",
  };

  if (urls.length === 1) createInfo.url = urls[0];
  else if (urls.length > 1) createInfo.url = urls;

  const win = await chrome.windows.create(createInfo);
  if (typeof win?.id !== "number") {
    return null;
  }

  await setPrivateWindowId(win.id);
  return win;
}
