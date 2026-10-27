import { createWarningsMenu } from "./warnings.js";
import { createInfoMenu } from "./info-menu.js";
import { createToggleMenu } from "./toggle-menu.js";
import { menuPart } from "./menu-shell.js";

const FILTER_WORDS = ["Hide", "Block"];

function showMenuTests(parent) {
  if (!parent) throw new Error("Menu test parent is required");

  const warnings = createWarningsMenu([
    "Sample warning one.",
    "Sample warning two.",
  ]);
  const oneWarning = createWarningsMenu(["Only one sample warning."]);
  const infoClose = createInfoMenu("Sample info", "This sample closes with the x.", "x");
  const infoMinimize = createInfoMenu("Sample tips", "This sample minimizes.", "minimize");

  parent.append(
    warnings.element,
    oneWarning.element,
    infoClose.element,
    infoMinimize.element,
  );

  createToggleMenu(parent, "logoff", "plain", {
    titleType: "string",
    title: "Log off",
    setting: null,
  }, [
    { titleType: "string", title: "Closing browser", setting: "closingBrowser" },
    { titleType: "string", title: "Pressing x", setting: "pressingX" },
    { titleType: "string", title: "Holding x", setting: "holdingX" },
  ]);

  createToggleMenu(parent, "pageFilter", "lock", {
    titleType: "string",
    title: "Search bar",
    setting: "searchBar",
  }, [
    { titleType: "string", title: "Comments", setting: "comments" },
    { titleType: "string", title: "Video description", setting: "videoDescription" },
  ]);

  const filter = menuPart("filter-word-example");
  const word = filter.querySelector(".menu-tests__word");
  const mirror = document.getElementById("filter-word-mirror");
  if (!mirror) throw new Error("Filter word mirror is required");
  word.addEventListener("click", () => {
    const next = (FILTER_WORDS.indexOf(word.textContent) + 1) % FILTER_WORDS.length;
    word.textContent = FILTER_WORDS[next];
    mirror.textContent = FILTER_WORDS[next];
  });
  createToggleMenu(parent, "main", "plain", {
    titleType: "string",
    title: "Filter",
    setting: null,
  }, [
    { titleType: "element", title: filter, setting: "filterUsing" },
    { titleType: "string", title: "No setting on this line", setting: null },
  ]);
}

export { showMenuTests };
