import { ChipMenu } from "../../../features/chips/chip-menu.js";
import { StickyMenus } from "../../../ui-animations/sticky-menus/sticky-menus.js";
import "../../../features/forms/textbox.js";
import { loadLinks, saveEditingRow } from "../../../features/display-links.js";
import "../../../features/ui-state/ui-state.js";

const showPickedButton = document.getElementById("show-picked");
const clearPickedButton = document.getElementById("clear-picked");
const picked = document.getElementById("picked");
const linkList = document.getElementById("link-list");
const pick = document.querySelector(".choose-pick");
const menus = new StickyMenus(
  document.querySelector("[data-menu=categories]"),
  document.querySelector("[data-menu=names]"),
  document.querySelector(".choose-bar"),
);

const lists = sendBackgroundMessage({ type: GET_CHOOSE_LISTS });
const categories = bindPicker("categories", lists.then((loaded) => loaded.categories.list));
const names = bindPicker("names", lists.then((loaded) => loaded.names.list));

window.loadLinks = (sortMode) => showPickedLinks(sortMode);

async function onCloseSaveState() {
  const editing = window.parent.tabState.editing ?? null;
  if (editing !== null) await saveEditingRow(editing);
  delete window.parent.tabState.editing;
  await sendBackgroundMessage({
    type: SET_SCROLL_POS,
    scroll: {
      choose: document.scrollingElement?.scrollTop ?? 0,
    },
  });
  return {
    scroll: document.scrollingElement?.scrollTop ?? 0,
    showchecked: !picked.hidden,
    categories: categories.snapshotChosen(),
    names: names.snapshotChosen(),
  };
}

window.UiState?.onSaveClose(onCloseSaveState);

function init() {
  const saved = window.parent.tabState.choose;
  showPickedButton.addEventListener("click", () => {
    showPickedLinks(null, true);
  });
  clearPickedButton.addEventListener("click", () => {
    categories.clear();
    names.clear();
    closeTitle(categories.field);
    closeTitle(names.field);
    picked.hidden = true;
    linkList.replaceChildren();
    showPickedButton.classList.remove("is-active");
    updateButtons();
  });
  pick.addEventListener("input", updateButtons);
  pick.addEventListener("click", updateButtons);
  pick.addEventListener("keydown", updateButtons);

  lists.then(() => {
    categories.setValue(saved.categories, "");
    names.setValue(saved.names, "");
    updateButtons();
    const opened = saved.showchecked ? showPickedLinks(null) : Promise.resolve();
    return opened.then(() => {
      window.UiState.restoreScroll(saved.scroll);
      menus.sync();
    });
  }).finally(() => {
    window.UiState.reveal();
  });
}

function bindPicker(key, suggestions) {
  const field = document.querySelector(`[data-field=${key}]`);
  const menu = document.querySelector(`[data-menu=${key}]`);
  const chosen = document.querySelector(`[data-chips=${key}]`);
  new Textbox(field, field, "fixed");
  field.addEventListener("mousedown", () => openTitle(field), true);
  field.addEventListener("blur", () => closeTitle(field));
  return new ChipMenu(field, menu, chosen, suggestions, true, true);
}

function openTitle(field) {
  field.classList.add("is-open");
  field.contentEditable = "true";
}

function closeTitle(field) {
  if (field.textContent.trim() === "") {
    field.replaceChildren();
    field.contentEditable = "false";
    field.classList.remove("is-open");
  }
}

function showPickedLinks(sortMode, scrollToTitle = false) {
  const pickedCategories = categories.snapshotChosen();
  const pickedNames = names.snapshotChosen();
  if (pickedCategories.length > 0 || pickedNames.length > 0) {
    picked.hidden = false;
    showPickedButton.classList.add("is-active");
    updateButtons();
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
  if (scrollToTitle) picked.scrollIntoView({ block: "start" });
  else if (scroll === -1) picked.scrollIntoView({ block: "start" });
  else if (scroll !== null) window.UiState.restoreScroll(scroll);
}

function updateButtons() {
  const pickedAny = categories.snapshotChosen().length > 0 || names.snapshotChosen().length > 0;
  const typedAny = categories.snapshotTyped().trim() !== "" || names.snapshotTyped().trim() !== "";
  const showing = !picked.hidden;
  showPickedButton.disabled = !pickedAny;
  clearPickedButton.disabled = !pickedAny && !typedAny && !showing;
}

init();
