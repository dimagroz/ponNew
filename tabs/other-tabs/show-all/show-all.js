import { loadLinks, saveEditingRow } from "../../../features/display-links.js";
import "../../../features/ui-state/ui-state.js";

const linkList = document.getElementById("link-list");

window.loadLinks = (sortMode) => {
  return loadLinks("show all", linkList, sortMode).then((scroll) => {
    if (scroll !== null) window.UiState.restoreScroll(scroll);
  });
};

async function onCloseSaveState() {
  const editing = window.parent.tabState.editing ?? null;
  if (editing !== null) await saveEditingRow(editing);
  delete window.parent.tabState.editing;
  const scroll = document.scrollingElement?.scrollTop ?? 0;
  await sendBackgroundMessage({
    type: SET_SCROLL_POS,
    scroll: { showAll: scroll },
  });
  return { scroll };
}

window.UiState?.onSaveClose(onCloseSaveState);

async function init() {
  try {
    await window.loadLinks();
  } finally {
    window.UiState.reveal();
  }
}

init();
