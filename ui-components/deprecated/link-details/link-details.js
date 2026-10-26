import { ExpandedView } from "../../../ui-animations/expanded-view/expanded-view.js";
import { ShowForm } from "../../show-form_old/show-form.js";
import { createTimeSkips } from "../../time-skips/time-skips.js";
import { saveDraftObj, saveFormObj } from "../../../features/forms/form-data.js";
import "../../../features/link-list/link-records.js";
import "../../../features/ui-state/ui-state.js";

const LinkDetailsFeature = {
  render,
  setOpen,
  setSkipPartsEnabled,
  saveOpenEdit,
  flushOpenEdit,
  saveDraftIfOpen,
  openEditForDraft,
  restoreToggles,
  onContentToggle,
  onSkipsToggle,
  onEditClick,
};

window.LinkDetailsFeature = LinkDetailsFeature;

// The panel whose edit form is open, if any. Show All draws a panel per row, so
// this is what keeps a second one from opening beside it.
let openEditPanel = null;

function onContentToggle(_detailsMap, _isOn) {}

function onSkipsToggle(_detailsMap, isOn) {
  if (!window.LinkRecords) {
    return;
  }

  return LinkRecords.send({
    type: LinkRecords.SET_EDIT_SKIPS,
    enabled: Boolean(isOn),
  });
}

function onEditClick(_detailsMap) {}

function render(container, detailsMap, options = {}) {
  container.replaceChildren();

  if (detailsMap && typeof detailsMap === "object") {
    const contentToggleHandler = options.onContentToggle || onContentToggle;
    const skipsToggleHandler = options.onSkipsToggle || onSkipsToggle;
    const hideSkipToggle = Boolean(options.hideSkipToggle);
    const skipPartsEnabled = Boolean(options.skipPartsEnabled);
    const skipsOn = Boolean(options.skipsOn);

    const panel = document.createElement("div");
    const showForm = new ShowForm(panel, detailsMap);
    panel.classList.add("link-details", "link-details-panel");
    panel.dataset.hideSkipToggle = hideSkipToggle ? "true" : "false";
    panel.detailsMap = detailsMap;
    panel.showForm = showForm;
    panel.editFormApi = showForm.editForm;
    panel.editCancel = panel.querySelector("[data-part=cancel]");
    showForm.editForm.show(getAddItemValues(detailsMap));
    showForm.editForm.onCancel(() => closeEditView(panel, { save: false, notify: false }));

    const skipBox = createSkipBox(detailsMap);
    panel.querySelector("[data-part=hide-delete]").before(skipBox);
    panel.querySelector(".show-form__delete").addEventListener("click", () => deleteRecord(panel, detailsMap));
    bindPanelActions(panel, detailsMap, contentToggleHandler, skipsToggleHandler);

    if (detailsMap.hidden) {
      setToggleOn(panel.querySelector('[data-slider="hide"]'), true);
    }

    container.appendChild(panel);
    applySkipPartsState(panel, skipPartsEnabled);
    if (skipsOn && skipPartsEnabled) {
      const skipsToggle = panel.querySelector('[data-slider="skips"]');
      if (skipsToggle) setToggleOn(skipsToggle, true);
    }
    syncEditGroupState(panel);
    syncRows(panel);

    if (options.edit === true) {
      panel.dataset.restoring = "true";
      showForm.expand();
      return showForm.openEdit().then(() => {
        delete panel.dataset.restoring;
      });
    } else if (options.open !== false) {
      requestAnimationFrame(() => showForm.expand());
    }
  }
}

function setOpen(container, open, onSettled) {
  const shell = container?.classList?.contains("link-details")
    ? container
    : container?.querySelector?.(".link-details");
  if (shell?.showForm) {
    if (open) shell.showForm.expand();
    else shell.showForm.collapse();
    onSettled?.();
  }
}

function setSkipPartsEnabled(container, enabled) {
  const panel = container.querySelector(".link-details-panel");
  if (!panel) {
    return;
  }

  applySkipPartsState(panel, Boolean(enabled));
}

function applySkipPartsState(panel, skipPartsEnabled) {
  panel.dataset.skipPartsEnabled = skipPartsEnabled ? "true" : "false";
  const hideSkipToggle = panel.dataset.hideSkipToggle === "true";
  const skipsToggle = panel.querySelector('[data-slider="skips"]');

  if (skipsToggle) {
    const shouldHideSkips = hideSkipToggle || !skipPartsEnabled;
    setElementHidden(skipsToggle, shouldHideSkips);
    if (!skipPartsEnabled) {
      setToggleOn(skipsToggle, false);
    }
  }

  syncEditGroupState(panel);
  syncRows(panel);
}

function syncRows(panel) {
  const contentOn = Boolean(panel.querySelector('[data-slider="content"] input')?.checked);
  const skipsOn = Boolean(panel.querySelector('[data-slider="skips"] input')?.checked);
  if (panel.editCancel && !contentOn) panel.editCancel.hidden = true;

  const changes = [];
  const hideView = panel.showForm?.hideDelete;
  const skipBox = panel.querySelector(".link-details-panel__skip-box");
  const formOpen = panel.classList.contains("is-open");

  if (hideView) {
    if (contentOn || skipsOn) changes.push({ part: hideView, open: false });
    else if (formOpen) changes.push({ part: hideView, open: true });
  }

  if (skipBox?.motion) {
    changes.push({ part: skipBox.motion, open: skipsOn });
    if (skipsOn) skipBox.loadSkips?.();
  }

  if (formOpen && panel.showForm) panel.showForm.applyChanges(changes);
  else {
    changes.forEach((change) => {
      if (change.open) change.part.expand();
      else change.part.collapse();
    });
  }
}

function bindPanelActions(panel, detailsMap, contentToggleHandler, skipsToggleHandler) {
  panel.querySelectorAll(".show-form__slider-input").forEach((input) => {
    input.addEventListener("change", async () => {
      const key = input.closest(".show-form__slider").dataset.slider;
      syncEditGroupState(panel);
      syncRows(panel);

      if (key === "hide" && panel.dataset.restoring !== "true") {
        const linkText = panel.closest(".link-item")?.querySelector(".link-row__text");
        if (linkText && input.checked) {
          linkText.dataset.prevText = linkText.textContent;
          linkText.dataset.prevColor = linkText.style.color;
          linkText.textContent = "hidden";
          linkText.style.color = "#1d4ed8";
        } else if (linkText && linkText.dataset.prevText != null) {
          linkText.textContent = linkText.dataset.prevText;
          linkText.style.color = linkText.dataset.prevColor || "";
        }
        setFormHidden(detailsMap, input.checked);
      }

      if (key === "content") {
        if (input.checked) {
          await closeOtherEditView(panel);
          openEditPanel = panel;
          if (panel.dataset.restoring !== "true") rememberEditState(detailsMap, true);
        } else {
          const intent = panel.editCloseIntent ?? { save: true, notify: false };
          panel.editCloseIntent = null;
          if (openEditPanel === panel) openEditPanel = null;
          if (intent.save) await saveEditedRecord(panel, detailsMap, Boolean(intent.notify));
          else discardEditForm(panel);
          if (!intent.keepUiEdit) rememberEditState(detailsMap, false);
          panel.editCloseDone?.();
          panel.editCloseDone = null;
        }
        contentToggleHandler(detailsMap, input.checked);
      } else if (key === "skips") {
        skipsToggleHandler(detailsMap, input.checked);
      }
    });
  });
}

// Turning content off or opening another link writes this edit onto the saved form.
// Cancel discards the draft and leaves the saved form alone.
function closeEditView(panel, intent) {
  const contentToggle = panel?.querySelector('[data-slider="content"]');
  const input = contentToggle?.querySelector("input");

  if (!input?.checked) {
    return Promise.resolve();
  }

  panel.editCloseIntent = intent;
  const done = new Promise((resolve) => {
    panel.editCloseDone = resolve;
  });
  input.checked = false;
  input.dispatchEvent(new Event("change"));
  return done;
}

// Collapsing the + keeps the edit as a draft. It does not write the stored link.
function saveOpenEdit(container) {
  const panel = container?.querySelector?.(".link-details-panel");
  if (!panel || openEditPanel !== panel) return;
  return saveDraftIfOpen();
}

// Window close and tab switches keep the open edit as a draft.
function flushOpenEdit() {
  return saveDraftIfOpen() ?? Promise.resolve();
}

function rememberEditState(detailsMap, isEditing) {
  if (isEditing) {
    if (openEditPanel?.editFormApi) {
      void openEditPanel.editFormApi.saveDraft();
    } else {
      void saveDraftObj("editing", getAddItemValues(detailsMap));
    }
    return;
  }

  void discardEditingDraft();
}

function saveDraftIfOpen() {
  const panel = openEditPanel?.isConnected ? openEditPanel : null;
  const editing = Boolean(panel?.querySelector('[data-slider="content"] input')?.checked);
  if (!editing || !panel?.editFormApi) return;
  return panel.editFormApi.saveDraft();
}

async function openEditForDraft(linkItem) {
  const panel = linkItem?.querySelector?.(".link-details-panel");
  const url = panel?.detailsMap?.url;
  if (!panel || !url || !window.LinkRecords) return;

  const draft = await LinkRecords.getEditingDraft();
  if (!draft?.url || draft.url !== url) return;

  restoreToggles(panel, {
    content: true,
    editForm: draft,
  });
}

function saveEditingDraft(draft) {
  if (!window.LinkRecords) {
    return Promise.resolve();
  }

  return LinkRecords.saveEditingDraft(draft);
}

function discardEditingDraft() {
  if (!window.LinkRecords) {
    return Promise.resolve();
  }

  return LinkRecords.discardEditingDraft();
}

function restoreToggles(container, toggles = {}) {
  const panel = container?.querySelector?.(".link-details-panel") || container;

  if (!panel?.classList?.contains("link-details-panel")) {
    return;
  }

  panel.dataset.restoring = "true";

  if (toggles.content) {
    setSliderChecked(panel, "content", true);

    if (toggles.editForm && panel.editFormApi) {
      panel.editFormApi.show(toggles.editForm);
    }
  }

  if (toggles.skips) {
    setSliderChecked(panel, "skips", true);
  }

  if (toggles.hide) {
    setSliderChecked(panel, "hide", true);
  }

  delete panel.dataset.restoring;
}

function setSliderChecked(panel, key, isOn) {
  const toggle = panel.querySelector(`[data-slider="${key}"]`);
  const input = toggle?.querySelector("input");

  if (!input || input.checked === isOn) {
    return;
  }

  input.checked = isOn;
  input.dispatchEvent(new Event("change"));
}

// Opening a different link writes the current draft onto its saved form first.
async function closeOtherEditView(panel) {
  if (openEditPanel && openEditPanel !== panel && openEditPanel.isConnected) {
    closeEditView(openEditPanel, { save: true, notify: false });
    return;
  }

  if (openEditPanel && openEditPanel !== panel) openEditPanel = null;
  if (!window.LinkRecords?.getEditingDraft) return;

  const draft = await LinkRecords.getEditingDraft();
  const nextUrl = panel?.detailsMap?.url;
  if (!draft?.url || draft.url === nextUrl) return;
  await LinkRecords.applyEditingDraft(draft);
}

async function saveEditedRecord(panel, detailsMap, notify) {
  if (!window.LinkRecords || !panel.editFormApi || !detailsMap.url) {
    return;
  }

  const values = panel.editFormApi.read();
  const shown = withTypedLabels(values);
  applySavedValues(detailsMap, shown);
  refreshDetailsContent(panel, detailsMap);
  refreshRowText(panel, detailsMap, shown);

  const response = await saveFormObj({ ...values, url: detailsMap.url }, true); //why true here
  if (response === null) {
    return;
  }

  await discardEditingDraft();

  if (notify) {
    LinkRecords.notifyChanged();
  }
}

function discardEditForm(panel) {
  if (!panel.editFormApi?.show || !panel.detailsMap) {
    return;
  }

  panel.editFormApi.show(getAddItemValues(panel.detailsMap));
}

function withTypedLabels(values = {}) {
  const names = [...(values.names ?? [])];
  const categories = [...(values.categories ?? [])];
  if (values.namesTyped && !names.includes(values.namesTyped)) names.push(values.namesTyped);
  if (values.categoriesTyped && !categories.includes(values.categoriesTyped)) {
    categories.push(values.categoriesTyped);
  }
  return { ...values, names, categories };
}

function applySavedValues(detailsMap, values) {
  const rating = extractRatingValue(values.rating);

  detailsMap.names = values.names ?? "";
  detailsMap.categories = values.categories ?? "";
  detailsMap.rating = rating ? `${rating} / 10` : "";
  detailsMap.description = values.description ?? "";
}

function refreshDetailsContent(panel, detailsMap) {
  panel.showForm?.show(detailsMap);
}

// When the save came from opening another editor, the list is left alone so the
// new form survives. The row the edit belongs to still redraws its own line, so
// the change shows up there straight away.
function refreshRowText(panel, detailsMap, values) {
  const linkText = panel.closest(".link-item")?.querySelector(".link-row__text");

  if (!linkText) {
    return;
  }

  const item = LinkRecords.toLinkItem({ ...values, siteName: detailsMap.websiteName });
  linkText.textContent = item.text || item.url;
  linkText.title = item.title || item.url;
}

async function deleteRecord(panel, detailsMap) {
  if (!window.LinkRecords || !detailsMap.url) {
    return;
  }

  const response = await LinkRecords.send({
    type: LinkRecords.REMOVE_FORM,
    url: detailsMap.url,
  });

  if (response === null) {
    return;
  }

  const linkItem = panel.closest(".link-item");
  if (!linkItem) {
    if (openEditPanel === panel) {
      openEditPanel = null;
    }
    panel.closest("#home-link-details")?.replaceChildren();
    if (typeof setQuickAddState === "function") {
      setQuickAddState(false);
    }
    return;
  }

  const linkText = linkItem?.querySelector(".link-row__text");
  if (linkText) {
    linkText.textContent = "deleted";
    linkText.style.color = "#b91c1c";
  }

  const toggleButton = linkItem?.querySelector(".link-row__toggle");
  if (toggleButton) {
    toggleButton.style.display = "none";
  }

  if (linkItem && window.LinkListFeature) {
    LinkListFeature.collapseLinkItem(linkItem, { save: false });
  }
}

function getAddItemValues(detailsMap) {
  return {
    url: formatValue(detailsMap.url) || "www.example.com",
    names: chipLabels(detailsMap.names),
    categories: chipLabels(detailsMap.categories),
    rating: extractRatingValue(detailsMap.rating),
    description: formatValue(detailsMap.description),
  };
}

function extractRatingValue(value) {
  const text = formatValue(value);
  const match = text.match(/[\d.]+/);
  return match ? match[0] : text;
}

function createSkipBox(detailsMap) {
  const element = document.createElement("div");
  element.className = "link-details-panel__skip-box";
  const clip = document.createElement("div");
  clip.className = "expanded-view__clip";
  element.appendChild(clip);
  const motion = new ExpandedView(element, { expandAnimation: true, collapseAnimation: true });
  const timeSkips = createTimeSkips(detailsMap);
  clip.appendChild(timeSkips.element);
  element.loadSkips = timeSkips.load;
  element.motion = motion;
  return element;
}

function chipLabels(value) {
  return formatValue(value)
    .split(",")
    .map((label) => label.trim())
    .filter((label) => label && label.toLowerCase() !== "none");
}

function formatValue(value) {
  if (value == null) {
    return "";
  }

  if (Array.isArray(value)) {
    return value.map((item) => String(item ?? "").trim()).filter(Boolean).join(", ");
  }

  return String(value).trim();
}

function syncEditGroupState(panel) {
  const editGroup = panel.querySelector(".show-form__edit-group");
  const editLabel = panel.querySelector(".show-form__edit-label");
  const contentOn = panel.querySelector('[data-slider="content"]')?.classList.contains("is-on");
  const editOn = Boolean(contentOn);

  editGroup?.classList.toggle("is-on", editOn);
  editLabel?.classList.toggle("is-on", editOn);
}

function setToggleOn(toggleEl, isOn) {
  const input = toggleEl.querySelector("input");
  if (!input) {
    return;
  }

  input.checked = isOn;
  toggleEl.classList.toggle("is-on", isOn);
}
/**
function setToggleDisabled(toggleEl, disabled) {
  toggleEl.classList.toggle("is-disabled", disabled);
  const input = toggleEl.querySelector("input");
  if (input) {
    input.disabled = disabled;
  }
}
**/
function setElementHidden(element, hidden) {
  element.classList.toggle("is-hidden", hidden);
  element.hidden = hidden;
}

function setFormHidden(detailsMap, isHidden) {
  if (!detailsMap?.url) throw new Error("Url is required");
  if (!window.LinkRecords) throw new Error("Link records are required");

  detailsMap.hidden = isHidden;
  return window.LinkRecords.send({
    type: window.LinkRecords.HIDE_FORM,
    url: detailsMap.url,
    hidden: isHidden,
  });
}

