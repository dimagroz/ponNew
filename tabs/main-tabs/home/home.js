import "../../../features/forms/quick-add.js";
import "../../../ui-components/link-details/link-details.js";
import "../../../features/link-list/link-records.js";
import "../../../features/ui-state/ui-state.js";
import { createInfoPanel } from "../../../ui-components/info/info.js";
import { ExpandedView, EXPAND_MS } from "../../../ui-animations/expanded-view/expanded-view.js";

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
const privateSlide = new ExpandedView(privateButton, { slide: true });
const detailsSlide = new ExpandedView(homeSiteDetails, { slide: true });
let warningSlide = null;
let infoSlide = null;

let tabState = {};
function onOpenSaveState() {
  tabState = window.parent?.saveState?.home ?? {};
}

async function onCloseSaveState() {
  await window.LinkDetailsFeature?.saveDraftIfOpen?.();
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
    await initWarningPanel();
    initPrivateButton();
    initQuickAdd();
    await initInfoPanel();
    initHomeLinkDetails();
    await showCurrentTabDetails({ restore: true });
    await restoreHomeState();
    const restoredPanel = homeLinkDetails.querySelector(".link-details-panel");
    if (restoredPanel && !restoredPanel.classList.contains("is-open")) {
      LinkDetailsFeature.setOpen(homeLinkDetails, true);
    }
  } finally {
    window.UiState?.reveal();
  }
}

async function restoreHomeState() {
  if (window.UiState) window.UiState.restoreScroll(tabState.scroll);
  await window.LinkDetailsFeature?.openEditForDraft?.(homeLinkDetails);
}

async function skipPartsIsOn() {
  const stored = chrome?.storage?.local ? await chrome.storage.local.get("settings") : null;
  return Boolean(stored?.settings?.skipParts);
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
  const isCurrent = Boolean(response?.isCurrent);

  privateButton.disabled = isCurrent;
  privateButton.setAttribute("aria-disabled", String(isCurrent));
  privateButton.title = isCurrent ? "Already in this extension's private window" : "";
}

//warning message code--------------------
async function initWarningPanel() {
  if (!window.LinkRecords) {
    return;
  }

  const response = await LinkRecords.send({ type: LinkRecords.GET_ERRORS });
  const warnings = response;
  const lines = warningLines(warnings?.lines);
  if (!lines) {
    return;
  }

  const warning = createInfoPanel({
    title: warningTitle(warnings.count),
    kind: "warning",
    lines,
    size: "max",
    onClose: onWarningPanelClose,
  });
  warningSlide = new ExpandedView(warning.element, { slide: true });
  document.querySelector(".home-actions").after(warning.element);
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

function onWarningPanelClose() {
  if (!window.LinkRecords) {
    return;
  }

  LinkRecords.send({ type: LinkRecords.CLEAR_ERRORS });
}

//-------------------------------

async function initInfoPanel() {
  if (await isInfoDismissed()) {
    return;
  }

  const info = createInfoPanel({
    title: "Info",
    kind: "info",
    lines: EXAMPLE_INFO_LINES,
    size: "88px",
    onClose: onInfoPanelClose,
  });
  infoSlide = new ExpandedView(info.element, { slide: true });
  homeSiteDetails.before(info.element);
}

async function isInfoDismissed() {
  if (!window.LinkRecords) {
    return false;
  }

  const response = await LinkRecords.send({ type: GET_INFO_DISMISSED });
  return Boolean(response);
}

function initHomeLinkDetails() {
  if (!window.LinkDetailsFeature || !window.LinkRecords) {
    return;
  }

  LinkRecords.onChanged(showCurrentTabDetails);
}

// Current Tab is only for sites that are already saved. An unsaved site leaves
// the area under the heading empty.
async function showCurrentTabDetails(options = {}) {
  const currentUrl = await getCurrentUrl();
  const form = currentUrl ? await getCurrentForm(currentUrl) : null;

  setQuickAddState(Boolean(form));

  if (form) {
    LinkDetailsFeature.render(homeLinkDetails, LinkRecords.toLinkDetails(form), {
      skipPartsEnabled: await skipPartsIsOn(),
      onContentToggle: onHomeContentToggle,
      open: options.restore ? false : undefined,
    });
    onHomeContentToggle(null, Boolean(homeLinkDetails.querySelector('[data-slider="content"] input')?.checked));
  } else {
    homeLinkDetails.replaceChildren();
    onHomeContentToggle(null, false);
  }
}

function onHomeContentToggle(_detailsMap, isOn) {
  const distance = privateSlideDistance();
  const slides = [privateSlide, warningSlide, infoSlide, detailsSlide].filter((slide) => slide?.element.isConnected);
  const restoring = homeLinkDetails.querySelector(".link-details-panel")?.dataset.restoring === "true";
  if (restoring) {
    if (isOn) slides.forEach((slide) => slide.slideUp(distance, false));
    else slides.forEach((slide) => slide.slideDown(distance, false));
    homeSiteDetails.style.marginBottom = isOn ? `${-distance}px` : "";
  } else if (isOn) {
    slides.forEach((slide) => slide.slideUp(distance));
    tuckSection(distance);
  } else {
    slides.forEach((slide) => slide.slideDown(distance));
    tuckSection(0);
  }
}

function tuckSection(distance) {
  homeSiteDetails.style.transition = `transform ${EXPAND_MS}ms ease, margin-bottom ${EXPAND_MS}ms ease`;
  homeSiteDetails.style.marginBottom = distance ? `${-distance}px` : "";
}

function privateSlideDistance() {
  const title = homeExtensionTitle.getBoundingClientRect();
  const button = privateButton.getBoundingClientRect();
  const titleMid = title.top + title.height / 2;
  const buttonMid = button.top + button.height / 2 - privateSlide.currentTranslate();
  return buttonMid - titleMid;
}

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
