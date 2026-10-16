import { loadLinks } from "../../../features/display-links.js";
import "../../../features/ui-state/ui-state.js";

const linkList = document.getElementById("link-list");

window.loadLinks = (sortMode) => loadLinks("show all", linkList, sortMode);

function onCloseSaveState() {
  return {
    scroll: document.scrollingElement?.scrollTop ?? 0,
  };
}

window.UiState?.onSaveClose(onCloseSaveState);

async function init() {
  const saved = window.parent.tabState.showAll;
  try {
    await loadLinks("show all", linkList);
    window.UiState.restoreScroll(saved.scroll);
  } finally {
    window.UiState.reveal();
  }
}

init();
