import { loadLinks } from "../../../features/display-links.js";
import "../../../features/ui-state/ui-state.js";

const linkList = document.getElementById("link-list");

function onCloseSaveState() {
  return {};
}

window.UiState?.onSaveClose(onCloseSaveState);

async function init() {
  try {
    await loadLinks("show all", linkList);
  } finally {
    window.UiState?.reveal();
  }
}

init();
