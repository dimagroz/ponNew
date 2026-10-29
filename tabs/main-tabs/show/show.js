import "../../../features/ui-state/frame-swap.js";
import "../../../features/ui-state/ui-state.js";
import { initSelectMultiple } from "../../../features/select-multiple/select-multiple.js";
import { createSortMenu } from "../../../ui-components/sort-menu/sort-menu.js";

const showSubtabs = document.querySelectorAll(".show-subtab");

const viewSrc = {
  showAll: "../../other-tabs/show-all/show-all.html",
  choose: "../../other-tabs/choose/choose.html",
};
const viewTitle = {
  showAll: "Show All",
  choose: "Choose",
};
const viewSource = {
  showAll: "show all",
  choose: "choose",
};

let viewFrame = document.getElementById("show-view-frame");
let tabState = {};
let openView = "showAll";

Object.defineProperty(window, "tabState", {
  get() {
    return tabState;
  },
});

function onOpenSaveState() {
  tabState = window.parent.saveState.show;
}

async function onCloseSaveState() {
  await saveOpenView();
  tabState.open = openView;
  tabState.selectMultiple = window.selectMultiple;
  return tabState;
}

window.UiState?.onSaveClose(onCloseSaveState);

function init() {
  onOpenSaveState();
  openView = tabState.open === "choose" ? "choose" : "showAll";
  setSubtabs(openView);
  initSelectMultiple(
    document.getElementById("select-multiple"),
    document.getElementById("open-selected"),
    tabState.selectMultiple,
    () => viewSource[openView],
  );
  createSortMenu(document.querySelector("[data-part=sort]"), (mode) => {
    return viewFrame.contentWindow.loadLinks(mode);
  });
  initSubtabs();

  window.addEventListener("message", (event) => {
    if (event.source === viewFrame.contentWindow && event.data?.type === PAGE_READY) {
      viewFrame.classList.add("is-ready");
    }
  });

  viewFrame.title = viewTitle[openView];
  viewFrame.src = viewSrc[openView];
  window.UiState?.reveal();
}

function initSubtabs() {
  showSubtabs.forEach((button) => {
    button.addEventListener("click", () => {
      const next = button.dataset.view;
      if (next !== openView) switchView(next);
      else viewFrame.contentWindow.scrollTo(0, 0);
    });
  });
}

function switchView(next) {
  const leaving = openView;
  const frame = viewFrame;
  saveOpenView().then(() => {
    if (openView === leaving) {
      openView = next;
      tabState.open = next;
      setSubtabs(next);
      viewFrame = swapIframeSrc(frame, viewSrc[next], {
        onSwapped(nextFrame) {
          viewFrame = nextFrame;
        },
      });
      viewFrame.title = viewTitle[next];
    }
  });
}

function saveOpenView() {
  return window.UiState.requestChildSave(viewFrame.contentWindow).then((saved) => {
    if (saved) {
      if (openView === "choose") tabState.choose = saved;
      else tabState.showAll = saved;
    }
  });
}

function setSubtabs(view) {
  showSubtabs.forEach((button) => {
    const selected = button.dataset.view === view;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-selected", String(selected));
  });
}

init();
