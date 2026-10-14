import "../../../features/ui-state/frame-swap.js";
import "../../../features/ui-state/ui-state.js";

const showViewFrame = document.getElementById("show-view-frame");

function onCloseSaveState() {
  return { open: "showAll" };
}

window.UiState?.onSaveClose(onCloseSaveState);

function init() {
  window.addEventListener("message", (event) => {
    if (event.source === showViewFrame.contentWindow && event.data?.type === PAGE_READY) {
      showViewFrame.classList.add("is-ready");
    }
  });

  showViewFrame.src = "../../other-tabs/show-all/show-all.html";
  window.UiState?.reveal();
}

init();
