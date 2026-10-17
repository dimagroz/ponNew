import "../../../features/ui-state/frame-swap.js";
import "../../../features/ui-state/ui-state.js";
import { initSelectMultiple } from "../../../features/select-multiple/select-multiple.js";

const showViewFrame = document.getElementById("show-view-frame");
const showSortButton = document.getElementById("show-sort-btn");
const showSortMenu = document.getElementById("show-sort-menu");
const showSortOptions = document.querySelectorAll(".show-sort-menu__option");

let tabState = {};
let sortMode = null;
let sortMenuOpen = false;

Object.defineProperty(window, "tabState", {
  get() {
    return tabState;
  },
});

function onOpenSaveState() {
  tabState = window.parent.saveState.show;
}

async function onCloseSaveState() {
  tabState.showAll = await window.UiState.requestChildSave(showViewFrame.contentWindow);
  tabState.open = "showAll";
  tabState.selectMultiple = window.selectMultiple;
  return tabState;
}

window.UiState?.onSaveClose(onCloseSaveState);

function init() {
  onOpenSaveState();
  initSelectMultiple(
    document.getElementById("select-multiple"),
    document.getElementById("open-selected"),
    tabState.selectMultiple,
  );
  initSortMenu();

  window.addEventListener("message", (event) => {
    if (event.source === showViewFrame.contentWindow && event.data?.type === PAGE_READY) {
      showViewFrame.classList.add("is-ready");
    }
  });

  showViewFrame.src = "../../other-tabs/show-all/show-all.html";
  window.UiState?.reveal();
}

function initSortMenu() {
  sendBackgroundMessage({ type: GET_USER_SETTINGS, key: "sortMode" }).then((stored) => {
    if (sortMode === null) {
      sortMode = stored;
      updateSortMenuSelection();
    }
  });

  showSortButton.addEventListener("click", (event) => {
    event.stopPropagation();
    setSortMenuOpen(!sortMenuOpen);
  });

  showSortOptions.forEach((option) => {
    option.addEventListener("click", async () => {
      const nextMode = option.dataset.sort;
      setSortMenuOpen(false);
      if (nextMode !== sortMode) {
        sortMode = nextMode;
        updateSortMenuSelection();
        await showViewFrame.contentWindow.loadLinks(nextMode);
      }
    });
  });

  document.addEventListener("click", () => {
    setSortMenuOpen(false);
  });
}

function updateSortMenuSelection() {
  showSortOptions.forEach((option) => {
    const selected = option.dataset.sort === sortMode;
    option.classList.toggle("is-selected", selected);
    option.setAttribute("aria-checked", String(selected));
  });
}

function setSortMenuOpen(open) {
  sortMenuOpen = open;
  showSortMenu.hidden = !open;
  showSortButton.classList.toggle("is-open", open);
  showSortButton.setAttribute("aria-expanded", String(open));
}

init();
