import { createSharedPanelUI } from "../shared/form-ui.js";

function createEditForm() {
  const panel = document.createElement("section");
  panel.className = "add-item-panel";
  panel.setAttribute("aria-label", "Edit item");

  const shared = createSharedPanelUI(["Names", "Categories", "Rating", "Description"], true);

  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "action-btn action-btn--secondary";
  cancel.textContent = "Cancel";

  const actions = document.createElement("div");
  actions.className = "action-row";
  actions.appendChild(cancel);

  panel.appendChild(shared.element);
  panel.appendChild(actions);

  return { panel, shared, url: shared.url.line, cancel };
}

export { createEditForm };
