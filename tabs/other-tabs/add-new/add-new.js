import { createSharedFormPanel } from "../../../ui-components/shared-form-panel/shared-form-panel.js";
import { createSaveStatus, showSaveStatus } from "../../../features/forms/form-status.js";
import { createUrlValue, initAddUrl } from "../../../features/forms/url.js";
import { populatePanel, clearPanel, makeFormObj, initFormEnter } from "../../../features/forms/form-ui.js";
import { getDraftObj, saveDraftObj, saveFormObj } from "../../../features/forms/form-data.js";
import { UiState } from "../../../features/ui-state/ui-state.js";

const SETTINGS_VIEW = "ponnew-settings-view";

let tabState = {}; //for savestate for child class
let addNewForm = null;
let keepDraftCleared = false; //why

async function onOpenSaveState() {
  tabState = window.parent?.saveState?.Settings?.addNew ?? {};
  await onOpenDraft();
}

async function onCloseSaveState() {
  await onCloseDraft();
  const settings = window.parent?.saveState?.Settings ?? {};
  return {
    ...settings,
    open: "addNew",
    addNew: {
      scroll: document.scrollingElement?.scrollTop ?? 0,
    },
  };
}

UiState.onSaveClose(onCloseSaveState);

init();

async function init() {
  try {
    document.getElementById("add-new-back-btn").addEventListener("click", onBackClick);
    await onOpenSaveState();
    UiState.restoreScroll(tabState.scroll);
  } finally {
    UiState.reveal();
  }
}

async function onBackClick() {
  await onCloseDraft();
  if (window.parent?.saveState?.Settings) {
    window.parent.saveState.Settings.open = "settings";
    window.parent.saveState.Settings.addNew = {
      scroll: document.scrollingElement?.scrollTop ?? 0,
    };
  }

  window.parent.postMessage({ type: SETTINGS_VIEW, view: "settings" }, "*");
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

function createAddForm() {
  const panel = document.createElement("section");
  panel.className = "add-item-panel";
  panel.setAttribute("aria-label", "Add new item");

  const shared = createSharedFormPanel(
    {
      url: "URL",
      names: "Names",
      categories: "Categories",
      description: "Description",
      rating: "Rating",
    },
    false
  );

  const actions = createActionRow("Add", "Clear");
  const status = createSaveStatus();

  shared.actions.appendChild(actions.row);
  shared.actions.appendChild(status.line);
  panel.appendChild(shared.element);

  return {
    panel,
    shared,
    url: shared.url,
    addButton: actions.primary,
    clearButton: actions.secondary,
    status,
  };
}

function createActionRow(primaryText, secondaryText) {
  const row = document.createElement("div");
  row.className = "action-row";
  const primary = createButton(primaryText, "action-btn");
  const secondary = createButton(secondaryText, "action-btn action-btn--secondary");
  row.appendChild(primary);
  row.appendChild(secondary);
  return { row, primary, secondary };
}

function createButton(text, className) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  return button;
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

  initFormEnter(form.shared, form.addButton, true);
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

  if (response == null) {
    showSaveStatus(form.status, "save-failed");
    return false;
  } else if (!response) {
    showSaveStatus(form.status, "already-added");
    return false;
  }

  await clearPanel(form.shared);
  showSaveStatus(form.status, "saved");
  return true;
}

