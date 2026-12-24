import { addCurrentTab as saveCurrentTab, setQuickAddState } from "../../../features/forms/quick-add.js";
import "../../../features/ui-state/ui-state.js";
import { getShowFormItems } from "../../../features/forms/form-data.js";
import { getErrors, clearErrors } from "../../../features/notices.js";
import { createInfoPanel } from "../../../ui-components/info/info.js";
import { ExpandedView, EXPAND_MS } from "../../../ui-animations/expanded-view/expanded-view.js";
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
    //await initInfoPanel();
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

function initInfoPanel() {
  const info = createInfoPanel({
    title: "Info",
    kind: "info",
    lines: EXAMPLE_INFO_LINES,
    size: "88px",
  });
  homeSiteDetails.before(info.element);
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
      if (actions[index][0] === "set deleted") {
        if (homeForm) homeForm.tuck(false, false);
        clearHomeForm();
      }
    }
  }
}

function showCurrentTabDetails() {
  return getCurrentUrl().then((currentUrl) => {
    if (currentUrl) {
      return getShowFormItems(currentUrl).then((items) => {
        const button = document.getElementById("current-tab-quick-add");
        button.hidden = items.cannotSave;
        setQuickAddState(items.form !== null);
        if (items.form !== null) return openHomeForm(currentUrl, items);
        removeHomeForm();
      });
    } else {
      document.getElementById("current-tab-quick-add").hidden = false;
      setQuickAddState(false);
      removeHomeForm();
    }
  });
}

function openHomeForm(url, items = null) {
  homeLinkDetails.replaceChildren();
  homeLinkDetails.classList.remove("show-form", "expanded-view", "is-open");
  const showForm = new ShowForm(homeLinkDetails, url, { items, tuck: tuckHome, save: saveHomeForm, fullOpen: false }, "h");
  homeForm = showForm;
  return showForm.ready.then(() => showForm);
}

let tuckSlides = null;

function tuckHome(open, animated = true) {
  const title = document.getElementById("home-extension-title");
  const button = document.getElementById("private-btn");
  const details = document.querySelector(".home-site-details");
  if (title && button && details) {
    if (!tuckSlides) {
      const warning = document.querySelector(".info-panel--warning");
      const info = document.querySelector(".info-panel:not(.info-panel--warning)");
      tuckSlides = {
        private: new ExpandedView(button, { slide: true }),
        warning: warning ? new ExpandedView(warning, { slide: true }) : null,
        info: info ? new ExpandedView(info, { slide: true }) : null,
        details: new ExpandedView(details, { slide: true }),
      };
    }
    const slides = [tuckSlides.private, tuckSlides.warning, tuckSlides.info, tuckSlides.details].filter((slide) => slide && slide.element.isConnected);
    const distance = tuckDistance(title, button, tuckSlides.private);
    if (open) slides.forEach((slide) => slide.slideUp(distance, animated));
    else slides.forEach((slide) => slide.slideDown(distance, animated));
    tuckSection(details, open ? distance : 0, animated);
  }
}

function tuckDistance(title, button, slide) {
  const titleBox = title.getBoundingClientRect();
  const buttonBox = button.getBoundingClientRect();
  const titleMid = titleBox.top + titleBox.height / 2;
  const buttonMid = buttonBox.top + buttonBox.height / 2 - slide.currentTranslate();
  return buttonMid - titleMid;
}

function tuckSection(section, distance, animated) {
  section.style.transition = animated ? `transform ${EXPAND_MS}ms ease, margin-bottom ${EXPAND_MS}ms ease` : "none";
  section.style.marginBottom = distance ? `${-distance}px` : "";
}

window.tuckHome = tuckHome;

function clearHomeForm() {
  homeForm = null;
  setQuickAddState(false);
  homeLinkDetails.replaceChildren();
  homeLinkDetails.classList.remove("show-form", "expanded-view", "is-open");
}

function removeHomeForm() {
  const form = homeForm;
  if (form) {
    form.tuck(false);
    return form.fullClose().then(clearHomeForm);
  } else {
    clearHomeForm();
  }
}

