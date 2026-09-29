import "./features/ui-state/frame-swap.js";
import "./features/ui-state/ui-state.js";

const TAB_TO_FILE = {
  home: "tabs/home/home.html",
  show: "tabs/show/show.html",
  add_new: "tabs/add-new/add-new.html",
  settings: "tabs/settings/settings.html",
};

const OPEN_TO_TAB = {
  home: "home",
  show: "show",
  AddNew: "add_new",
  Settings: "settings",
};

const TAB_ID_TO_OPEN = {
  home: "home",
  show: "show",
  add_new: "AddNew",
  settings: "Settings",
};

const POPUP_SIZE = "ponnew-set-popup-size";
const SETTINGS_VIEW = "ponnew-settings-view";
const SETTINGS_STORAGE_FILE = "tabs/settings/storage/storage.html";
const POPUP_SIZE_STORAGE_KEY = "ponnew-popup-size";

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

Object.defineProperty(window, "saveState", {
  get() {
    return saveState;
  },
});

initPopup();

async function initPopup() {
  tabButtons.forEach((button) => {
    button.addEventListener("click", onTabButtonClick);
  });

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
    downloadDebugSessions(response?.data?.debugSessions);
    await new Promise((resolve) => window.setTimeout(resolve, 200));
    window.close();
  });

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
  closePopupWhenAWindowOpens();
  closePopupOnBackgroundRequest();

  wakeServiceWorker();
  applyStoredPopupSize();
  initPopupSizeMessaging();

  const session = await sendBackgroundMessage({ type: SESSION_START });
  if (session?.data?.hasPassword && !session.data.loggedOn) {
    window.location.replace("password.html");
    return;
  }

  await onOpenSaveState();
}

async function onTabButtonClick(event) {
  const tabId = event.currentTarget.dataset.tabId;
  await flushOpenEditInFrame();

  const nextTabId = tabId === activeTabId ? "home" : tabId;
  await collectOpenTab();
  if (saveState) saveState.open = TAB_ID_TO_OPEN[nextTabId];

  if (nextTabId === "home") {
    showHome();
    return;
  }

  showTab(nextTabId);
}

function applyStoredPopupSize() {
  const stored = localStorage.getItem(POPUP_SIZE_STORAGE_KEY);
  const sizeId = ["small", "medium", "large"].includes(stored) ? stored : "medium";
  setPopupSize(sizeId);
}

function initPopupSizeMessaging() {
  window.addEventListener("message", (event) => {
    if (!isFromTabFrame(event.source)) {
      return;
    }

    if (event.data?.type === PAGE_READY) {
      tabFrame?.classList.add("is-ready");
      return;
    }

    if (event.data?.type === POPUP_SIZE) {
      setPopupSize(event.data.size);
      return;
    }

    if (event.data?.type === SETTINGS_VIEW) {
      showTab("settings", { settingsView: event.data.view });
    }
  });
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

function wakeServiceWorker() {
  if (!chrome?.runtime?.sendMessage) {
    return;
  }

  chrome.runtime.sendMessage({ type: GET_OPEN_TABS }, () => {
    void chrome.runtime.lastError;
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

function closePopupWhenAWindowOpens() {
  if (!chrome?.windows?.onCreated) {
    return;
  }

  chrome.windows.onCreated.addListener(() => {
    window.close();
  });
}

function closePopupOnBackgroundRequest() {
  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type !== CLOSE_POPUPS) return;
    skipSessionSave = true;
    void onCloseSaveState().then(() => window.close());
  });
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

async function onOpenSaveState() {
  const response = await sendBackgroundMessage({ type: GET_UI_STATE });
  saveState = response?.ok && response.data ? response.data : null;

  const tabId = OPEN_TO_TAB[saveState?.open] || "home";
  if (tabId === "home") {
    showHome();
    return;
  }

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

function persistOpenLinkOnHide() {
  if (skipHidePersist) {
    return;
  }

  persistEditingDraftFromFrame();
  flushOpenEditInFrame({ keepUiEdit: true, silent: true });
}

function setActiveTabButton(tabId) {
  tabButtons.forEach((button) => {
    const isActive = button.dataset.tabId === tabId;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function showHome() {
  activeTabId = "home";
  setActiveTabButton(null);
  setTabFrameSrc(TAB_TO_FILE.home);
}

function showTab(tabId, options = {}) {
  const tabFilePath = TAB_TO_FILE[tabId];
  if (!tabFilePath) {
    return;
  }

  activeTabId = tabId;
  setActiveTabButton(tabId);
  setTabFrameSrc(
    tabId === "settings" && options.settingsView === "storage"
      ? SETTINGS_STORAGE_FILE
      : tabFilePath
  );
}

function syncActiveTabButton() {
  setActiveTabButton(activeTabId === "home" ? null : activeTabId);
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

function isFromTabFrame(source) {
  return source === tabFrame?.contentWindow || source === incomingTabFrame?.contentWindow;
}
