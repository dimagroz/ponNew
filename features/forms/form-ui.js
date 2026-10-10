import { createUrlValue } from "./url.js";

function populatePanel(shared, values = {}) {
  shared.names.setValue(values.names, values.namesTyped);
  shared.categories.setValue(values.categories, values.categoriesTyped);
  shared.rating.textContent = values.rating;
  shared.description.textContent = values.description;
}

function clearPanel(shared) {
  shared.names.clear();
  shared.categories.clear();
  shared.rating.textbox.clear();
  shared.description.textbox.clear();
  if (shared.url.input) createUrlValue(shared.url.input).clear();
  return shared.url.afterClear?.() ?? Promise.resolve();
}

function makeFormObj(shared) {
  return {
    names: shared.names.snapshotChosen(), //what is snapshot
    namesTyped: shared.names.snapshotTyped(),
    categories: shared.categories.snapshotChosen(),
    categoriesTyped: shared.categories.snapshotTyped(),
    rating: shared.rating.textContent,
    description: shared.description.textContent,
  };
}

function initFormEnter(shared, next, includeUrl) {
  const order = [];
  if (includeUrl) order.push(shared.url.input);
  order.push(shared.names.field, shared.categories.field, shared.description, shared.rating);
  if (next) order.push(next);
  initEnterNavigation(order);
}

function initEnterNavigation(enterFieldOrder) {
  enterFieldOrder.slice(0, -1).forEach((field, index) => {
    field.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") {
        return;
      }

      event.preventDefault();
      field.textbox?.collapse();
      focusField(enterFieldOrder[index + 1]);
    });
  });
}

function focusField(field) {
  field.focus();

  if (!field.isContentEditable) {
    return;
  }

  const range = document.createRange();
  range.selectNodeContents(field);
  range.collapse(false);

  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

export { populatePanel, clearPanel, makeFormObj, initEnterNavigation, initFormEnter };
