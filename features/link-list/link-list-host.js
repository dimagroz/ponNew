import "./link-list.js";
import "./link-tab-sync.js";

const SHOW_OPEN_MODE = "ponnew-show-open-mode";
const SHOW_LINK_SELECTION = "ponnew-show-link-selection";
const SHOW_OPEN_SELECTED = "ponnew-show-open-selected";

initLinkListHost();

function initLinkListHost() {
  if (!window.LinkListFeature) {
    return;
  }

  LinkListFeature.setSelectionChangeHandler((count, urls) => {
    window.parent.postMessage(
      {
        type: SHOW_LINK_SELECTION,
        count,
        urls,
      },
      "*"
    );
  });

  window.addEventListener("message", (event) => {
    if (!event.data || typeof event.data.type !== "string") {
      return;
    }

    if (event.data.type === SHOW_OPEN_MODE) {
      LinkListFeature.setMultiSelectMode(Boolean(event.data.multiSelect));
      return;
    }

    if (event.data.type === SHOW_OPEN_SELECTED) {
      LinkListFeature.openSelectedLinks();
    }
  });
}
