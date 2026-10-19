import { CheckList } from "../../../ui-components/check-list/check-list.js";
import { loadLinks, saveEditingRow } from "../../../features/display-links.js";
import "../../../features/ui-state/ui-state.js";

const categories = new CheckList(document.getElementById("categories"));
const names = new CheckList(document.getElementById("names"));
const showPickedButton = document.getElementById("show-picked");
const clearPickedButton = document.getElementById("clear-picked");
const picked = document.getElementById("picked");
const linkList = document.getElementById("link-list");

window.loadLinks = (sortMode) => showPickedLinks(sortMode);

async function onCloseSaveState() {
  const editing = window.parent.tabState.editing ?? null;
  if (editing !== null) await saveEditingRow(editing);
  delete window.parent.tabState.editing;
  await sendBackgroundMessage({
    type: SET_SCROLL_POS,
    scroll: {
      cats: categories.element.scrollTop,
      pons: names.element.scrollTop,
      choose: document.scrollingElement?.scrollTop ?? 0,
    },
  });
  return {
    scroll: document.scrollingElement?.scrollTop ?? 0,
    showchecked: !picked.hidden,
    categories: categories.getPicked(),
    names: names.getPicked(),
  };
}

window.UiState?.onSaveClose(onCloseSaveState);

function init() {
  const saved = window.parent.tabState.choose;
  categories.element.addEventListener("change", updateShowPicked);
  names.element.addEventListener("change", updateShowPicked);
  showPickedButton.addEventListener("click", () => {
    showPickedLinks(null, true);
  });
  clearPickedButton.addEventListener("click", () => {
    categories.clear();
    names.clear();
    picked.hidden = true;
    linkList.replaceChildren();
    showPickedButton.classList.remove("is-active");
    updateShowPicked();
  });

  sendBackgroundMessage({ type: GET_CHOOSE_LISTS }).then((lists) => {
    categories.show(lists.categories.list);
    names.show(lists.names.list);
    categories.element.scrollTop = lists.categories.scroll;
    names.element.scrollTop = lists.names.scroll;
    categories.setPicked(saved.categories);
    names.setPicked(saved.names);
    updateShowPicked();
    const opened = saved.showchecked ? showPickedLinks(null) : Promise.resolve();
    return opened.then(() => {
      window.UiState.restoreScroll(saved.scroll);
    });
  }).finally(() => {
    window.UiState.reveal();
  });
}

function showPickedLinks(sortMode, scrollToTitle = false) {
  const pickedCategories = categories.getPicked();
  const pickedNames = names.getPicked();
  if (pickedCategories.length > 0 || pickedNames.length > 0) {
    picked.hidden = false;
    showPickedButton.classList.add("is-active");
    return loadLinks("choose", linkList, sortMode, {
      categories: pickedCategories,
      names: pickedNames,
    }).then((scroll) => applyChooseScroll(scroll, scrollToTitle));
  } else if (sortMode) {
    return loadLinks("choose", linkList, sortMode, {
      categories: pickedCategories,
      names: pickedNames,
    }).then((scroll) => applyChooseScroll(scroll, false));
  }
}

function applyChooseScroll(scroll, scrollToTitle) {
  if (scrollToTitle) picked.scrollIntoView({ behavior: "smooth", block: "start" });
  else if (scroll === -1) picked.scrollIntoView({ block: "start" });
  else if (scroll !== null) window.UiState.restoreScroll(scroll);
}

function updateShowPicked() {
  showPickedButton.disabled = categories.getPicked().length === 0 && names.getPicked().length === 0;
}

init();
