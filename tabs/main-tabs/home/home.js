import { addCurrentTab as saveCurrentTab, setQuickAddState } from "../../../features/forms/quick-add.js";
import "../../../features/ui-state/ui-state.js";
import { getShowFormItems } from "../../../features/forms/form-data.js";
import { getErrors, clearErrors, infoDismissed, dismissInfo } from "../../../features/notices.js";
import { createInfoPanel } from "../../../ui-components/info/info.js";
import { ShowForm } from "../../../ui-components/show-form/show-form.js";

const EXTENSION_NAME = "PonNew";

const EXAMPLE_INFO_LINES = [
  "Welcome to PonNew.",
  "Tutorial: www.example.com/tutorial",
  "Update notes and tips will show up here.",
];

const homeExtensionTitle = document.getElementById("home-extension-title");
const privateButton = document.getElementById("private-btn");
const homeSiteDetails = document.querySelector(".home-site-details");
const homeLinkDetails = document.getElementById("home-link-details");
let homeForm = null;

let tabState = {};
function onOpenSaveState() {
  tabState = window.parent?.saveState?.home ?? {};
}

function saveHomeForm() {
  return true;
}

async function onCloseSaveState() {
  tabState.scroll = document.scrollingElement?.scrollTop ?? 0;
  if (homeForm) await homeForm.saveStateEdit();
  return tabState;
}

window.UiState?.onSaveClose(onCloseSaveState);

init();

async function init() {
  onOpenSaveState();

  try {
    homeExtensionTitle.textContent = EXTENSION_NAME;
    await initWarningPanel();
    initPrivateButton();
    initAddTab();
    await initInfoPanel();
    initHomeLinkDetails();
    await showCurrentTabDetails();
    await restoreHomeState();
  } finally {
    window.UiState?.reveal();
  }
}

async function restoreHomeState() {
  if (window.UiState) window.UiState.restoreScroll(tabState.scroll);
}

function initPrivateButton() {
  privateButton.addEventListener("click", onPrivateButtonClick);
  refreshPrivateButton();
}

async function onPrivateButtonClick() {
  if (!privateButton.disabled) {
    await sendBackgroundMessage({ type: OPEN_PRIVATE_WINDOW });
    await refreshPrivateButton();
  }
}

async function refreshPrivateButton() {
  const response = await sendBackgroundMessage({ type: GET_PRIVATE_WINDOW_STATE });
  const isCurrent = Boolean(response?.isCurrent);

  privateButton.disabled = isCurrent;
  privateButton.setAttribute("aria-disabled", String(isCurrent));
  privateButton.title = isCurrent ? "Already in this extension's private window" : "";
}

//warning message code--------------------
async function initWarningPanel() {
  const warnings = await getErrors();
  const lines = warningLines(warnings?.lines);
  if (lines) {
    const warning = createInfoPanel({
      title: warningTitle(warnings.count),
      kind: "warning",
      lines,
      size: "max",
      onClose: clearErrors,
    });
    document.querySelector(".home-actions").after(warning.element);
  }
}

function warningTitle(count) {
  const total = Number(count) || 0;
  return total === 1 ? "1 warning" : `${total} warnings`;
}

function warningLines(errors) {
  if (!Array.isArray(errors)) {
    return null;
  }

  const lines = errors.map((line) => String(line ?? ""));
  if (!lines.some((line) => line.trim())) return null;
  return lines;
}

async function initInfoPanel() {
  const dismissed = await infoDismissed();
  if (!dismissed) {
    const info = createInfoPanel({
      title: "Info",
      kind: "info",
      lines: EXAMPLE_INFO_LINES,
      size: "88px",
      onClose: dismissInfo,
    });
    homeSiteDetails.before(info.element);
  }
}

function initAddTab() {
  document.getElementById("current-tab-quick-add").addEventListener("click", () => {
    addCurrentTab();
  });
}

function addCurrentTab() {
  return saveCurrentTab().then((shortUrl) => {
    if (shortUrl) return openHomeForm(shortUrl);
  });
}

function initHomeLinkDetails() {
  onBackgroundMessage(UPDATE_LINKS, onLinkChange);
}

function onLinkChange(message) {
  const actions = message.update.h ?? null;
  if (actions !== null) {
    for (let index = 0; index < actions.length; index++) {
      if (actions[index][0] === "set deleted") removeHomeForm();
    }
  }
}

function showCurrentTabDetails() {
  return getCurrentUrl().then((currentUrl) => {
    if (currentUrl) {
      return getShowFormItems(currentUrl).then((items) => {
        setQuickAddState(items.form !== null);
        if (items.form !== null) return openHomeForm(currentUrl, items);
        removeHomeForm();
      });
    } else {
      setQuickAddState(false);
      removeHomeForm();
    }
  });
}

function openHomeForm(url, items = null) {
  homeLinkDetails.replaceChildren();
  homeLinkDetails.classList.remove("show-form", "expanded-view", "is-open");
  return ShowForm.open(saveHomeForm, homeLinkDetails, { items }, url, "h").then((showForm) => {
    homeForm = showForm;
    return showForm;
  });
}

function removeHomeForm() {
  if (homeForm) homeForm.tuck(false);
  homeLinkDetails.replaceChildren();
  homeLinkDetails.classList.remove("show-form", "expanded-view", "is-open");
  homeForm = null;
  setQuickAddState(false);
}

