import "../../../features/link-list/link-records.js";
import "../../../features/ui-state/ui-state.js";

const SETTINGS_VIEW = "ponnew-settings-view";

const backButton = document.getElementById("storage-back-btn");
const deleteCheckedButton = document.getElementById("delete-checked-btn");
const deleteAllButton = document.getElementById("delete-all-btn");
const confirmDeleteAllButton = document.getElementById("confirm-delete-all-btn");
const storageList = document.getElementById("storage-list");
const storageEmpty = document.getElementById("storage-empty");

let formsByUrl = new Map();

function onOpenSaveState() {
  const storage = window.parent?.saveState?.Settings?.storage ?? {};
  if (window.UiState) UiState.restoreScroll(storage.scroll);
}

function onCloseSaveState() {
  const settings = window.parent?.saveState?.Settings ?? {};
  return {
    ...settings,
    open: "storage",
    storage: {
      scroll: document.scrollingElement?.scrollTop ?? 0,
    },
  };
}

window.UiState?.onSaveClose(onCloseSaveState);

init();

async function init() {
  try {
    backButton.addEventListener("click", onBackClick);
    deleteCheckedButton.addEventListener("click", onDeleteCheckedClick);
    deleteAllButton.addEventListener("click", onDeleteAllClick);
    confirmDeleteAllButton.addEventListener("click", onConfirmDeleteAllClick);
    document.addEventListener("click", onDocumentClick);

    await loadStorageList();

    onOpenSaveState();
  } finally {
    window.UiState?.reveal();
  }
}

function onBackClick() {
  if (window.parent?.saveState?.Settings) {
    window.parent.saveState.Settings.open = "settings";
    window.parent.saveState.Settings.storage = {
      scroll: document.scrollingElement?.scrollTop ?? 0,
    };
  }

  window.parent.postMessage({ type: SETTINGS_VIEW, view: "settings" }, "*");
}

async function loadStorageList() {
  if (!window.LinkRecords) {
    return;
  }

  const response = await LinkRecords.send({ type: LinkRecords.GET_STORAGE_FORMS });
  const forms = response?.ok ? response.data ?? [] : [];

  formsByUrl = new Map(forms.map((form) => [form.url, form]));
  renderStorageList(forms);
  hideConfirmDelete();
}

function renderStorageList(forms) {
  storageList.replaceChildren();
  storageEmpty.hidden = forms.length > 0;
  deleteCheckedButton.disabled = true;
  deleteAllButton.disabled = forms.length === 0;

  forms.forEach((form) => {
    storageList.appendChild(createStorageRow(form));
  });
}

function createStorageRow(form) {
  const item = LinkRecords.toLinkItem(form);
  const row = document.createElement("li");
  row.className = "storage-row";
  row.classList.toggle("is-hidden", Boolean(form.hidden));
  row.dataset.url = form.url;

  const pick = document.createElement("label");
  pick.className = "storage-row__pick";

  const checkbox = document.createElement("input");
  checkbox.className = "storage-row__check";
  checkbox.type = "checkbox";
  checkbox.addEventListener("change", updateDeleteCheckedState);

  const text = document.createElement("span");
  text.className = "storage-row__text";
  text.textContent = item.text || form.url;
  text.title = item.title || form.url;

  pick.append(checkbox, text);

  const hideButton = document.createElement("button");
  hideButton.className = "storage-row__hide";
  hideButton.type = "button";
  hideButton.textContent = form.hidden ? "Show" : "Hide";
  hideButton.addEventListener("click", () => onHideRowClick(row, form, hideButton));

  row.append(pick, hideButton);
  return row;
}

function updateDeleteCheckedState() {
  deleteCheckedButton.disabled = getCheckedRows().length === 0;
}

function getCheckedRows() {
  return Array.from(storageList.querySelectorAll(".storage-row")).filter((row) => {
    return row.querySelector(".storage-row__check")?.checked;
  });
}

async function onHideRowClick(row, form, hideButton) {
  const nextHidden = !form.hidden;
  const response = await LinkRecords.send({
    type: LinkRecords.HIDE_FORM,
    url: form.url,
    hidden: nextHidden,
  });

  if (!response?.ok) {
    return;
  }

  form.hidden = nextHidden;
  row.classList.toggle("is-hidden", nextHidden);
  hideButton.textContent = nextHidden ? "Show" : "Hide";
}

async function onDeleteCheckedClick() {
  const rows = getCheckedRows();
  const urls = rows.map((row) => row.dataset.url).filter(Boolean);

  if (urls.length === 0) {
    return;
  }

  const response = await LinkRecords.send({
    type: LinkRecords.REMOVE_FORM,
    url: urls,
  });

  if (!response?.ok) {
    return;
  }

  await loadStorageList();
}

async function onDeleteAllClick(event) {
  event.stopPropagation();

  if (formsByUrl.size === 0) {
    return;
  }

  confirmDeleteAllButton.hidden = false;
}

async function onConfirmDeleteAllClick(event) {
  event.stopPropagation();

  const response = await deleteUserData();

  if (!response?.ok) {
    return;
  }

  await loadStorageList();
}

async function deleteUserData() {
  const cleared = await LinkRecords.send({ type: LinkRecords.CLEAR_LINK_DATA });
  if (!cleared?.ok) return cleared;
  return LinkRecords.send({ type: LinkRecords.DISCARD_DRAFTS });
}

function onDocumentClick(event) {
  if (event.target === deleteAllButton || event.target === confirmDeleteAllButton) {
    return;
  }

  hideConfirmDelete();
}

function hideConfirmDelete() {
  confirmDeleteAllButton.hidden = true;
}
