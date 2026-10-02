import { createExpandedView, setExpanded, setScrollFit } from "../../ui-animations/expanded-view/expanded-view.js";
import { createEditFormComponent } from "../edit-form/edit-form.js";
import { createShowForm } from "../show-form/show-form.js";
import { createTimeSkips } from "../time-skips/time-skips.js";
import { saveDraftObj, saveFormObj } from "../../features/forms/form-data.js";
import "../../features/link-list/link-records.js";
import "../../features/ui-state/ui-state.js";

const LinkDetailsFeature = {
  render,
  setOpen,
  setSkipPartsEnabled,
  saveOpenEdit,
  flushOpenEdit,
  flushHidden,
  persistEditingDraft,
  saveDraftIfOpen,
  openEditForDraft,
  restoreToggles,
  onHideToggle,
  onContentToggle,
  onSkipsToggle,
  onEditClick,
};

window.LinkDetailsFeature = LinkDetailsFeature;

// The panel whose edit form is open, if any. Show All draws a panel per row, so
// this is what keeps a second one from opening beside it.
let openEditPanel = null;

// Version 1's hide pulled the record out of the category and name indexes and
// left it in storage, so it stopped showing up anywhere but kept its data.
// No reload afterwards on purpose. Pulling the row out from under the toggle
// that was just clicked is jarring, and the record is already gone as far as
// the backend is concerned, so the next fetch will leave it out.
function onHideToggle(detailsMap, isHidden) {
  if (!window.LinkRecords || !detailsMap.id) {
    return;
  }

  detailsMap.hidden = isHidden;

  return LinkRecords.send({
    type: LinkRecords.HIDE_FORM,
    id: detailsMap.id,
    hidden: isHidden,
  });
}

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

  if (!detailsMap || typeof detailsMap !== "object") {
    return;
  }

  const hideToggleHandler = options.onHideToggle || onHideToggle;
  const contentToggleHandler = options.onContentToggle || onContentToggle;
  const skipsToggleHandler = options.onSkipsToggle || onSkipsToggle;
  const hideSkipToggle = Boolean(options.hideSkipToggle);
  const skipPartsEnabled = Boolean(options.skipPartsEnabled);
  const skipsOn = Boolean(options.skipsOn);

  const panel = document.createElement("div");
  panel.className = "link-details-panel";
  panel.dataset.hideSkipToggle = hideSkipToggle ? "true" : "false";
  panel.detailsMap = detailsMap;

  const detailsContent = document.createElement("div");
  detailsContent.className = "link-details-panel__content";
  const showForm = createShowForm(detailsMap);
  panel.showForm = showForm;
  detailsContent.appendChild(showForm.element);

  const skipBox = createSkipBox(detailsMap);
  const editForm = createEditForm(panel, detailsMap);

  const actions = createActionsRow(panel, detailsMap, {
    hideToggleHandler,
    contentToggleHandler,
    skipsToggleHandler,
  }, skipBox);
  panel.appendChild(detailsContent);
  panel.appendChild(editForm);
  panel.appendChild(actions);
  setScrollFit(editForm, actions.querySelector(".link-details-panel__actions-left"));

  const shellView = createExpandedView();
  shellView.element.classList.add("link-details");
  shellView.clip.appendChild(panel);
  container.appendChild(shellView.element);

  applySkipPartsState(panel, skipPartsEnabled);
  if (skipsOn && skipPartsEnabled) {
    const skipsToggle = panel.querySelector('[data-slider="skips"]');
    if (skipsToggle) {
      setToggleOn(skipsToggle, true);
      syncEditGroupState(panel);
      syncSkipBoxVisibility(panel);
    }
  }
  syncContentEditView(panel);

  if (options.open !== false) {
    requestAnimationFrame(() => setOpen(shellView.element, true));
  }
}

function setOpen(container, open, onSettled) {
  const shell = container?.classList?.contains("link-details")
    ? container
    : container?.querySelector?.(".link-details");
  if (!shell) return;

  setExpanded(shell, open, onSettled);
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
  syncSkipBoxVisibility(panel);
  syncContentEditView(panel);
}

function syncSkipBoxVisibility(panel, rowSlide) {
  const skipBox = panel.querySelector(".link-details-panel__skip-box");
  if (!skipBox) {
    return;
  }

  const skipsToggle = panel.querySelector('[data-slider="skips"]');
  const skipsOn = Boolean(skipsToggle?.querySelector("input")?.checked);
  const shouldHide = !skipsOn;

  setElementHidden(skipBox, shouldHide);
  if (!shouldHide) skipBox.loadSkips?.();

  syncActionRows(panel, rowSlide);
}

function syncContentEditView(panel, rowSlide) {
  const detailsContent = panel.querySelector(".link-details-panel__content");
  const editForm = panel.querySelector(".link-details-panel__edit-form");
  const contentOn = Boolean(panel.querySelector('[data-slider="content"] input')?.checked);

  syncCancelPlacement(panel);
  syncActionRows(panel, rowSlide);

  if (detailsContent) setElementHidden(detailsContent, contentOn);
  if (editForm) setElementHidden(editForm, !contentOn);
}

function syncCancelPlacement(panel) {
  const cancel = panel.editFormApi?.cancel;
  const editRow = panel.querySelector(".link-details-panel__actions-left");
  if (!cancel || !editRow) return;

  if (!panel.editFormApi.cancelHome) {
    panel.editFormApi.cancelHome = cancel.parentElement;
  }

  const contentOn = Boolean(panel.querySelector('[data-slider="content"] input')?.checked);
  const home = panel.editFormApi.cancelHome;
  if (contentOn) {
    editRow.appendChild(cancel);
    if (home) home.hidden = true;
    return;
  }

  if (home) {
    home.hidden = false;
    home.appendChild(cancel);
  }
}

function syncActionRows(panel, rowSlide) {
  const editRow = panel.querySelector(".link-details-panel__edit-toggles");
  const hideRow = panel.querySelector(".link-details-panel__hide-delete");
  const contentOn = Boolean(panel.querySelector('[data-slider="content"] input')?.checked);
  const skipsOn = Boolean(panel.querySelector('[data-slider="skips"] input')?.checked);
  const hideOn = Boolean(panel.querySelector('[data-slider="hide"] input')?.checked);

  setRowOpen(editRow, !hideOn, rowSlide === "hide");
  setRowOpen(hideRow, !(contentOn || skipsOn), rowSlide === "skips");
}

function setRowOpen(element, open, slide) {
  if (!element) return;
  setExpanded(element, open, slide ? undefined : { slide: false });
}

function createEditForm(panel, detailsMap) {
  const editView = createExpandedView({ renderAfter: true });
  editView.element.classList.add("link-details-panel__edit-form");

  const api = createEditFormComponent(editView.clip);
  api.show(getAddItemValues(detailsMap));
  api.onCancel(() => closeEditView(panel, { save: false, notify: false }));
  panel.editFormApi = api;

  return editView.element;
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

function persistEditingDraft() {
  return saveDraftIfOpen() ?? Promise.resolve();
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
  if (!draft?.url || !compareURLtoURL(draft.url, url)) return;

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

function flushHidden() {
  if (!window.LinkRecords) {
    return Promise.resolve();
  }

  const hiddenPanels = Array.from(document.querySelectorAll(".link-details-panel")).filter((panel) =>
    Boolean(panel.querySelector('[data-slider="hide"] input')?.checked)
  );

  return Promise.all(
    hiddenPanels.map((panel) => {
      const id = panel.detailsMap?.id;

      if (!id) {
        return Promise.resolve();
      }

      return LinkRecords.send({
        type: LinkRecords.HIDE_FORM,
        id,
        hidden: true,
      });
    })
  );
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
  if (!draft?.url || compareURLtoURL(draft.url, nextUrl)) return;
  await LinkRecords.applyEditingDraft(draft);
}

async function saveEditedRecord(panel, detailsMap, notify) {
  if (!window.LinkRecords || !panel.editFormApi || !detailsMap.id) {
    return;
  }

  const values = panel.editFormApi.read();
  const shown = withTypedLabels(values);
  applySavedValues(detailsMap, shown);
  refreshDetailsContent(panel, detailsMap);
  refreshRowText(panel, detailsMap, shown);

  const response = await saveFormObj({ ...values, id: detailsMap.id });
  if (!response?.ok) {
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

  if (!response?.ok) {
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
  return formatDraft({
    url: formatValue(detailsMap.url) || "www.example.com",
    names: detailsMap.names,
    categories: detailsMap.categories,
    rating: extractRatingValue(detailsMap.rating),
    description: formatValue(detailsMap.description),
  });
}

function extractRatingValue(value) {
  const text = formatValue(value);
  const match = text.match(/[\d.]+/);
  return match ? match[0] : text;
}

function createSkipBox(detailsMap) {
  const skipView = createExpandedView();
  skipView.element.classList.add("link-details-panel__skip-box");
  const timeSkips = createTimeSkips(detailsMap);
  skipView.clip.appendChild(timeSkips.element);
  skipView.element.loadSkips = timeSkips.load;
  return skipView.element;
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

function createActionsRow(panel, detailsMap, handlers, skipBox) {
  const actions = document.createElement("div");
  actions.className = "link-details-panel__actions";

  const left = document.createElement("div");
  left.className = "link-details-panel__actions-left";

  const editLabel = document.createElement("span");
  editLabel.className = "link-details-panel__edit-label";
  editLabel.textContent = "edit:";

  const contentToggle = createSliderToggle("content", "content", detailsMap, handlers.contentToggleHandler);
  const skipsToggle = createSliderToggle("skips", "skips", detailsMap, handlers.skipsToggleHandler);
  const hideToggle = createSliderToggle("hide", "Hide", detailsMap, handlers.hideToggleHandler);

  if (detailsMap.hidden) {
    setToggleOn(hideToggle, true);
  }

  const editGroup = document.createElement("div");
  editGroup.className = "link-details-panel__edit-group";
  editGroup.appendChild(contentToggle);
  editGroup.appendChild(skipsToggle);

  left.appendChild(editLabel);
  left.appendChild(editGroup);

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "link-details-panel__delete";
  deleteButton.textContent = "Delete";
  deleteButton.addEventListener("click", () => deleteRecord(panel, detailsMap));

  const right = document.createElement("div");
  right.className = "link-details-panel__actions-right";
  right.appendChild(hideToggle);
  right.appendChild(deleteButton);

  actions.appendChild(wrapActionRow(left, "link-details-panel__edit-toggles"));
  actions.appendChild(skipBox);
  actions.appendChild(wrapActionRow(right, "link-details-panel__hide-delete"));
  return actions;
}

function wrapActionRow(row, className) {
  const view = createExpandedView({ open: true });
  view.element.classList.add(className);
  view.clip.appendChild(row);
  return view.element;
}

function createSliderToggle(key, labelText, detailsMap, onChange) {
  const toggle = document.createElement("label");
  toggle.className = "link-details-panel__slider";
  toggle.dataset.slider = key;

  const label = document.createElement("span");
  label.className = "link-details-panel__slider-label";
  label.textContent = labelText;

  const input = document.createElement("input");
  input.className = "link-details-panel__slider-input";
  input.type = "checkbox";

  const switchEl = document.createElement("span");
  switchEl.className = "link-details-panel__slider-switch";
  switchEl.setAttribute("aria-hidden", "true");

  const thumb = document.createElement("span");
  thumb.className = "link-details-panel__slider-thumb";
  switchEl.appendChild(thumb);

  input.addEventListener("change", async () => {
    toggle.classList.toggle("is-on", input.checked);
    const panel = toggle.closest(".link-details-panel");
    if (panel) {
      syncEditGroupState(panel);
      const rowSlide = key === "hide" || key === "skips" ? key : undefined;
      syncSkipBoxVisibility(panel, rowSlide);
      syncContentEditView(panel, rowSlide);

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
      }

      if (key === "content") {
        if (input.checked) {
          await closeOtherEditView(panel);
          openEditPanel = panel;
          if (panel.dataset.restoring !== "true") {
            rememberEditState(detailsMap, true);
          }
        } else {
          const intent = panel.editCloseIntent ?? { save: true, notify: false };
          panel.editCloseIntent = null;

          if (openEditPanel === panel) {
            openEditPanel = null;
          }

          if (intent.save) {
            await saveEditedRecord(panel, detailsMap, Boolean(intent.notify));
          } else {
            discardEditForm(panel);
          }

          if (!intent.keepUiEdit) {
            rememberEditState(detailsMap, false);
          }

          panel.editCloseDone?.();
          panel.editCloseDone = null;
        }
      }
    }
    onChange(detailsMap, input.checked);
  });

  toggle.appendChild(label);
  toggle.appendChild(input);
  toggle.appendChild(switchEl);

  if (key === "content") {
    const tooltip = document.createElement("span");
    tooltip.className = "link-details-panel__slider-tooltip";
    tooltip.textContent = "save";
    toggle.appendChild(tooltip);
  }

  toggle.setAttribute("aria-label", labelText);
  return toggle;
}

function syncEditGroupState(panel) {
  const editGroup = panel.querySelector(".link-details-panel__edit-group");
  const editLabel = panel.querySelector(".link-details-panel__edit-label");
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
  if (element.classList.contains("expanded-view")) {
    setExpanded(element, !hidden);
    return;
  }

  element.classList.toggle("is-hidden", hidden);
  element.hidden = hidden;
}

