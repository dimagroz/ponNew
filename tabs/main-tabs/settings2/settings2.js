import "../../../features/ui-state/ui-state.js";
import { createToggleMenu } from "../../../ui-components/menus/toggle-menu.js";
import { createInfoMenu } from "../../../ui-components/menus/info-menu.js";

const HOLDING_WORDS = ["Holding", "Pressing"];

function init() {
  const holding = part("holding-word");
  cycleWord(holding.querySelector("[data-part=word]"), HOLDING_WORDS);

  const privacy = part("private-word");
  const scope = privacy.querySelector("[data-part=scope]");
  const count = privacy.querySelector("[data-part=count]");
  scope.addEventListener("click", () => {
    if (scope.textContent === "tracked") {
      scope.textContent = "all";
      count.textContent = "windows";
    } else {
      scope.textContent = "tracked";
      count.textContent = "window";
    }
  });

  createToggleMenu(mount("close-extension"), "logoff", "plain", {
    titleType: "string",
    title: "Close extension",
    setting: null,
  }, [
    { titleType: "string", title: "Closing window", setting: "closingWindow" },
    { titleType: "element", title: holding, setting: "holdingX" },
    { titleType: "string", title: "Browser sleep", setting: "browserSleep" },
  ], false);

  createToggleMenu(mount("on-close"), "logoff", "plain", {
    titleType: "string",
    title: "On extension close",
    setting: null,
  }, [
    { titleType: "element", title: privacy, setting: "closePrivate" },
    { titleType: "string", title: "Save open tabs", setting: "saveOpenTabs" },
  ], false);

  createToggleMenu(mount("page-filter"), "pageFilter", "lock", {
    titleType: "string",
    title: "Page filter",
    setting: "pageFilter",
  }, [
    { titleType: "string", title: "show", setting: null },
    { titleType: "string", title: "Video", setting: "video" },
    { titleType: "string", title: "Video info", setting: "videoInfo" },
    { titleType: "string", title: "Comments section", setting: "comments" },
    { titleType: "string", title: "Search bar and results", setting: "searchBar" },
    { titleType: "string", title: "Recommended videos", setting: "recommended" },
  ], false);

  createToggleMenu(mount("video-edits"), "main", "plain", {
    titleType: "string",
    title: "Video edits",
    setting: null,
  }, [
    { titleType: "string", title: "Video time skips", setting: "skipParts" },
    { titleType: "string", title: "Prefill description", setting: "prefillDescription" },
  ], false);

  createToggleMenu(mount("automatically"), "automatic", "plain", {
    titleType: "string",
    title: "Automatically",
    setting: null,
  }, [
    { titleType: "string", title: "Open links in private window", setting: "autoPrivate" },
    { titleType: "string", title: "Update links on redirect", setting: "updateRedirect" },
    { titleType: "string", title: "Hide removed video links", setting: "hideRemoved" },
    { titleType: "string", title: "Fill screen videos on open", setting: "fillScreen" },
  ], false);

  const sync = document.querySelector("[data-part=sync]");
  const syncInput = sync.querySelector("input");
  syncInput.addEventListener("change", () => {
    sync.classList.toggle("is-on", syncInput.checked);
  });

  const welcome = createInfoMenu("Welcome", "Welcome to PonNew.", "minimize", false);
  const howTo = createInfoMenu("How to use", "Pick links, filter pages, and open them from here.", "minimize", false);
  mount("welcome").append(welcome.element);
  mount("how-to").append(howTo.element);

  window.UiState?.reveal();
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

function cycleWord(button, words) {
  button.addEventListener("click", () => {
    const next = (words.indexOf(button.textContent) + 1) % words.length;
    button.textContent = words[next];
  });
}

init();
