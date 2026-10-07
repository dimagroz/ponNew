import "../../../features/link-list/link-list-host.js";
import "../../../features/link-list/link-list.js";
import "../../../features/link-list/link-records.js";
import "../../../features/ui-state/ui-state.js";

const categoriesList = document.getElementById("categories-list");
const namesList = document.getElementById("names-list");
const showPickedButton = document.getElementById("show-picked-btn");
const clearCheckedButton = document.getElementById("clear-checked-btn");
const pickedLinksSection = document.getElementById("picked-links-section");
const pickedLinksTitle = document.getElementById("picked-links-title");
const pickedLinkList = document.getElementById("picked-link-list");

const SHOW_SORT = "ponnew-show-sort";

let tabState = {};

async function onOpenSaveState() {
  if (didRestoreChoose) return;

  didRestoreChoose = true;
  tabState = window.parent?.tabState?.choose ?? {};
  restoreCheckedLabels(categoriesList, tabState.categories);
  restoreCheckedLabels(namesList, tabState.names);
  updateShowPickedEnabled();

  if (tabState.showchecked) {
    await showPickedLinks({ scrollToTitle: false });
    const expandedUrl = window.parent?.tabState?.expandedUrl ?? "";
    if (expandedUrl && window.LinkListFeature) {
      LinkListFeature.expandByUrl(expandedUrl);
    }
  }
}

async function onCloseSaveState() {
  await window.LinkDetailsFeature?.saveDraftIfOpen?.();
  await LinkRecords.send({
    type: LinkRecords.SET_SCROLL_POS,
    scroll: {
      pons: namesList.scrollTop,
      cats: categoriesList.scrollTop,
      choose: document.scrollingElement?.scrollTop ?? 0,
    },
  });
  return {
    showchecked: !pickedLinksSection.hidden,
    names: getCheckedLabels(namesList),
    categories: getCheckedLabels(categoriesList),
  };
}

window.UiState?.onSaveClose(onCloseSaveState);

let pickedFormsByUrl = new Map();
let didRestoreChoose = false;
let sortMode = "rating";
let sortModeFromParent = false;
let pickedLoadGeneration = 0;

init();

async function init() {
  try {
    initChooseActions();
    window.addEventListener("message", onParentMessage);

    if (!sortModeFromParent) {
      sortMode = await resolveSortMode();
    }

    if (window.LinkRecords) {
      LinkRecords.onChanged(loadChooseLists);
    }

    await loadChooseLists();
  } finally {
    window.UiState?.reveal();
  }
}

async function resolveSortMode() {
  if (sortModeFromParent) {
    return sortMode;
  }

  if (!window.LinkRecords) {
    return "rating";
  }

  const response = await LinkRecords.send({ type: LinkRecords.GET_USER_SETTINGS });
  return response?.ok && response.data?.sortMode === "newest" ? "newest" : "rating";
}

function onParentMessage(event) {
  if (event.data?.type !== SHOW_SORT) {
    return;
  }

  const nextMode = event.data.sortMode === "newest" ? "newest" : "rating";
  sortModeFromParent = true;

  if (nextMode === sortMode) {
    return;
  }

  sortMode = nextMode;
  reloadPickedForSort();
}

async function reloadPickedForSort() {
  if (pickedLinksSection.hidden) {
    return;
  }

  try {
    await window.LinkDetailsFeature?.flushOpenEdit?.({ silent: true });
  } catch (_error) {
    // The picked list is about to rebuild anyway.
  }

  await showPickedLinks({ scrollToTitle: false });
}

function initChooseActions() {
  initShowPickedButton();
  initClearCheckedButton();
}

async function loadChooseLists() {
  if (!window.LinkRecords) {
    return;
  }

  const response = await LinkRecords.send({ type: LinkRecords.GET_CHOOSE_LISTS });
  const lists = response?.ok ? response.data : null;

  displayChooseLists(lists?.categories?.list ?? [], lists?.names?.list ?? []);
  if (lists) {
    categoriesList.scrollTop = lists.categories.scroll;
    namesList.scrollTop = lists.names.scroll;
  }
  updateShowPickedEnabled();
  await onOpenSaveState();
}

function restoreCheckedLabels(listElement, labels) {
  if (!Array.isArray(labels) || labels.length === 0) return;

  const wanted = new Set(labels);
  listElement.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
    checkbox.checked = wanted.has(checkbox.parentElement.textContent.trim());
  });
}

function displayChooseLists(categories, names) {
  fillCheckList(categoriesList, categories);
  fillCheckList(namesList, names);
}

function fillCheckList(listElement, labels) {
  listElement.replaceChildren();

  if (labels.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "check-list__empty";
    emptyItem.textContent = "Nothing saved yet";
    listElement.appendChild(emptyItem);
    return;
  }

  labels.forEach((label) => {
    listElement.appendChild(createCheckListItem(label));
  });
}

function initClearCheckedButton() {
  clearCheckedButton.addEventListener("click", () => {
    clearCheckedItems();
    clearPickedLinks();
    updateShowPickedEnabled();
  });
}

function clearCheckedItems() {
  const checkedBoxes = document.querySelectorAll(
    '#categories-list input[type="checkbox"]:checked, #names-list input[type="checkbox"]:checked'
  );

  checkedBoxes.forEach((checkbox) => {
    checkbox.checked = false;
  });
}

function clearPickedLinks() {
  pickedLinksSection.hidden = true;
  pickedLinkList.replaceChildren();
  showPickedButton.classList.remove("is-active");
}

function initShowPickedButton() {
  categoriesList.addEventListener("change", updateShowPickedEnabled);
  namesList.addEventListener("change", updateShowPickedEnabled);
  updateShowPickedEnabled();
  showPickedButton.addEventListener("click", () => {
    if (showPickedButton.disabled) return;
    showPickedLinks({ scrollToTitle: true });
  });
}

function updateShowPickedEnabled() {
  const anyChecked =
    getCheckedLabels(categoriesList).length > 0 || getCheckedLabels(namesList).length > 0;
  showPickedButton.disabled = !anyChecked;
}

async function showPickedLinks({ scrollToTitle }) {
  if (!window.LinkListFeature || !window.LinkRecords) {
    return;
  }

  showPickedButton.classList.add("is-active");

  const token = ++pickedLoadGeneration;
  const expandedUrl = LinkListFeature.getExpandedUrl();
  const response = await LinkRecords.send({
    type: LinkRecords.GET_PICKED_FORMS,
    categories: getCheckedLabels(categoriesList),
    names: getCheckedLabels(namesList),
    sortMode,
  });

  if (token !== pickedLoadGeneration) {
    return;
  }

  const picked = response?.ok ? response.data : null;
  const groups = picked ? picked.list : [];

  pickedLinksSection.hidden = false;
  displayPickedGroups(groups);

  if (expandedUrl) {
    LinkListFeature.expandByUrl(expandedUrl);
  }

  if (scrollToTitle) {
    pickedLinksTitle.scrollIntoView({ behavior: "smooth", block: "start" });
  } else if (picked?.scroll === -1) {
    pickedLinksTitle.scrollIntoView({ block: "start" });
  } else if (picked) {
    UiState.restoreScroll({ scroll: picked.scroll });
  }
}

function displayPickedGroups(groups) {
  pickedFormsByUrl = new Map();

  groups.forEach((group) => {
    group.forms.forEach((form) => {
      pickedFormsByUrl.set(form.url, form);
    });
  });

  LinkListFeature.render(
    pickedLinkList,
    groups.map((group) => ({
      label: group.label,
      urls: group.forms.map(LinkRecords.toLinkItem),
    })),
    {
      groupLabels: true,
      onRemoveClick: onPickedLinkRemoveClick,
      getLinkDetails: (itemData) => LinkRecords.toLinkDetails(pickedFormsByUrl.get(itemData.url)),
    }
  );
}

function getCheckedLabels(listElement) {
  return Array.from(listElement.querySelectorAll('input[type="checkbox"]:checked')).map(
    (checkbox) => checkbox.parentElement.textContent.trim()
  );
}

function createCheckListItem(label) {
  const listItem = document.createElement("li");

  const itemLabel = document.createElement("label");
  itemLabel.className = "check-list__item";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";

  itemLabel.appendChild(checkbox);
  itemLabel.appendChild(document.createTextNode(label));
  listItem.appendChild(itemLabel);

  return listItem;
}

async function onPickedLinkRemoveClick(itemData) {
  const form = pickedFormsByUrl.get(itemData.url);

  if (!form) {
    return;
  }

  await LinkRecords.send({ type: LinkRecords.REMOVE_FORM, url: itemData.url });
}
