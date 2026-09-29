// Home current-tab button. Saves the open tab with only its URL filled in.

import { getFormObj, saveFormObj } from "./shared/form-data.js";
import "../link-list/link-records.js";

function initQuickAdd() {
  const button = quickAddButton();
  if (!button) return;

  button.addEventListener("click", () => {
    onQuickAddClick();
  });
}

function setQuickAddState(isSaved) {
  const button = quickAddButton();
  if (!button) return;

  button.textContent = isSaved ? "(added)" : "(quick add)";
  button.disabled = isSaved;
  button.classList.toggle("is-added", isSaved);
}

async function onQuickAddClick() {
  if (!window.LinkRecords) {
    return;
  }

  const currentUrl = await getCurrentUrl();

  if (!currentUrl || (await getCurrentForm(currentUrl))) {
    return;
  }

  const response = await saveFormObj({ url: currentUrl });

  if (response?.ok && response.data) {
    LinkRecords.notifyChanged();
  }
}

async function getCurrentUrl() {
  const response = await LinkRecords.send({ type: LinkRecords.GET_CURRENT_URL });
  return response?.ok ? response.data : "";
}

function getCurrentForm(url) {
  return getFormObj(url);
}

function quickAddButton() {
  return document.getElementById("current-tab-quick-add");
}

Object.assign(globalThis, {
  initQuickAdd,
  setQuickAddState,
  getCurrentUrl,
  getCurrentForm,
});
