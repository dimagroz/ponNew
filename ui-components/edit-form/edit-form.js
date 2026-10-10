import { createSharedFormPanel } from "../shared-form-panel/shared-form-panel.js";
import { populatePanel, makeFormObj, initFormEnter } from "../../features/forms/form-ui.js";
import { getDraftObj, saveDraftObj, getFormObj, saveFormObj } from "../../features/forms/form-data.js";

function createEditForm() {
  const panel = document.createElement("section");
  panel.className = "add-item-panel";
  panel.setAttribute("aria-label", "Edit item");

  const shared = createSharedFormPanel(
    {
      url: "URL",
      names: "Names",
      categories: "Categories",
      description: "Description",
      rating: "Rating",
    },
    true
  );

  shared.actions.hidden = true;
  panel.appendChild(shared.element);

  return { panel, shared, url: shared.url.line };
}

function createEditFormComponent(container, next) {
  const edit = createEditForm();
  container.appendChild(edit.panel);
  initFormEnter(edit.shared, next, false);
  let cancelHandler = () => {};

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
