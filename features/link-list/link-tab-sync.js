import "./link-list.js";
import "./link-records.js";

const SHOW_TABS_QUERY = "ponnew-show-tabs-query";
const SHOW_TABS_QUERY_RESULT = "ponnew-show-tabs-query-result";
const LINK_TAB_SYNC_DEBUG = true;

initLinkTabSync();

function initLinkTabSync() {
  if (!window.LinkListFeature) {
    return;
  }

  LinkListFeature.syncOpenTabState = syncOpenTabState;
  LinkListFeature.normalizeLinkForCompare = normalizeLinkForCompare;

  if (window.parent !== window) {
    window.addEventListener("message", (event) => {
      if (event.data?.type === "ponnew-request-tab-sync") {
        syncOpenTabState();
      }
    });
  }

  if (chrome?.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((message) => {
      if (message?.type !== REFRESH_OPEN_LINK) return;
      refreshOneOpenLink(message.oldUrl, message.newUrl);
    });
  }
}

function logDebug(...args) {
  if (!LINK_TAB_SYNC_DEBUG) {
    return;
  }

  console.log("[LinkTabSync]", ...args);
}

function normalizeLinkForCompare(url) {
  if (typeof makeIDfromURL === "function") {
    return makeIDfromURL(url);
  }
  return stripLinkForCompare(url);
}

function stripLinkForCompare(url) {
  let value = String(url ?? "").trim();
  if (!value) {
    return "";
  }

  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
  value = value.replace(/^www\./i, "");
  value = value.split("#")[0];
  value = value.replace(/\/+$/, "");

  return value.toLowerCase();
}

function urlsMatch(linkUrl, tabUrl) {
  const linkKey = normalizeLinkForCompare(linkUrl);
  const tabKey = normalizeLinkForCompare(tabUrl);

  if (!linkKey || !tabKey) {
    return false;
  }

  if (linkKey === tabKey) {
    return true;
  }

  return false;
}

function syncOpenTabState() {
  const linkItems = document.querySelectorAll(".link-item");
  if (linkItems.length === 0) {
    logDebug("sync skipped — no link rows in DOM yet");
    return;
  }

  queryBrowserTabs((browserTabs, source) => {
    logDebug("tab query source", source);
    applyOpenTabState(linkItems, browserTabs);
  });
}

function applyOpenTabState(linkItems, browserTabs) {
  const displayedLinks = Array.from(linkItems).map((linkItem) => ({
    raw: linkItem.linkItemData.url,
    stripped: normalizeLinkForCompare(linkItem.linkItemData.url),
  }));

  const httpTabs = browserTabs.filter((tab) => tab.url && /^https?:\/\//i.test(tab.url));
  const openTabEntries = httpTabs.map((tab) => ({
    id: tab.id,
    raw: tab.url,
    stripped: normalizeLinkForCompare(tab.url),
  }));

  logDebug("displayed links", displayedLinks);
  logDebug("open http(s) tabs", openTabEntries);

  const urlToOpenTabs = new Map();
  const matchLog = [];

  httpTabs.forEach((tab) => {
    linkItems.forEach((linkItem) => {
      const linkUrl = linkItem.linkItemData.url;
      if (!urlsMatch(linkUrl, tab.url)) {
        return;
      }

      const matchKey = normalizeLinkForCompare(linkUrl);
      if (!urlToOpenTabs.has(matchKey)) {
        urlToOpenTabs.set(matchKey, []);
      }

      urlToOpenTabs.get(matchKey).push({
        id: tab.id,
        windowId: tab.windowId,
        index: tab.index,
        lastAccessed: tab.lastAccessed ?? 0,
      });

      matchLog.push({
        linkRaw: linkUrl,
        linkStripped: matchKey,
        tabRaw: tab.url,
        tabStripped: normalizeLinkForCompare(tab.url),
        tabId: tab.id,
      });
    });
  });

  logDebug("matches", matchLog.length ? matchLog : "(none)");

  let droppedSelection = false;

  linkItems.forEach((linkItem) => {
    const matchKey = normalizeLinkForCompare(linkItem.linkItemData.url);
    const openTabs = urlToOpenTabs.get(matchKey) ?? [];

    linkItem.linkItemData.openTabs = openTabs;
    linkItem.linkItemData.openTabIds = openTabs.map((tab) => tab.id);
    const isOpen = openTabs.length > 0;
    linkItem.classList.toggle("is-open", isOpen);

    if (isOpen && linkItem.classList.contains("is-selected")) {
      linkItem.classList.remove("is-selected");
      droppedSelection = true;
    }
  });

  if (droppedSelection) {
    LinkListFeature.notifySelectionChange?.();
  }

  logDebug(
    "rows marked open",
    Array.from(linkItems)
      .filter((linkItem) => linkItem.classList.contains("is-open"))
      .map((linkItem) => linkItem.linkItemData.url)
  );
}

function refreshOneOpenLink(oldUrl, newUrl) {
  const oldKey = normalizeLinkForCompare(oldUrl);
  const nextUrl = typeof makeURLfromID === "function" ? makeURLfromID(newUrl) : newUrl;
  if (!oldKey || !nextUrl) return;

  const linkItem = Array.from(document.querySelectorAll(".link-item")).find((item) => {
    return normalizeLinkForCompare(item.linkItemData?.url) === oldKey;
  });
  if (!linkItem) return;

  linkItem.linkItemData.url = nextUrl;
  queryBrowserTabs((browserTabs) => {
    const httpTabs = browserTabs.filter((tab) => tab.url && /^https?:\/\//i.test(tab.url));
    const isOpen = httpTabs.some((tab) => urlsMatch(nextUrl, tab.url));
    linkItem.classList.toggle("is-open", isOpen);
  });
}

function queryBrowserTabs(callback) {
  queryBrowserTabsFromParent((parentTabs, parentOk) => {
    if (parentOk) {
      callback(parentTabs, "parent-frame");
      return;
    }

    queryBrowserTabsFromBackground((backgroundTabs, backgroundOk) => {
      if (backgroundOk) {
        callback(backgroundTabs, "background");
        return;
      }

      queryBrowserTabsLocally((localTabs) => {
        callback(localTabs, "local");
      });
    });
  });
}

function queryBrowserTabsFromParent(callback) {
  if (window.parent === window) {
    callback([], false);
    return;
  }

  const requestId = `tabs-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  let settled = false;

  function finish(tabs, ok) {
    if (settled) {
      return;
    }

    settled = true;
    window.removeEventListener("message", handleParentResponse);
    callback(tabs, ok);
  }

  function handleParentResponse(event) {
    if (event.data?.type !== SHOW_TABS_QUERY_RESULT) {
      return;
    }

    if (event.data.requestId !== requestId) {
      return;
    }

    finish(event.data.tabs ?? [], true);
  }

  window.addEventListener("message", handleParentResponse);
  window.parent.postMessage(
    {
      type: SHOW_TABS_QUERY,
      requestId,
    },
    "*"
  );

  window.setTimeout(() => {
    logDebug("parent frame tab query timed out");
    finish([], false);
  }, 750);
}

function queryBrowserTabsFromBackground(callback) {
  if (!chrome?.runtime?.sendMessage) {
    callback([], false);
    return;
  }

  const send = (windowId) => {
    chrome.runtime.sendMessage({ type: GET_OPEN_TABS, windowId }, (response) => {
      if (chrome.runtime.lastError) {
        logDebug("background message error", chrome.runtime.lastError.message);
        callback([], false);
        return;
      }

      if (!response?.ok) {
        logDebug("background tabs query failed", response?.error ?? "unknown error");
        callback([], false);
        return;
      }

      callback(response.data ?? [], true);
    });
  };

  if (window.LinkRecords) {
    LinkRecords.getCurrentWindowId().then(send);
    return;
  }

  send(null);
}

function queryBrowserTabsLocally(callback) {
  if (typeof chrome === "undefined" || !chrome.tabs?.query) {
    callback([]);
    return;
  }

  chrome.tabs.query({ currentWindow: true }, (tabs) => {
    if (chrome.runtime.lastError) {
      logDebug("local tabs query error", chrome.runtime.lastError.message);
      callback([]);
      return;
    }

    callback(
      (tabs ?? []).map((tab) => ({
        id: tab.id,
        url: tab.url ?? "",
        windowId: tab.windowId,
        index: tab.index,
        lastAccessed: tab.lastAccessed ?? 0,
      }))
    );
  });
}

function focusOpenTabs(openTabs) {
  if (!openTabs?.length || !chrome.tabs?.update) {
    return;
  }

  const targetTab = [...openTabs].sort((a, b) => b.lastAccessed - a.lastAccessed)[0];

  chrome.tabs.update(targetTab.id, { active: true }, () => {
    if (chrome.windows?.update) {
      chrome.windows.update(targetTab.windowId, { focused: true });
    }
  });
}

function closeOpenTabs(openTabIds) {
  if (!openTabIds?.length || !chrome.tabs?.remove) {
    return;
  }

  chrome.tabs.remove(openTabIds, () => {
    syncOpenTabState();
  });
}

const LinkTabSync = {
  syncOpenTabState,
  normalizeLinkForCompare,
  stripLinkForCompare,
  focusOpenTabs,
  closeOpenTabs,
};

window.LinkTabSync = LinkTabSync;
