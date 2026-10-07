import "../../../features/link-list/link-list-host.js";
import "../../../features/link-list/link-list.js";
import "../../../features/link-list/link-records.js";
import "../../../features/ui-state/ui-state.js";

const SHOW_SORT = "ponnew-show-sort";

const linkList = document.getElementById("link-list");

async function onOpenSaveState() {
  if (didRestoreShowAll || !window.UiState) return;

  didRestoreShowAll = true;

  const expandedUrl = window.parent?.tabState?.expandedUrl ?? "";
  if (!expandedUrl || !window.LinkListFeature) return;
  LinkListFeature.expandByUrl(expandedUrl);
}

async function onCloseSaveState() {
  await window.LinkDetailsFeature?.saveDraftIfOpen?.();
  await LinkRecords.send({
    type: LinkRecords.SET_SCROLL_POS,
    scroll: {
      showAll: document.scrollingElement?.scrollTop ?? 0,
    },
  });
  return {};
}

window.UiState?.onSaveClose(onCloseSaveState);

let formsByUrl = new Map();
let didRestoreShowAll = false;
let sortMode = "rating";
let sortModeFromParent = false;
let didStartLoad = false;
let loadGeneration = 0;

init();

async function init() {
  try {
    if (!window.LinkListFeature || !window.LinkRecords) {
      return;
    }

    window.addEventListener("message", onParentMessage);

    if (!sortModeFromParent) {
      sortMode = await resolveSortMode();
    }

    LinkRecords.onChanged(loadAndDisplayForms);
    didStartLoad = true;
    await loadAndDisplayForms();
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

  if (didStartLoad) {
    applySortReload();
  }
}

async function applySortReload() {
  try {
    await window.LinkDetailsFeature?.flushOpenEdit?.({ silent: true });
  } catch (_error) {
    // The list is about to rebuild anyway.
  }

  await loadAndDisplayForms();
}

async function loadAndDisplayForms() {
  const token = ++loadGeneration;
  const expandedUrl = LinkListFeature.getExpandedUrl();
  const response = await LinkRecords.send({ type: LinkRecords.GET_ALL_FORMS, sortMode });

  if (token !== loadGeneration) {
    return;
  }

  const payload = response?.ok ? response.data : null;
  const forms = payload ? payload.list : [];

  formsByUrl = new Map(forms.map((form) => [form.url, form]));

  LinkListFeature.render(linkList, forms.map(LinkRecords.toLinkItem), {
    onRemoveClick: onLinkRemoveClick,
    getLinkDetails: (itemData) => LinkRecords.toLinkDetails(formsByUrl.get(itemData.url)),
  });

  if (payload) UiState.restoreScroll({ scroll: payload.scroll });

  if (expandedUrl) {
    LinkListFeature.expandByUrl(expandedUrl);
  }

  showEmptyMessage(forms.length === 0);
  await onOpenSaveState();
}

async function onLinkRemoveClick(itemData) {
  const form = formsByUrl.get(itemData.url);

  if (!form) {
    return;
  }

  await LinkRecords.send({ type: LinkRecords.REMOVE_FORM, url: itemData.url });
}

function showEmptyMessage(isEmpty) {
  let emptyMessage = document.getElementById("link-list-empty");

  if (!isEmpty) {
    emptyMessage?.remove();
    return;
  }

  if (emptyMessage) {
    return;
  }

  emptyMessage = document.createElement("p");
  emptyMessage.id = "link-list-empty";
  emptyMessage.className = "link-list-empty";
  emptyMessage.textContent = "No links saved yet. Add one from Add Links in Settings.";
  linkList.insertAdjacentElement("afterend", emptyMessage);
}
