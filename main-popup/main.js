import "../features/ui-state/frame-swap.js";
import "../features/ui-state/ui-state.js";

let tabFrame = document.getElementById("tab-frame");
const tabNav = document.getElementById("tab-nav");
const tabButtons = tabNav.querySelectorAll(".tab-btn");

let activeTabName = "home";
let saveState = null;

// Safety globals

let incomingTabFrame = null; // hidden iframe loading the next tab, so a second click can cancel it
let saveStateClosing = false; // one close can fire more than once; the first call runs

// On window open

function bindPopupHide() {

  //might not be needed. triggers when switching tabs or window focus
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void onCloseSaveState();
  });

  window.addEventListener("pagehide", () => {
    void onCloseSaveState();
  });
}

function bindPopupClose() {
  onBackgroundMessage(CLOSE_POPUPS, () => {
    void onCloseSaveState(false).then(() => window.close());
  });

  chrome.windows.onCreated.addListener(() => {
    if (!document.hasFocus()) {
      void onCloseSaveState().then(() => window.close());
    }
  });
}


async function initPopup() {
  bindTabButtons();
  bindCloseButton();
  bindPopupHide();
  bindPopupClose();
  bindTabFrameMessages();

  const session = await sendBackgroundMessage({ type: SESSION_START });
  if (session) {
    await onOpenSaveState();
  } else {
    window.location.replace("../password-popup/password.html");
  }
}

// Save state

Object.defineProperty(window, "saveState", {
  get() {
    return saveState;
  },
});

async function onOpenSaveState() {
  saveState = await sendBackgroundMessage({ type: GET_UI_STATE });
  showTab(saveState.open);
}

async function onCloseSaveState(doSessionSave = true) { //or doSessionSave
  if (saveStateClosing) return;

  if (saveState) {
    saveStateClosing = true;
    await collectOpenTab();

    if (doSessionSave) {
      const loggedOn = await sendBackgroundMessage({ type: IS_LOGGED_ON });
      if (loggedOn) {
        await sendBackgroundMessage({ type: SAVE_STATE, state: saveState });
      }
    }
  }
}

async function collectOpenTab() {
  const frameWindow = (incomingTabFrame || tabFrame).contentWindow;
  const state = await window.UiState.requestChildSave(frameWindow);
  if (saveState && state) saveState[activeTabName] = state;
}

// The 3 tabs

function bindTabButtons() {
  tabButtons.forEach((button) => {
    button.addEventListener("click", onTabButtonClick);
  });
}

async function onTabButtonClick(event) {
  const tabName = event.currentTarget.dataset.tabName;
  const next = tabName === "settings" ? settingsWindow() : tabName;
  if (next !== activeTabName) {
    await collectOpenTab();
    if (saveState) saveState.open = next;
    showTab(next);
  }
}

function settingsWindow() {
  const windowName = saveState.settingsOpen ?? null;
  if (windowName === null) return "settings";
  else return windowName;
}

function setActiveTabButton(tabName) {
  tabButtons.forEach((button) => {
    const isActive = button.dataset.tabName === tabName;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

const SETTINGS_VIEW = "ponnew-settings-view";

const TAB_TO_FILE = {
  home: "../tabs/main-tabs/home/home.html",
  show: "../tabs/main-tabs/show/show.html",
  settings: "../tabs/main-tabs/settings/settings.html",
  addNew: "../tabs/other-tabs/add-new/add-new.html",
  viewAll: "../tabs/other-tabs/view-all/view-all.html",
};

function shownTab(tabName) {
  if (tabName === "addNew" || tabName === "viewAll") return "settings";
  else return tabName;
}

function showTab(tabName) {
  const tabFilePath = TAB_TO_FILE[tabName];
  if (!tabFilePath) throw new Error("Unknown tab");

  activeTabName = tabName;
  if (saveState && shownTab(tabName) === "settings") saveState.settingsOpen = tabName;
  setActiveTabButton(shownTab(tabName));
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
      setActiveTabButton(shownTab(activeTabName));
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
      else if (event.data.type === SETTINGS_VIEW && shownTab(activeTabName) === "settings") {
        saveState.open = event.data.view;
        showTab(event.data.view);
      }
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
    await onCloseSaveState(false);
    await UiState.clear();
    void sendBackgroundMessage({ type: LOG_OFF });
    //uncomment to debug
    // downloadDebugSessions(response?.debugSessions);
    //await new Promise((resolve) => window.setTimeout(resolve, 200)); // just a wait
    window.close();
  });
}
initPopup();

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
