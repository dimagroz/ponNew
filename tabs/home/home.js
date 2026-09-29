import "../../features/forms/quick-add.js";
import "../../features/link-details/link-details.js";
import "../../features/link-list/link-records.js";
import "../../features/ui-state/ui-state.js";

const EXTENSION_NAME = "PonNew";

const EXAMPLE_INFO_LINES = [
  "Welcome to PonNew.",
  "Tutorial: www.example.com/tutorial",
  "Update notes and tips will show up here.",
];

const homeExtensionTitle = document.getElementById("home-extension-title");
const skipPartsToggle = document.getElementById("skip-parts-toggle");
const skipPartsInput = document.getElementById("skip-parts-input");
const filterButton = document.getElementById("filter-btn");
const privateButton = document.getElementById("private-btn");
const homeInfoPanel = document.getElementById("home-info-panel");
const homeInfoCloseButton = document.getElementById("home-info-close-btn");
const homeInfoList = document.getElementById("home-info-list");
const homeLinkDetails = document.getElementById("home-link-details");

let tabState = {};

function onOpenSaveState() {
  tabState = window.parent?.saveState?.home ?? {};
}

function onCloseSaveState() {
  tabState = {
    scroll: document.scrollingElement?.scrollTop ?? 0,
  };
  return tabState;
}

window.UiState?.onSaveClose(onCloseSaveState);

init();

async function init() {
  onOpenSaveState();

  try {
    homeExtensionTitle.textContent = EXTENSION_NAME;
    initSkipPartsToggle();
    initFilterButton();
    initPrivateButton();
    initQuickAdd();
    initInfoPanel();
    initHomeLinkDetails();
    displayHomeInfoLines(EXAMPLE_INFO_LINES);
    await restoreSkipPartsToggle();
    await restoreInfoPanel();
    await showCurrentTabDetails();
    await restoreHomeState();
  } finally {
    window.UiState?.reveal();
  }
}

async function restoreHomeState() {
  if (window.UiState) UiState.restoreScroll(tabState);
  await window.LinkDetailsFeature?.openEditForDraft?.(homeLinkDetails);
}

async function restoreSkipPartsToggle() {
  if (!window.LinkRecords) {
    return;
  }

  const response = await LinkRecords.send({ type: LinkRecords.GET_USER_SETTINGS });
  const skipParts = Boolean(response?.ok && response.data?.skipParts);

  skipPartsInput.checked = skipParts;
  skipPartsToggle.classList.toggle("is-on", skipParts);

  if (window.LinkDetailsFeature) {
    LinkDetailsFeature.setSkipPartsEnabled(homeLinkDetails, skipParts);
  }
}

async function restoreInfoPanel() {
  if (!window.LinkRecords) {
    return;
  }

  const response = await LinkRecords.send({ type: GET_INFO_DISMISSED });
  if (response?.ok && response.data) {
    homeInfoPanel.hidden = true;
  }
}

function initSkipPartsToggle() {
  skipPartsInput.addEventListener("change", () => {
    skipPartsToggle.classList.toggle("is-on", skipPartsInput.checked);
    if (window.LinkDetailsFeature) {
      LinkDetailsFeature.setSkipPartsEnabled(homeLinkDetails, skipPartsInput.checked);
    }
    onSkipPartsToggle(skipPartsInput.checked);
    persistSkipParts(skipPartsInput.checked);
  });
}

function persistSkipParts(enabled) {
  if (!window.LinkRecords) {
    return;
  }

  LinkRecords.send({
    type: LinkRecords.SET_USER_SETTING,
    key: "skipParts",
    value: Boolean(enabled),
  });
}

function initFilterButton() {
  filterButton.addEventListener("click", () => {
    onFilterClick();
  });
}

function initPrivateButton() {
  privateButton.addEventListener("click", onPrivateButtonClick);
  refreshPrivateButton();
}

async function onPrivateButtonClick() {
  if (privateButton.disabled) {
    return;
  }

  const windowId = window.LinkRecords ? await LinkRecords.getCurrentWindowId() : null;
  await LinkRecords.send({ type: LinkRecords.OPEN_PRIVATE_WINDOW, windowId });
  await refreshPrivateButton();
}

async function refreshPrivateButton() {
  if (!window.LinkRecords) {
    return;
  }

  const windowId = await LinkRecords.getCurrentWindowId();
  const response = await LinkRecords.send({
    type: LinkRecords.GET_PRIVATE_WINDOW_STATE,
    windowId,
  });
  const isCurrent = Boolean(response?.ok && response.data?.isCurrent);

  privateButton.disabled = isCurrent;
  privateButton.setAttribute("aria-disabled", String(isCurrent));
  privateButton.title = isCurrent ? "Already in this extension's private window" : "";
}

function initInfoPanel() {
  homeInfoCloseButton.addEventListener("click", () => {
    homeInfoPanel.hidden = true;
    onInfoPanelClose();
  });
}

function initHomeLinkDetails() {
  if (!window.LinkDetailsFeature || !window.LinkRecords) {
    return;
  }

  LinkRecords.onChanged(showCurrentTabDetails);
}

// Current Tab is only for sites that are already saved. An unsaved site leaves
// the area under the heading empty.
async function showCurrentTabDetails() {
  const currentUrl = await getCurrentUrl();
  const form = currentUrl ? await getCurrentForm(currentUrl) : null;

  setQuickAddState(Boolean(form));

  if (!form) {
    homeLinkDetails.replaceChildren();
    return;
  }

  LinkDetailsFeature.render(homeLinkDetails, LinkRecords.toLinkDetails(form), {
    skipPartsEnabled: skipPartsInput.checked,
  });
}

function displayHomeInfoLines(lines) {
  homeInfoList.replaceChildren();

  if (!Array.isArray(lines)) {
    return;
  }

  lines.forEach((line) => {
    const listItem = document.createElement("li");
    listItem.className = "home-info-panel__item";
    listItem.textContent = String(line);
    homeInfoList.appendChild(listItem);
  });
}

function onSkipPartsToggle(_enabled) {}

function onFilterClick() {}

function onInfoPanelClose() {
  if (!window.LinkRecords) {
    return;
  }

  LinkRecords.send({
    type: LinkRecords.SET_USER_SETTING,
    key: "infoDismissed",
    value: true,
  });
}
