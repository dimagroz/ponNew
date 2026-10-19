// Home current-tab button. Saves the open tab with only its URL filled in.

import { saveFormObj } from "./form-data.js";

function initQuickAdd() {
  const button = quickAddButton();
  if (!button) return;

  button.addEventListener("click", () => {
    addCurrentTab();
  });
}

function setQuickAddState(isSaved) {
  const button = quickAddButton();
  if (!button) return;

  button.textContent = isSaved ? "(added)" : "Add Tab";
  button.disabled = isSaved;
  button.classList.toggle("is-added", isSaved);
}

function addCurrentTab() {
  return getCurrentUrl().then((url) => {
    if (url) {
      return saveFormObj({ url }).then((added) => {
        if (added === true) {
          setQuickAddState(true);
          return sendBackgroundMessage({ type: GET_URL_ID, url });
        }
      });
    }
  });
}

function quickAddButton() {
  return document.getElementById("current-tab-quick-add");
}

Object.assign(globalThis, {
  initQuickAdd,
  setQuickAddState,
  addCurrentTab,
});

export { initQuickAdd, setQuickAddState, addCurrentTab };
