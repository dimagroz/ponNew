import { saveFormObj } from "../../../features/forms/form-data.js";
import "../../../features/link-list/link-records.js";
import "../../../features/storage-file/storage-file.js";
import "../../../features/ui-state/ui-state.js";

const SETTINGS_VIEW = "ponnew-settings-view";
const POPUP_SIZE = "ponnew-set-popup-size";
const POPUP_SIZE_STORAGE_KEY = "ponnew-popup-size";
const POPUP_SIZE_ORDER = ["small", "medium", "large"];
const FILTER_MODES = ["Hide", "Delete"];

const EXAMPLE_INFO_LINES = [
  "Welcome to PonNew.",
  "Tutorial: www.example.com/tutorial",
  "Update notes and tips will show up here.",
];

const EXAMPLE_ABOUT_LINES = [
  "About — placeholder text for extension documentation.",
  "Usage tips and FAQs will appear here later.",
];

const filterModeToggle = document.getElementById("filter-mode-toggle");
const filterModeInput = document.getElementById("filter-mode-input");
const filterModeWord = document.getElementById("filter-mode-word");
const openPrivateToggle = document.getElementById("open-private-toggle");
const openPrivateInput = document.getElementById("open-private-input");
const closePrivateToggle = document.getElementById("close-private-toggle");
const closePrivateInput = document.getElementById("close-private-input");
const hideRemovedVideosToggle = document.getElementById("hide-removed-videos-toggle");
const hideRemovedVideosInput = document.getElementById("hide-removed-videos-input");
const updateRedirectToggle = document.getElementById("update-redirect-toggle");
const updateRedirectInput = document.getElementById("update-redirect-input");
const viewStorageButton = document.getElementById("view-storage-btn");
const saveStorageButton = document.getElementById("save-storage-btn");
const addNewButton = document.getElementById("add-new-btn");
const addFileButton = document.getElementById("add-file-btn");
const addFileInput = document.getElementById("add-file-input");
const storageFileStatus = document.getElementById("storage-file-status");
const syncStorageToggle = document.getElementById("sync-storage-toggle");
const syncStorageInput = document.getElementById("sync-storage-input");
const addPasswordButton = document.getElementById("add-password-btn");
const changePasswordButton = document.getElementById("change-password-btn");
const passwordForm = document.getElementById("password-form");
const passwordInput1 = document.getElementById("password-input-1");
const passwordInput2 = document.getElementById("password-input-2");
const setPasswordButton = document.getElementById("set-password-btn");
const passwordStatus = document.getElementById("password-status");
const popupSizeSlider = document.getElementById("popup-size-slider");
const settingsInfoPanel = document.getElementById("settings-info-panel");
const settingsInfoToggle = document.getElementById("settings-info-toggle");
const settingsInfoList = document.getElementById("settings-info-list");
const settingsAboutPanel = document.getElementById("settings-about-panel");
const settingsAboutToggle = document.getElementById("settings-about-toggle");
const settingsAboutList = document.getElementById("settings-about-list");

let tabState = {};

function onOpenSaveState() {
  tabState = window.parent?.saveState?.Settings ?? {};
}

function onCloseSaveState() {
  tabState.scroll = document.scrollingElement?.scrollTop ?? 0;
  tabState.open = "settings";
  return tabState;
}

window.UiState?.onSaveClose(onCloseSaveState);

let filterMode = "Hide";
let hasPassword = false;
let passwordFormMode = "";

init();

async function init() {
  onOpenSaveState();

  try {
    await restoreUserSettings();
    initToggle(filterModeToggle, filterModeInput, onFilterModeToggle);
    initFilterModeWord();
    initToggle(openPrivateToggle, openPrivateInput, onOpenPrivateToggle);
    initToggle(closePrivateToggle, closePrivateInput, onClosePrivateToggle);
    initToggle(hideRemovedVideosToggle, hideRemovedVideosInput, onHideRemovedVideosToggle);
    initToggle(updateRedirectToggle, updateRedirectInput, onUpdateRedirectToggle);
    initStorageButtons();
    initToggle(syncStorageToggle, syncStorageInput, onSyncStorageToggle);
    await restorePasswordButtons();
    initPasswordButtons();
    initPopupSizeSlider();
    initExpandSection(settingsInfoPanel, settingsInfoToggle);
    initExpandSection(settingsAboutPanel, settingsAboutToggle);
    displayInfoLines(settingsInfoList, EXAMPLE_INFO_LINES);
    displayInfoLines(settingsAboutList, EXAMPLE_ABOUT_LINES);
    syncPopupSizeSliderFromStorage();
    applyPopupSize(getStoredPopupSize());
    await restoreSettingsState();
  } finally {
    window.UiState?.reveal();
  }
}

async function restoreUserSettings() {
  if (!window.LinkRecords) {
    return;
  }

  const response = await LinkRecords.send({ type: LinkRecords.GET_USER_SETTINGS });
  const settings = response?.ok ? response.data ?? {} : {};
  const automaticResponse = await LinkRecords.send({
    type: LinkRecords.GET_USER_SETTINGS,
    bunch: "automatic",
  });
  const automatic = automaticResponse?.ok ? automaticResponse.data ?? {} : {};

  filterModeInput.checked = Boolean(settings.filterUsing);
  openPrivateInput.checked = Boolean(automatic.autoPrivate);
  closePrivateInput.checked = Boolean(automatic.closePrivate);
  hideRemovedVideosInput.checked = Boolean(automatic.hideRemoved);
  updateRedirectInput.checked = Boolean(automatic.updateRedirect);
  syncStorageInput.checked = Boolean(settings.syncStorage);
  setFilterModeWord(settings.filterMode === "Delete" ? "Delete" : "Hide");
}

async function restoreSettingsState() {
  if (!window.UiState) {
    return;
  }

  UiState.restoreScroll(tabState);
}

function initToggle(toggleElement, inputElement, handler) {
  toggleElement.classList.toggle("is-on", inputElement.checked);

  inputElement.addEventListener("change", () => {
    toggleElement.classList.toggle("is-on", inputElement.checked);
    handler(inputElement.checked);
  });
}

function initFilterModeWord() {
  setFilterModeWord(filterMode);

  filterModeWord.addEventListener("click", (event) => {
    event.preventDefault();
    const nextIndex = (FILTER_MODES.indexOf(filterMode) + 1) % FILTER_MODES.length;
    setFilterModeWord(FILTER_MODES[nextIndex]);
    onFilterModeWordClick(filterMode);
  });
}

function setFilterModeWord(mode) {
  filterMode = mode;
  filterModeWord.textContent = mode;
}

function initStorageButtons() {
  viewStorageButton.addEventListener("click", onViewStorageClick);
  saveStorageButton.addEventListener("click", onSaveStorageClick);
  addNewButton.addEventListener("click", onAddNewClick);
  addFileButton.addEventListener("click", () => addFileInput.click());
  addFileInput.addEventListener("change", onAddFileChosen);
}

function initPasswordButtons() {
  addPasswordButton.addEventListener("click", onAddOrRemovePasswordClick);
  changePasswordButton.addEventListener("click", onChangePasswordClick);
  setPasswordButton.addEventListener("click", onSetPasswordClick);
  passwordInput1.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      passwordInput2.focus();
    }
  });
  passwordInput2.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onSetPasswordClick();
    }
  });
}

async function restorePasswordButtons() {
  if (!window.LinkRecords) {
    return;
  }

  const response = await LinkRecords.send({ type: LinkRecords.HAS_PASSWORD });
  hasPassword = Boolean(response?.ok && response.data?.hasPassword);
  renderPasswordButtons();
}

function renderPasswordButtons() {
  passwordFormMode = "";
  passwordForm.hidden = true;
  passwordInput1.value = "";
  passwordInput2.value = "";
  setPasswordStatus("");
  changePasswordButton.hidden = !hasPassword;
  changePasswordButton.textContent = "Change Password";
  addPasswordButton.textContent = hasPassword ? "Remove Password" : "Add Password";
}

function showPasswordForm(mode) {
  passwordFormMode = mode;
  passwordForm.hidden = false;
  passwordInput1.value = "";
  passwordInput2.value = "";
  setPasswordStatus("");
  passwordInput1.focus();
}

async function onAddOrRemovePasswordClick() {
  if (hasPassword) {
    await removeStoredPassword();
    return;
  }

  if (passwordFormMode === "add") {
    renderPasswordButtons();
    return;
  }

  showPasswordForm("add");
  addPasswordButton.textContent = "Cancel";
}

function onChangePasswordClick() {
  if (passwordFormMode === "change") {
    renderPasswordButtons();
    return;
  }

  showPasswordForm("change");
  changePasswordButton.textContent = "Cancel";
  addPasswordButton.textContent = "Remove Password";
}

async function removeStoredPassword() {
  if (!window.LinkRecords) {
    return;
  }

  const response = await LinkRecords.send({ type: LinkRecords.REMOVE_PASSWORD });
  if (!response?.ok || !response.data) {
    return;
  }

  hasPassword = false;
  renderPasswordButtons();
}

async function onSetPasswordClick() {
  const first = passwordInput1.value;
  const second = passwordInput2.value;

  if (!first || !second) {
    setPasswordStatus("fill both inputs with the same password");
    return;
  }

  if (first !== second) {
    setPasswordStatus("Passwords don't match");
    return;
  }

  const response = await LinkRecords.send({
    type: LinkRecords.SET_PASSWORD,
    password: first,
  });

  if (!response?.ok || !response.data) {
    setPasswordStatus("Failed to Add Password");
    return;
  }

  hasPassword = true;
  renderPasswordButtons();
}

function setPasswordStatus(message) {
  passwordStatus.hidden = !message;
  passwordStatus.textContent = message || "";
  passwordStatus.classList.toggle("is-error", Boolean(message));
}

function initPopupSizeSlider() {
  popupSizeSlider.addEventListener("change", () => {
    const sizeId = POPUP_SIZE_ORDER[Number(popupSizeSlider.value)];
    popupSizeSlider.setAttribute("aria-valuenow", popupSizeSlider.value);
    applyPopupSize(sizeId);
  });
}

function initExpandSection(panelElement, toggleButton) {
  panelElement.classList.add("is-collapsed");
  toggleButton.setAttribute("aria-expanded", "false");

  toggleButton.addEventListener("click", () => {
    const isCollapsed = panelElement.classList.toggle("is-collapsed");
    toggleButton.setAttribute("aria-expanded", String(!isCollapsed));
  });
}

function syncPopupSizeSliderFromStorage() {
  const storedSize = getStoredPopupSize();
  const sizeIndex = POPUP_SIZE_ORDER.indexOf(storedSize);
  popupSizeSlider.value = String(sizeIndex >= 0 ? sizeIndex : 1);
  popupSizeSlider.setAttribute("aria-valuenow", popupSizeSlider.value);
}

function applyPopupSize(sizeId) {
  if (!POPUP_SIZE_ORDER.includes(sizeId)) {
    return;
  }

  localStorage.setItem(POPUP_SIZE_STORAGE_KEY, sizeId);

  if (window.parent !== window) {
    window.parent.postMessage(
      {
        type: POPUP_SIZE,
        size: sizeId,
      },
      "*"
    );
  }
}

function getStoredPopupSize() {
  const stored = localStorage.getItem(POPUP_SIZE_STORAGE_KEY);
  if (POPUP_SIZE_ORDER.includes(stored)) {
    return stored;
  }

  return "medium";
}

function displayInfoLines(listElement, lines) {
  listElement.replaceChildren();

  if (!Array.isArray(lines)) {
    return;
  }

  lines.forEach((line) => {
    const listItem = document.createElement("li");
    listItem.className = "settings-expand__item";
    listItem.textContent = String(line);
    listElement.appendChild(listItem);
  });
}

function persistUserSetting(key, value, bunch) {
  if (!window.LinkRecords) {
    return;
  }

  LinkRecords.send({
    type: LinkRecords.SET_USER_SETTING,
    bunch,
    key,
    value,
  });
}

function onFilterModeToggle(enabled) {
  persistUserSetting("filterUsing", Boolean(enabled));
}

function onFilterModeWordClick(mode) {
  persistUserSetting("filterMode", mode === "Delete" ? "Delete" : "Hide");
}

async function onOpenPrivateToggle(enabled) {
  persistUserSetting("autoPrivate", Boolean(enabled), "automatic");
}

function onClosePrivateToggle(enabled) {
  persistUserSetting("closePrivate", Boolean(enabled), "automatic");
}

function onHideRemovedVideosToggle(enabled) {
  persistUserSetting("hideRemoved", Boolean(enabled), "automatic");
}

function onUpdateRedirectToggle(enabled) {
  persistUserSetting("updateRedirect", Boolean(enabled), "automatic");
}

function onViewStorageClick() {
  if (window.parent?.saveState?.Settings) {
    window.parent.saveState.Settings.scroll = document.scrollingElement?.scrollTop ?? 0;
    window.parent.saveState.Settings.open = "storage";
  }

  window.parent.postMessage({ type: SETTINGS_VIEW, view: "storage" }, "*");
}

function onAddNewClick() {
  if (window.parent?.saveState?.Settings) {
    window.parent.saveState.Settings.scroll = document.scrollingElement?.scrollTop ?? 0;
    window.parent.saveState.Settings.open = "addNew";
  }

  window.parent.postMessage({ type: SETTINGS_VIEW, view: "addNew" }, "*");
}

async function onSaveStorageClick() {
  if (!window.LinkRecords || !window.StorageFile) {
    return;
  }

  const response = await LinkRecords.send({ type: LinkRecords.GET_STORAGE_FORMS });
  const forms = response?.ok ? response.data ?? [] : [];
  StorageFile.download(StorageFile.encode(forms));
}

async function onAddFileChosen(event) {
  const file = event.target.files?.[0];
  event.target.value = "";

  if (!file || !window.StorageFile) {
    return;
  }

  const parsed = await StorageFile.readFile(file);

  if (parsed.error) {
    setStorageFileStatus(parsed.error, true);
    return;
  }

  const parsedForms = parsed.forms ?? [];

  if (parsedForms.length === 0) {
    setStorageFileStatus("No links in file", true);
    return;
  }

  let added = 0;
  const rejected = [];

  for (const raw of parsedForms) {
    const response = await saveFormObj(raw);
    if (response?.ok && response.data) added += 1;
    else rejected.push(raw.url || "");
  }

  if (added === 0 && rejected.length === 0) {
    setStorageFileStatus("No links added", true);
    return;
  }

  if (rejected.length > 0) {
    setStorageFileStatus(`rejected links\n${rejected.join("\n")}`, true);
    return;
  }

  setStorageFileStatus("All links added", false);
}

function setStorageFileStatus(message, isError) {
  storageFileStatus.hidden = !message;
  storageFileStatus.textContent = message || "";
  storageFileStatus.classList.toggle("is-error", Boolean(isError));
}

function onSyncStorageToggle(enabled) {
  persistUserSetting("syncStorage", Boolean(enabled));
}
