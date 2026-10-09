import "../features/ui-state/frame-swap.js";
import "../features/ui-state/ui-state.js";

let tabFrame = document.getElementById("tab-frame");
const tabNav = document.getElementById("tab-nav");
const tabButtons = tabNav.querySelectorAll(".tab-btn");

let activeTabId = "home";
let saveState = null;
let skipSessionSave = false; // X and a background close do not write the session

// Safety globals

let incomingTabFrame = null; // hidden iframe loading the next tab, so a second click can cancel it
let saveStateClosing = false; // one close can fire more than once; the first call runs

// On window close

function bindPopupHide() {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") onCloseSaveState();
  });

  window.addEventListener("pagehide", () => {
    onCloseSaveState();
  });
  closePopupOnBackgroundRequest();
}

function closePopupOnBackgroundRequest() {
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === CLOSE_POPUPS) {
      skipSessionSave = true;
      void onCloseSaveState().then(() => window.close());
    }
  });
}

// On window open

async function initPopup() {
  bindTabButtons();
  bindCloseButton();
  bindPopupHide();
  closePopupWhenAWindowOpens();
  bindTabFrameMessages();

  const session = await sendBackgroundMessage({ type: SESSION_START });
  if (session.data.hasPassword && !session.data.loggedOn) {
    window.location.replace("../password-popup/password.html");
  } else {
    await onOpenSaveState();
  }
}

function closePopupWhenAWindowOpens() {
  chrome.windows.onCreated.addListener(async () => {
    if (!document.hasFocus()) {
      await onCloseSaveState();
      window.close();
    }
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
  saveState = response.data;

  showTab(saveState.open);
}

async function onCloseSaveState() {
  if (saveState && !saveStateClosing) {
    saveStateClosing = true;
    await collectOpenTab();

    if (!skipSessionSave) {
      const loggedOn = await sendBackgroundMessage({ type: IS_LOGGED_ON });
      if (loggedOn.data) {
        await sendBackgroundMessage({ type: SAVE_STATE, state: saveState });
      }
    }
  }
}

async function collectOpenTab() {
  const frameWindow = (incomingTabFrame || tabFrame).contentWindow;
  const state = await UiState.requestChildSave(frameWindow);
  if (saveState && state) saveState[activeTabId] = state;
}

// The 3 tabs

function bindTabButtons() {
  tabButtons.forEach((button) => {
    button.addEventListener("click", onTabButtonClick);
  });
}

async function onTabButtonClick(event) {
  const tabId = event.currentTarget.dataset.tabId;
  if (tabId !== activeTabId) {
    await collectOpenTab();
    if (saveState) saveState.open = tabId;
    showTab(tabId);
  }
}

function setActiveTabButton(tabId) {
  tabButtons.forEach((button) => {
    const isActive = button.dataset.tabId === tabId;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

const TAB_TO_FILE = {
  home: "../tabs/main-tabs/home/home.html",
  show: "../tabs/main-tabs/show/show.html",
  Settings: "../tabs/main-tabs/settings/settings.html",
};

function showTab(tabId) {
  const tabFilePath = TAB_TO_FILE[tabId];
  if (!tabFilePath) throw new Error("Unknown tab");

  activeTabId = tabId;
  setActiveTabButton(tabId);
  setTabFrameSrc(tabFilePath);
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
      setActiveTabButton(activeTabId);
    },
  });

  if (nextFrame !== tabFrame) {
    incomingTabFrame = nextFrame;
  }
}

// Shows the tab iframe once the page inside posts that it is ready.
function bindTabFrameMessages() {
  window.addEventListener("message", (event) => {
    if (isFromTabFrame(event.source)) {
      if (event.data.type === PAGE_READY) tabFrame.classList.add("is-ready");
    }
  });
}

// True when the message came from the visible tab frame or the hidden one still loading.
function isFromTabFrame(source) {
  return source === tabFrame.contentWindow || source === incomingTabFrame?.contentWindow;
}

// The x out

const closePopupButton = document.getElementById("close-popup-btn");

function bindCloseButton() {
  closePopupButton.addEventListener("click", async () => {
    skipSessionSave = true;
    await onCloseSaveState();
    await UiState.clear();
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

//debug function
function downloadDebugSessions(entries) {
  const blob = new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "ponnew-storage-debug.json";
  link.click();
  URL.revokeObjectURL(url);
}



initPopup();
