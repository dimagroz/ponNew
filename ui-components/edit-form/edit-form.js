import { createSharedFormPanel } from "../shared-form-panel/shared-form-panel.js";
import { populatePanel, makeFormObj, initFormEnter } from "../../features/forms/form-ui.js";
import { discardDraftObj, getDraftObj, saveDraftObj, getFormObj, saveFormObj } from "../../features/forms/form-data.js";

const actionsTemplate = await fetch(new URL("./edit-form.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.getElementById("edit-form-actions");
  });

function createEditForm(suggestions = null) {
  const panel = document.createElement("section");
  panel.className = "add-item-panel";
  panel.setAttribute("aria-label", "Edit item");

  const shared = createSharedFormPanel({
    names: "Names",
    categories: "Categories",
    description: "Description",
    rating: "Rating",
  }, suggestions);

  shared.actions.appendChild(actionsTemplate.content.cloneNode(true));
  panel.appendChild(shared.element);

  return { panel, shared };
}

function createEditFormComponent(container, next, suggestions = null) {
  const edit = createEditForm(suggestions);
  container.appendChild(edit.panel);
  initFormEnter(edit.shared, next);
  let onCancel = () => {};
  let savedUrl = "";
  let base = null;
  let row = null;
  const actionRow = edit.shared.actions.querySelector(".edit-form__actions");
  const clearButton = actionRow.querySelector("[data-part=clear]");
  const cancelButton = actionRow.querySelector("[data-part=cancel]");
  clearButton.addEventListener("click", () => clearEdit());
  cancelButton.addEventListener("click", () => cancelEdit());

  function show(values = {}) {
    savedUrl = values.url ?? "";
    populatePanel(edit.shared, values);
  }

  function read() {
    return {
      url: savedUrl,
      ...makeFormObj(edit.shared),
    };
  }

  function clearEdit() {
    edit.shared.clearForm();
  }

  function cancelEdit() {
    discardDraftObj("editing");
    if (base) show(base);
    onCancel();
  }

  function saveDraft() {
    return saveDraftObj("editing", read());
  }

  function commitEdit() {
    return saveFormObj(read(), true, row).then((ok) => {
      if (ok === true) {
        return getFormObj(base.url).then((form) => {
          if (form) {
            form.row = row;
            base = form;
          }
          return form ?? null;
        });
      } else {
        return false;
      }
    });
  }

  return {
    panel: edit.panel,
    shared: edit.shared,
    show,
    read,
    setSaved(saved, savedRow) {
      base = saved;
      row = savedRow;
    },
    loadForm(url) {
      return getFormObj(url).then((form) => {
        if (form) show(form);
        return form;
      });
    },
    loadDraft() {
      return getDraftObj("editing").then((draft) => {
        if (draft) show(draft);
        return draft;
      });
    },
    saveDraft,
    commitEdit,
    onCancel(handler) {
      onCancel = handler;
    },
  };
}

const root = document.getElementById("edit-form-root");
if (root) createEditFormComponent(root);

export { createEditFormComponent };
