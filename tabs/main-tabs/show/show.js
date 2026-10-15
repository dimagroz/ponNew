import "../../../features/ui-state/frame-swap.js";
import "../../../features/ui-state/ui-state.js";
import { initSelectMultiple } from "../../../features/select-multiple/select-multiple.js";

const showViewFrame = document.getElementById("show-view-frame");

let tabState = {};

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
  return tabState;
}

window.UiState?.onSaveClose(onCloseSaveState);

function init() {
  initSelectMultiple(document.getElementById("select-multiple"), document.getElementById("open-selected"));
  onOpenSaveState();

  window.addEventListener("message", (event) => {
    if (event.source === showViewFrame.contentWindow && event.data?.type === PAGE_READY) {
      showViewFrame.classList.add("is-ready");
    }
  });

  showViewFrame.src = "../../other-tabs/show-all/show-all.html";
  window.UiState?.reveal();
}

init();
