import "../../../features/link-list/link-records.js";
import "../../../features/ui-state/frame-swap.js";
import "../../../features/ui-state/ui-state.js";

const SHOW_VIEW_TO_FILE = {
  show_all: "../../other-tabs/show-all/show-all.html",
  choose: "../../other-tabs/choose/choose.html",
};

const OPEN_TO_SHOW_VIEW = {
  showAll: "show_all",
  choose: "choose",
};

const SHOW_VIEW_TO_OPEN = {
  show_all: "showAll",
  choose: "choose",
};

const SHOW_OPEN_MODE = "ponnew-show-open-mode";
const SHOW_LINK_SELECTION = "ponnew-show-link-selection";
const SHOW_OPEN_SELECTED = "ponnew-show-open-selected";
const SHOW_TABS_QUERY = "ponnew-show-tabs-query";
const SHOW_TABS_QUERY_RESULT = "ponnew-show-tabs-query-result";

const SHOW_SORT = "ponnew-show-sort";

let showViewFrame = document.getElementById("show-view-frame");
let incomingShowFrame = null;
let showShellReady = false;
const showSubButtons = document.querySelectorAll(".show-sub-btn");
const multiSelectToggle = document.getElementById("multi-select-toggle");
const openSelectedButton = document.getElementById("open-selected-btn");
const showSortButton = document.getElementById("show-sort-btn");
const showSortMenu = document.getElementById("show-sort-menu");
const showSortOptions = document.querySelectorAll(".show-sort-menu__option");

let tabState = {};

Object.defineProperty(window, "tabState", {
  get() {
    return tabState;
  },
});

let activeShowView = "show_all";
let multiSelectEnabled = false;
let activeSortMode = "rating";
let sortMenuOpen = false;

window.UiState?.holdReveal();
window.setTimeout(markShowShellReady, 4000);
window.setTimeout(() => {
  getActiveShowFrame()?.classList.add("is-ready");
}, 4000);
init();

function init() {
  window.UiState?.onSaveClose(onCloseSaveState);
  initShowSubNavigation();
  initSortMenu();
  initOpenControls();
  initShowFrameMessaging();
  initTabQueryBridge();
  restoreShowView();
}

function frameHasUrl(frameWindow, url) {
  if (!url) return false;
  const items = frameWindow.document?.querySelectorAll(".link-item") ?? [];
  return Array.from(items).some((item) => item.linkItemData?.url === url);
}

function onOpenSaveState() {
  tabState = window.parent?.saveState?.show ?? {};
  activeShowView = OPEN_TO_SHOW_VIEW[tabState.open] || "show_all";
  setActiveShowButton(activeShowView);
  showView(activeShowView);
}

async function onCloseSaveState() {
  const frameWindow = getActiveShowFrame()?.contentWindow;
  const state = await window.UiState?.requestChildSave(frameWindow);
  const openKey = SHOW_VIEW_TO_OPEN[activeShowView];
  if (state && openKey) tabState[openKey] = state;

  const listIsOpen = activeShowView === "show_all" || Boolean(state?.showchecked);
  if (listIsOpen && frameWindow?.LinkListFeature?.getExpandedUrl) {
    const expandedUrl = frameWindow.LinkListFeature.getExpandedUrl();
    if (expandedUrl || activeShowView === "show_all" || frameHasUrl(frameWindow, tabState.expandedUrl)) {
      tabState.expandedUrl = expandedUrl;
    }
  }

  return tabState;
}

async function restoreShowView() {
  onOpenSaveState();
  markShowShellReady();

  updateSortMenuSelection();
  const resolvedSort = await resolveSortMode();
  if (resolvedSort !== activeSortMode) {
    activeSortMode = resolvedSort;
    updateSortMenuSelection();
    getActiveShowFrame()?.contentWindow?.postMessage(
      {
        type: SHOW_SORT,
        sortMode: activeSortMode,
      },
      "*"
    );
  }
}

async function resolveSortMode() {
  if (!window.LinkRecords) {
    return "rating";
  }

  const response = await LinkRecords.send({ type: LinkRecords.GET_USER_SETTINGS });
  return response?.ok && response.data?.sortMode === "newest" ? "newest" : "rating";
}

function initTabQueryBridge() {
  if (typeof chrome !== "undefined" && chrome.tabs) {
    chrome.tabs.onUpdated.addListener(handleBrowserTabChange);
    chrome.tabs.onRemoved.addListener(requestChildTabSync);
    chrome.tabs.onCreated.addListener(requestChildTabSync);
  }

  wakeServiceWorker();
}

function handleBrowserTabChange(_tabId, changeInfo) {
  if (changeInfo.url || changeInfo.status === "complete") {
    requestChildTabSync();
  }
}

function requestChildTabSync() {
  const frameWindow = getActiveShowFrame()?.contentWindow;
  if (!frameWindow) {
    return;
  }

  frameWindow.postMessage({ type: "ponnew-request-tab-sync" }, "*");
}

function wakeServiceWorker() {
  if (!chrome?.runtime?.sendMessage) {
    return;
  }

  chrome.runtime.sendMessage({ type: GET_OPEN_TABS }, () => {
    void chrome.runtime.lastError;
  });
}

function initShowSubNavigation() {
  showSubButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      const viewId = button.dataset.showView;

      if (viewId === activeShowView) {
        scrollShowViewToTop();
        return;
      }

      await flushEditInShowFrame();
      await onCloseSaveState();
      tabState.open = SHOW_VIEW_TO_OPEN[viewId];
      showView(viewId);
    });
  });
}

function initSortMenu() {
  updateSortMenuSelection();

  showSortButton.addEventListener("click", (event) => {
    event.stopPropagation();
    setSortMenuOpen(!sortMenuOpen);
  });

  showSortOptions.forEach((option) => {
    option.addEventListener("click", () => {
      const nextMode = option.dataset.sort === "newest" ? "newest" : "rating";
      setSortMenuOpen(false);

      if (nextMode === activeSortMode) {
        return;
      }

      activeSortMode = nextMode;
      updateSortMenuSelection();
      persistSortMode(nextMode);
      sendSortModeToFrame();
    });
  });

  document.addEventListener("click", () => {
    setSortMenuOpen(false);
  });
}

function updateSortMenuSelection() {
  showSortOptions.forEach((option) => {
    const isSelected = option.dataset.sort === activeSortMode;
    option.classList.toggle("is-selected", isSelected);
    option.setAttribute("aria-checked", String(isSelected));
  });
}

function setSortMenuOpen(isOpen) {
  sortMenuOpen = isOpen;
  showSortMenu.hidden = !isOpen;
  showSortButton.classList.toggle("is-open", isOpen);
  showSortButton.setAttribute("aria-expanded", String(isOpen));

  if (isOpen) {
    updateSortMenuSelection();
  }
}

function persistSortMode(nextMode) {
  if (window.LinkRecords) {
    LinkRecords.send({
      type: LinkRecords.SET_USER_SETTING,
      key: "sortMode",
      value: nextMode,
    });
  }
}

function sendSortModeToFrame() {
  const frameWindow = getActiveShowFrame()?.contentWindow;
  if (!frameWindow) {
    return;
  }

  frameWindow.postMessage(
    {
      type: SHOW_SORT,
      sortMode: activeSortMode,
    },
    "*"
  );
}

function initOpenControls() {
  multiSelectToggle.addEventListener("click", () => {
    setMultiSelectEnabled(!multiSelectEnabled);
  });

  openSelectedButton.addEventListener("click", () => {
    sendOpenSelectedToFrame();
  });
}

function setMultiSelectEnabled(enabled) {
  multiSelectEnabled = enabled;
  multiSelectToggle.classList.toggle("is-on", multiSelectEnabled);
  multiSelectToggle.setAttribute("aria-pressed", String(multiSelectEnabled));

  if (!multiSelectEnabled) {
    updateOpenSelectedButton(0);
  }

  sendOpenModeToFrame();
}

function initShowFrameMessaging() {
  window.addEventListener("message", (event) => {
    if (!isFromShowFrame(event.source)) {
      return;
    }

    if (event.data?.type === PAGE_READY) {
      getActiveShowFrame()?.classList.add("is-ready");
      return;
    }

    if (event.data?.type === SHOW_LINK_SELECTION) {
      updateOpenSelectedButton(event.data.count ?? 0);
      return;
    }

    if (event.data?.type === SHOW_TABS_QUERY) {
      queryTabsForFrame(event.source, event.data.requestId);
    }
  });
}

function queryTabsForFrame(frameWindow, requestId) {
  const reply = (tabs) => {
    frameWindow.postMessage(
      {
        type: SHOW_TABS_QUERY_RESULT,
        requestId,
        tabs,
      },
      "*"
    );
  };

  if (!chrome?.runtime?.sendMessage) {
    reply([]);
    return;
  }

  const sendQuery = (windowId) => {
    chrome.runtime.sendMessage({ type: GET_OPEN_TABS, windowId }, (response) => {
      void chrome.runtime.lastError;
      reply(response?.ok ? response.data ?? [] : []);
    });
  };

  if (!chrome.windows?.getCurrent) {
    sendQuery(null);
    return;
  }

  chrome.windows.getCurrent((win) => {
    void chrome.runtime.lastError;
    sendQuery(typeof win?.id === "number" ? win.id : null);
  });
}

function sendOpenModeToFrame() {
  const frameWindow = getActiveShowFrame()?.contentWindow;
  if (!frameWindow) {
    return;
  }

  frameWindow.postMessage(
    {
      type: SHOW_OPEN_MODE,
      multiSelect: multiSelectEnabled,
    },
    "*"
  );
}

function sendOpenSelectedToFrame() {
  const frameWindow = showViewFrame?.contentWindow;
  if (!frameWindow) {
    return;
  }

  frameWindow.postMessage({ type: SHOW_OPEN_SELECTED }, "*");
}

function updateOpenSelectedButton(count) {
  if (!multiSelectEnabled || count < 1) {
    openSelectedButton.hidden = true;
    return;
  }

  openSelectedButton.hidden = false;
  openSelectedButton.textContent = count === 1 ? "Open 1 link" : `Open ${count} links`;
}

function showView(viewId) {
  const viewFilePath = SHOW_VIEW_TO_FILE[viewId];
  if (!viewFilePath) {
    return;
  }

  activeShowView = viewId;
  setActiveShowButton(viewId);
  setShowViewSrc(viewFilePath);
}

function setShowViewSrc(src) {
  if (incomingShowFrame && incomingShowFrame !== showViewFrame) {
    incomingShowFrame.abortSwap?.();
    incomingShowFrame.remove();
    incomingShowFrame = null;
  }

  const nextFrame = swapIframeSrc(showViewFrame, src, {
    onLoad(frame) {
      frame.contentWindow?.postMessage(
        {
          type: SHOW_OPEN_MODE,
          multiSelect: multiSelectEnabled,
        },
        "*"
      );
      frame.contentWindow?.postMessage(
        {
          type: SHOW_SORT,
          sortMode: activeSortMode,
        },
        "*"
      );
      window.setTimeout(() => {
        frame.contentWindow?.postMessage({ type: "ponnew-request-tab-sync" }, "*");
      }, 100);
    },
    onSwapped(frame) {
      showViewFrame = frame;
      incomingShowFrame = null;
      setActiveShowButton(activeShowView);
    },
  });

  if (nextFrame !== showViewFrame) {
    incomingShowFrame = nextFrame;
  }
}

function getActiveShowFrame() {
  return incomingShowFrame || showViewFrame;
}

function isFromShowFrame(source) {
  return source === showViewFrame?.contentWindow || source === incomingShowFrame?.contentWindow;
}

function markShowShellReady() {
  if (showShellReady) {
    return;
  }

  showShellReady = true;
  window.UiState?.reveal();
}

function flushEditInShowFrame() {
  try {
    const details = showViewFrame.contentWindow?.LinkDetailsFeature;
    return Promise.all([
      Promise.resolve(details?.flushOpenEdit?.({ silent: true })),
      Promise.resolve(details?.flushHidden?.()),
    ]);
  } catch (_error) {
    return Promise.resolve();
  }
}

function scrollShowViewToTop() {
  const frameWindow = showViewFrame.contentWindow;
  if (!frameWindow) {
    return;
  }

  frameWindow.scrollTo(0, 0);
}

function setActiveShowButton(viewId) {
  showSubButtons.forEach((button) => {
    const isActive = button.dataset.showView === viewId;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}
