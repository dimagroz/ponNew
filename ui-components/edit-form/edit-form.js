import { createSharedFormPanel } from "../shared-form-panel/shared-form-panel.js";
import { populatePanel, makeFormObj, initFormEnter } from "../../features/forms/form-ui.js";
import { getDraftObj, saveDraftObj, getFormObj, saveFormObj } from "../../features/forms/form-data.js";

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

  shared.actions.hidden = true;
  panel.appendChild(shared.element);

  return { panel, shared };
}

function createEditFormComponent(container, next, suggestions = null) {
  const edit = createEditForm(suggestions);
  container.appendChild(edit.panel);
  initFormEnter(edit.shared, next);
  let cancelHandler = () => {};
  let savedUrl = "";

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

  return {
    panel: edit.panel,
    shared: edit.shared,
    show,
    read,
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
    saveDraft() {
      return saveDraftObj("editing", read());
    },
    saveForm(row) {
      return saveFormObj(read(), true, row);
    },
    onCancel(handler) {
      cancelHandler = handler;
    },
    cancel() {
      cancelHandler(read());
    },
  };
}

const root = document.getElementById("edit-form-root");
if (root) createEditFormComponent(root);

export { createEditFormComponent };
