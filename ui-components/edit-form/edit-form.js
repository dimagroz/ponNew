import { createEditForm } from "../../features/forms/edit-features/edit-form.js";
import { populatePanel, makeFormObj, initEnterNavigation } from "../../features/forms/shared/form-ui.js";
import { getDraftObj, saveDraftObj, getFormObj, saveFormObj } from "../../features/forms/shared/form-data.js";

function initPanelEnter(shared, next) {
  initEnterNavigation([
    shared.names.field,
    shared.categories.field,
    shared.rating,
    shared.description,
    next,
  ]);
}

function createEditFormComponent(container) {
  const edit = createEditForm();
  container.appendChild(edit.panel);
  initPanelEnter(edit.shared, edit.cancel);

  function show(values = {}) {
    edit.url.textContent = values.url ?? "";
    populatePanel(edit.shared, values);
  }

  function read() {
    return {
      url: edit.url.textContent.trim(),
      ...makeFormObj(edit.shared),
    };
  }

  return {
    panel: edit.panel,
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
    saveForm() {
      return saveFormObj(read());
    },
    onCancel(handler) {
      edit.cancel.addEventListener("click", () => handler(read()));
    },
  };
}

const root = document.getElementById("edit-form-root");
if (root) createEditFormComponent(root);

export { createEditFormComponent };
