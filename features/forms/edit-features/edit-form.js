import { createSharedFormPanel } from "../../../ui-components/shared-form-panel/shared-form-panel.js";

function createEditForm() {
  const panel = document.createElement("section");
  panel.className = "add-item-panel";
  panel.setAttribute("aria-label", "Edit item");

  const shared = createSharedFormPanel(["Names", "Categories", "Rating", "Description"], true);

  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "action-btn action-btn--secondary";
  cancel.textContent = "Cancel";

  const actions = document.createElement("div");
  actions.className = "action-row";
  actions.appendChild(cancel);

  shared.actions.appendChild(actions);
  panel.appendChild(shared.element);

  return { panel, shared, url: shared.url.line, cancel };
}

export { createEditForm };
