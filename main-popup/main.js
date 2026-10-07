import "../features/ui-state/frame-swap.js";
import "../features/ui-state/ui-state.js";

let tabFrame = document.getElementById("tab-frame");
let incomingTabFrame = null;
const tabNav = document.getElementById("tab-nav");
const closePopupButton = document.getElementById("close-popup-btn");
const popupRoot = document.getElementById("popup");
const tabButtons = tabNav.querySelectorAll(".tab-btn");

let activeTabId = "home";
let skipHidePersist = false;
let saveState = null;
let saveStateClosing = false;
let skipSessionSave = false;

// On window close

function bindPopupHide() {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      persistOpenLinkOnHide();
      onCloseSaveState();
    }
  });

  window.addEventListener("pagehide", () => {
    persistOpenLinkOnHide();
    onCloseSaveState();
  });
  closePopupOnBackgroundRequest();
}

function persistOpenLinkOnHide() {
  if (skipHidePersist) {
    return;
  }

  persistEditingDraftFromFrame();
  flushOpenEditInFrame({ keepUiEdit: true, silent: true });
}

function closePopupOnBackgroundRequest() {
  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type !== CLOSE_POPUPS) return;
    skipSessionSave = true;
    void onCloseSaveState().then(() => window.close());
  });
}

function persistEditingDraftFromFrame() {
  return Promise.all([
    persistEditingDraftOnWindow(tabFrame.contentWindow),
    persistEditingDraftOnNestedShowFrame(tabFrame.contentWindow),
  ]);
}

function persistEditingDraftOnWindow(frameWindow) {
  try {
    return Promise.resolve(frameWindow?.LinkDetailsFeature?.persistEditingDraft?.());
  } catch (_error) {
    return Promise.resolve();
  }
}

function persistEditingDraftOnNestedShowFrame(frameWindow) {
  try {
    const nestedFrame = frameWindow?.document?.getElementById("show-view-frame");
    return persistEditingDraftOnWindow(nestedFrame?.contentWindow);
  } catch (_error) {
    return Promise.resolve();
  }
}

// On window open

async function initPopup() {
  bindTabButtons();
  bindCloseButton();
  bindPopupHide();
  closePopupWhenAWindowOpens();

  wakeServiceWorker();
  applyStoredPopupSize();
  bindPopupSizeMessages();
  bindTabFrameMessages();

  const session = await sendBackgroundMessage({ type: SESSION_START });
  if (session?.data?.hasPassword && !session.data.loggedOn) {
    window.location.replace("../password-popup/password.html");
  } else {
    await onOpenSaveState();
  }
}

function closePopupWhenAWindowOpens() {
  if (!chrome?.windows?.onCreated) {
    return;
  }

  chrome.windows.onCreated.addListener(() => {
    window.close();
  });
}

function wakeServiceWorker() {
  if (!chrome?.runtime?.sendMessage) {
    return;
  }

  chrome.runtime.sendMessage({ type: GET_OPEN_TABS }, () => {
    void chrome.runtime.lastError;
  });
}

// Save state

Object.defineProperty(window, "saveState", {
  get() {
    return saveState;
  },
});

async function onOpenSaveState() {
  const response = await sendBackgroundMessage({ type: GET_UI_STATE });
  saveState = response?.ok && response.data ? response.data : null;

  const tabId = OPEN_TO_TAB[saveState?.open] || "home";
  showTab(tabId, {
    settingsView: tabId === "settings" ? saveState?.Settings?.open : undefined,
  });
}

async function onCloseSaveState() {
  if (!saveState || saveStateClosing) return;
  saveStateClosing = true;

  await collectOpenTab();

  if (skipSessionSave) return;

  const loggedOn = await sendBackgroundMessage({ type: IS_LOGGED_ON });
  if (!loggedOn?.ok || !loggedOn.data) return;

  await sendBackgroundMessage({ type: SAVE_STATE, state: saveState });
}

async function collectOpenTab() {
  const frameWindow = (incomingTabFrame || tabFrame)?.contentWindow;
  const state = await window.UiState?.requestChildSave(frameWindow);
  const openKey = TAB_ID_TO_OPEN[activeTabId];
  if (!saveState || !openKey || !state) return;
  saveState[openKey] = state;
}

// The 3 tabs

const TAB_TO_FILE = {
  home: "../tabs/main-tabs/home/home.html",
  show: "../tabs/main-tabs/show/show.html",
  settings: "../tabs/main-tabs/settings/settings.html",
};

const OPEN_TO_TAB = {
  home: "home",
  show: "show",
  Settings: "settings",
};

const TAB_ID_TO_OPEN = {
  home: "home",
  show: "show",
  settings: "Settings",
};

const SETTINGS_VIEW = "ponnew-settings-view";
const SETTINGS_VIEW_FILE = {
  storage: "../tabs/other-tabs/view/storage.html",
  addNew: "../tabs/other-tabs/add-new/add-new.html",
};

function bindTabButtons() {
  tabButtons.forEach((button) => {
    button.addEventListener("click", onTabButtonClick);
  });
}

async function onTabButtonClick(event) {
  const tabId = event.currentTarget.dataset.tabId;
  if (tabId === activeTabId) return;

  await flushOpenEditInFrame();
  await collectOpenTab();
  if (saveState) saveState.open = TAB_ID_TO_OPEN[tabId];
  showTab(tabId);
}

function setActiveTabButton(tabId) {
  tabButtons.forEach((button) => {
    const isActive = button.dataset.tabId === tabId;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function showTab(tabId, options = {}) {
  const tabFilePath = TAB_TO_FILE[tabId];
  if (!tabFilePath) {
    return;
  }

  activeTabId = tabId;
  setActiveTabButton(tabId);
  const settingsFile = SETTINGS_VIEW_FILE[options.settingsView];
  setTabFrameSrc(tabId === "settings" && settingsFile ? settingsFile : tabFilePath);
}

function syncActiveTabButton() {
  setActiveTabButton(activeTabId);
}

function setTabFrameSrc(src) {
  if (incomingTabFrame && incomingTabFrame !== tabFrame) {
    incomingTabFrame.abortSwap?.();
    incomingTabFrame.remove();
    incomingTabFrame = null;
  }

  const nextFrame = swapIframeSrc(tabFrame, src, {
    onSwapped(frame) {
      tabFrame = frame;
      incomingTabFrame = null;
      syncActiveTabButton();
    },
  });

  if (nextFrame !== tabFrame) {
    incomingTabFrame = nextFrame;
  }
}

function bindTabFrameMessages() {
  window.addEventListener("message", (event) => {
    if (isFromTabFrame(event.source)) {
      if (event.data?.type === PAGE_READY) {
        tabFrame?.classList.add("is-ready");
      } else if (event.data?.type === SETTINGS_VIEW) {
        showTab("settings", { settingsView: event.data.view });
      }
    }
  });
}

function isFromTabFrame(source) {
  return source === tabFrame?.contentWindow || source === incomingTabFrame?.contentWindow;
}

function flushOpenEditInFrame(options) {
  const frameWindow = tabFrame.contentWindow;

  if (!frameWindow) {
    return Promise.resolve();
  }

  return Promise.all([
    flushEditOnWindow(frameWindow, options),
    flushEditOnNestedShowFrame(frameWindow, options),
  ]);
}

function flushEditOnWindow(frameWindow, options) {
  try {
    return Promise.all([
      Promise.resolve(frameWindow.LinkDetailsFeature?.flushOpenEdit?.(options)),
      Promise.resolve(frameWindow.LinkDetailsFeature?.flushHidden?.()),
    ]);
  } catch (_error) {
    return Promise.resolve();
  }
}

function flushEditOnNestedShowFrame(frameWindow, options) {
  try {
    const nestedFrame = frameWindow.document?.getElementById("show-view-frame");
    return flushEditOnWindow(nestedFrame?.contentWindow, options);
  } catch (_error) {
    return Promise.resolve();
  }
}

// The x out

function bindCloseButton() {
  closePopupButton.addEventListener("click", async () => {
    skipHidePersist = true;
    skipSessionSave = true;
    await onCloseSaveState();
    if (window.UiState) {
      await UiState.clear();
    }
    const response = await sendBackgroundMessage({
      type: LOG_OFF,
      windowId: await getCurrentWindowId(),
    });
    //uncomment to debug
    // downloadDebugSessions(response?.data?.debugSessions);
    await new Promise((resolve) => window.setTimeout(resolve, 200));
    window.close();
  });
}

function downloadDebugSessions(entries) {
  const rows = Array.isArray(entries) ? entries : [];
  const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "ponnew-storage-debug.json";
  link.click();
  URL.revokeObjectURL(url);
}

function getCurrentWindowId() {
  return new Promise((resolve) => {
    if (!chrome?.windows?.getCurrent) {
      resolve(null);
      return;
    }

    chrome.windows.getCurrent((win) => {
      void chrome.runtime.lastError;
      resolve(typeof win?.id === "number" ? win.id : null);
    });
  });
}

// Popup size

const POPUP_SIZE_STORAGE_KEY = "ponnew-popup-size";

function storedPopupSize() {
  let stored = localStorage.getItem(POPUP_SIZE_STORAGE_KEY);
  if (stored !== "small" && stored !== "medium" && stored !== "large") {
    stored = "medium";
  }
  return stored;
}

document.documentElement.dataset.popupSize = storedPopupSize();

// The scroll bar

const POPUP_SIZE = "ponnew-set-popup-size";

function applyStoredPopupSize() {
  setPopupSize(storedPopupSize());
}

function setPopupSize(sizeId) {
  const validSizes = ["small", "medium", "large"];
  if (!validSizes.includes(sizeId)) {
    return;
  }

  validSizes.forEach((size) => {
    popupRoot.classList.remove(`popup--size-${size}`);
  });

  popupRoot.classList.add(`popup--size-${sizeId}`);
  document.documentElement.dataset.popupSize = sizeId;
  localStorage.setItem(POPUP_SIZE_STORAGE_KEY, sizeId);
}

function bindPopupSizeMessages() {
  window.addEventListener("message", (event) => {
    if (isFromTabFrame(event.source) && event.data?.type === POPUP_SIZE) {
      setPopupSize(event.data.size);
    }
  });
}

initPopup();
