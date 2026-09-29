import { createAddForm } from "../../features/forms/addNew-features/addNew-form.js";
import { showSaveStatus } from "../../features/forms/addNew-features/form-status.js";
import { createUrlValue, initAddUrl } from "../../features/forms/addNew-features/url.js";
import { populatePanel, clearPanel, makeFormObj, initEnterNavigation } from "../../features/forms/shared/form-ui.js";
import { getDraftObj, saveDraftObj, saveFormObj } from "../../features/forms/shared/form-data.js";
import "../../features/ui-state/ui-state.js"; //import specific functions

let tabState = {}; //for savestate for child class
let addNewForm = null;
let keepDraftCleared = false; //why

async function onOpenSaveState() {
  tabState = window.parent?.saveState?.AddNew ?? {}; //leaves it blank
  await onOpenDraft();
}

async function onCloseSaveState() {
  await onCloseDraft();
  tabState.scroll = document.scrollingElement?.scrollTop ?? 0; //null or undefined
  return tabState;
}

window.UiState?.onSaveClose(onCloseSaveState); //what is window.UiState and onSaveClose

init();

async function init() {
  try {
    await onOpenSaveState();

    if (!window.UiState) {
      return;
    }

    UiState.restoreScroll(tabState);
  } finally {
    window.UiState?.reveal();
  }
}

function onOpenDraft() {
  const root = document.getElementById("add-item-root");
  root.replaceChildren();
  const mounted = mountAddForm(root);
  addNewForm = mounted.form;
  return getDraftObj("addNew").then((draft) => {
    if (draft?.url) mounted.urlValue.setValue(draft.url);
    populatePanel(addNewForm.shared, draft ?? {});
  });
}

function onCloseDraft() {
  if (!addNewForm) {
    return Promise.resolve();
  }

  if (keepDraftCleared) {
    return sendBackgroundMessage({ type: DISCARD_ADD_NEW_DRAFT });
  }

  return saveDraftObj("addNew", snapshotAddForm(addNewForm));
}

function mountAddForm(root) {
  const form = createAddForm();
  const urlValue = createUrlValue(form.url.input);
  root.appendChild(form.panel);

  const valueBoxes = {
    names: form.shared.names,
    categories: form.shared.categories,
    rating: { getValue: () => form.shared.rating.textContent.trim() },
    description: { getValue: () => form.shared.description.textContent.trim() },
  };

  initEnterNavigation([
    form.url.input,
    form.shared.names.field,
    form.shared.categories.field,
    form.shared.rating,
    form.shared.description,
    form.addButton,
  ]);
  initAddUrl(form.url, form.panel, valueBoxes, true);

  form.addButton.addEventListener("click", async () => {
    const saved = await submitAddForm(form, urlValue);
    if (saved) {
      keepDraftCleared = true;
      await sendBackgroundMessage({ type: DISCARD_ADD_NEW_DRAFT });
    }
  });

  form.clearButton.addEventListener("click", () => {
    keepDraftCleared = false;
    clearPanel(form.shared);
    showSaveStatus(form.status);
  });

  return { form, urlValue };
}

function snapshotAddForm(form) {
  return {
    url: form.url.input.textContent.trim(),
    ...makeFormObj(form.shared),
  };
}

async function submitAddForm(form, urlValue) {
  const values = {
    url: urlValue.getValue(),
    ...makeFormObj(form.shared),
  };

  if (!values.url) {
    showSaveStatus(form.status, "missing-url");
    return false;
  }

  const response = await saveFormObj(values);

  if (!response?.ok) {
    showSaveStatus(form.status, "save-failed");
    return false;
  }

  if (!response.data) {
    showSaveStatus(form.status, "already-added");
    return false;
  }

  await clearPanel(form.shared);
  showSaveStatus(form.status, "saved");
  return true;
}

