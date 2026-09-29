import { createSharedFormPanel } from "../../../ui-components/shared-form-panel/shared-form-panel.js";
import { createSaveStatus } from "./form-status.js";

function createAddForm() {
  const panel = document.createElement("section");
  panel.className = "add-item-panel";
  panel.setAttribute("aria-label", "Add new item");

  const shared = createSharedFormPanel(["Names", "Categories", "Rating", "Description"], false);

  const actions = createActionRow("Add", "Clear");
  const status = createSaveStatus();

  shared.actions.appendChild(actions.row);
  shared.actions.appendChild(status.line);
  panel.appendChild(shared.element);

  return {
    panel,
    shared,
    url: shared.url,
    addButton: actions.primary,
    clearButton: actions.secondary,
    status,
  };
}

function createActionRow(primaryText, secondaryText) {
  const row = document.createElement("div");
  row.className = "action-row";
  const primary = createButton(primaryText, "action-btn");
  const secondary = createButton(secondaryText, "action-btn action-btn--secondary");
  row.appendChild(primary);
  row.appendChild(secondary);
  return { row, primary, secondary };
}

function createButton(text, className) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  return button;
}

export { createAddForm };
