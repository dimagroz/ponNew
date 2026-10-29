import "../../../features/ui-state/ui-state.js";
import { createToggleMenu } from "../../../ui-components/menus/toggle-menu.js";
import { createInfoMenu } from "../../../ui-components/menus/info-menu.js";
import { createPassword } from "../../../features/password/password.js";
import { createSaveFile, createAddFile } from "../../../features/storage-file/file-actions.js";

const SETTINGS_VIEW = "ponnew-settings-view";

let tabState = {};

function onOpenSaveState() {
  tabState = window.parent.saveState.settings;
}

function onCloseSaveState() {
  tabState.scroll = document.scrollingElement?.scrollTop ?? 0;
  window.parent.saveState.open = "settings";
  if (document.querySelector("[data-menu] [data-part=minimize]")) tabState.menus = readMenus();
  return tabState;
}

window.UiState.onSaveClose(onCloseSaveState);

function init() {
  onOpenSaveState();
  bindActions();
  sendBackgroundMessage({ type: GET_ALL_SETTINGS }).then((settings) => {
    build(settings);
    return createPassword(document.querySelector("[data-part=password]"));
  }).then(() => {
    window.UiState.restoreScroll(tabState.scroll);
    window.UiState.reveal();
  });
}

function build(settings) {
  const holding = part("holding-word");
  const holdingWord = holding.querySelector("[data-part=word]");
  showPressing(holdingWord, settings.logoff.pressing);
  holdingWord.addEventListener("click", () => {
    const pressing = holdingWord.textContent === "Holding";
    showPressing(holdingWord, pressing);
    saveSetting("logoff", "pressing", pressing);
  });

  const privacy = part("private-word");
  const scope = privacy.querySelector("[data-part=scope]");
  const count = privacy.querySelector("[data-part=count]");
  showWindows(scope, count, settings.logoff.oneWindow);
  scope.addEventListener("click", () => {
    const oneWindow = scope.textContent !== "tracked";
    showWindows(scope, count, oneWindow);
    saveSetting("logoff", "oneWindow", oneWindow);
  });

  createToggleMenu(mount("close-extension"), "logoff", "plain", {
    titleType: "string",
    title: "Close extension",
    setting: null,
  }, [
    settingLine(settings.logoff, "string", "Closing window", "closingWindow"),
    settingLine(settings.logoff, "element", holding, "closeOnX"),
    settingLine(settings.logoff, "string", "Browser sleep", "browserSleep"),
  ], tabState.menus["close-extension"]);

  createToggleMenu(mount("on-close"), "logoff", "plain", {
    titleType: "string",
    title: "On extension close",
    setting: null,
  }, [
    settingLine(settings.logoff, "element", privacy, "closePrivate"),
    settingLine(settings.logoff, "string", "Save open tabs", "saveOpenTabs"),
  ], tabState.menus["on-close"]);

  createToggleMenu(mount("page-filter"), "pageFilter", "lock", {
    titleType: "string",
    title: "Page filter",
    setting: "pageFilter",
    on: settings.pageFilter.pageFilter,
  }, [
    { titleType: "string", title: "show", setting: null },
    settingLine(settings.pageFilter, "string", "Video", "video"),
    settingLine(settings.pageFilter, "string", "Video info", "videoInfo"),
    settingLine(settings.pageFilter, "string", "Comments section", "comments"),
    settingLine(settings.pageFilter, "string", "Search bar and results", "searchBar"),
    settingLine(settings.pageFilter, "string", "Recommended videos", "recommended"),
  ], tabState.menus["page-filter"]);

  createToggleMenu(mount("video-edits"), "videoContent", "plain", {
    titleType: "string",
    title: "Video edits",
    setting: null,
  }, [
    settingLine(settings.videoContent, "string", "Video time skips", "timeSkips"),
    settingLine(settings.videoContent, "string", "Prefill description", "prefillDescription"),
  ], tabState.menus["video-edits"]);

  createToggleMenu(mount("automatically"), "automatic", "plain", {
    titleType: "string",
    title: "Automatically",
    setting: null,
  }, [
    settingLine(settings.automatic, "string", "Open links in private window", "autoPrivate"),
    settingLine(settings.automatic, "string", "Update links on redirect", "updateRedirect"),
    settingLine(settings.automatic, "string", "Hide removed video links", "hideRemoved"),
    settingLine(settings.automatic, "string", "Fullscreen videos on open", "fullscreen"),
  ], tabState.menus.automatically);

  const sync = document.querySelector("[data-part=sync]");
  const syncInput = sync.querySelector("input");
  syncInput.checked = settings.syncStorage.syncStorage;
  sync.classList.toggle("is-on", settings.syncStorage.syncStorage);
  syncInput.addEventListener("change", () => {
    const on = syncInput.checked;
    sync.classList.toggle("is-on", on);
    saveSetting("syncStorage", "syncStorage", on);
  });

  const welcome = createInfoMenu("Welcome", "Welcome to PonNew.", "minimize", tabState.menus.welcome);
  const howTo = createInfoMenu("How to use", "Pick links, filter pages, and open them from here.", "minimize", tabState.menus["how-to"]);
  mount("welcome").append(welcome.element);
  mount("how-to").append(howTo.element);
}

function bindActions() {
  document.querySelector("[data-action=view-all]").addEventListener("click", onViewAll);
  document.querySelector("[data-action=add-new]").addEventListener("click", onAddNew);
  createSaveFile(document.querySelector("[data-part=save-file]"));
  createAddFile(document.querySelector("[data-part=add-file]"));
}

function onViewAll() {
  tabState.scroll = document.scrollingElement?.scrollTop ?? 0;
  tabState.menus = readMenus();
  window.parent.saveState.open = "viewAll";
  window.parent.postMessage({ type: SETTINGS_VIEW, view: "viewAll" }, "*");
}

function onAddNew() {
  tabState.scroll = document.scrollingElement?.scrollTop ?? 0;
  tabState.menus = readMenus();
  window.parent.saveState.open = "addNew";
  window.parent.postMessage({ type: SETTINGS_VIEW, view: "addNew" }, "*");
}

function settingLine(bunch, titleType, title, setting) {
  return {
    titleType,
    title,
    setting,
    on: bunch[setting],
  };
}

function showPressing(button, pressing) {
  if (pressing) button.textContent = "Pressing";
  else button.textContent = "Holding";
}

function showWindows(scope, count, oneWindow) {
  if (oneWindow) {
    scope.textContent = "tracked";
    count.textContent = "window";
  } else {
    scope.textContent = "all";
    count.textContent = "windows";
  }
}

function saveSetting(bunch, key, value) {
  return sendBackgroundMessage({
    type: SET_USER_SETTING,
    bunch,
    key,
    value,
  });
}

function readMenus() {
  const menus = {};
  document.querySelectorAll("[data-menu]").forEach((mount) => {
    menus[mount.dataset.menu] = mount.querySelector("[data-part=minimize]").getAttribute("aria-expanded") === "true";
  });
  return menus;
}

function mount(name) {
  const element = document.querySelector(`[data-menu=${name}]`);
  if (!element) throw new Error("Menu mount is required");
  return element;
}

function part(id) {
  const template = document.getElementById(id);
  if (!template) throw new Error("Word template is required");
  return template.content.firstElementChild.cloneNode(true);
}

init();
