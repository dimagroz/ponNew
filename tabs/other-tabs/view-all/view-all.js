import "../../../features/ui-state/ui-state.js";
import { createViewAll } from "../../../ui-components/view-all/view-all.js";

const SETTINGS_VIEW = "ponnew-settings-view";

function onCloseSaveState() {
  window.parent.saveState.open = "viewAll";
  return null;
}

window.UiState.onSaveClose(onCloseSaveState);

function onBack() {
  window.parent.saveState.open = "settings";
  window.parent.postMessage({ type: SETTINGS_VIEW, view: "settings" }, "*");
}

function init() {
  document.querySelector("[data-part=back]").addEventListener("click", onBack);
  createViewAll(document.querySelector("[data-part=view-all]")).finally(() => {
    window.UiState.reveal();
  });
}

init();
