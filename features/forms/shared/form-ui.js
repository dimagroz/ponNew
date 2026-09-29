import "./textbox.js";
import "./chips.js";
import { loadFieldSuggestions } from "./form-data.js";
import { createAddUrlUi, createUrlValue } from "../addNew-features/url.js";

let panelCount = 0;

function createSharedPanelUI(titles, staticUrl) {
  const panelId = `shared-panel-${++panelCount}`;
  const element = document.createElement("div");
  element.className = "shared-panel";

  const [namesTitle, categoriesTitle, ratingTitle, descriptionTitle] = titles;
  const suggestions = loadFieldSuggestions();
  const url = staticUrl ? createStaticUrl() : createAddUrlUi(panelId);

  const names = createPickerField(`${panelId}-names`, namesTitle, suggestions.then((lists) => lists[0]));
  const categories = createPickerField(`${panelId}-categories`, categoriesTitle, suggestions.then((lists) => lists[1]));
  const rating = createTextField(`${panelId}-rating`, ratingTitle, "field-input field-input--rating", "fixed");
  const description = createTextField(
    `${panelId}-description`,
    descriptionTitle,
    "field-input field-input--description",
    "grow",
    true
  );

  element.appendChild(url.row);
  if (!staticUrl) element.appendChild(createUrlRow(url.textbox.title, url.input));
  element.appendChild(createLabeledRow(names.title, names.picker.element));
  element.appendChild(createLabeledRow(categories.title, categories.picker.element));
  element.appendChild(createRatingRow(rating));
  element.appendChild(createLabeledRow(description.title, description.box));

  return {
    element,
    url,
    names: names.picker,
    categories: categories.picker,
    rating: rating.box,
    description: description.box,
  };
}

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

function createPickerField(id, titleText, suggestions) {
  const box = createEditableBox(id, "field-input field-input--wide-locked", false);
  const title = createFieldLabel(id, titleText);
  const textbox = new Textbox(box, title, "fixed");
  const picker = new ChipMenu(box, suggestions);
  return { title: textbox.title, picker };
}

function createTextField(id, titleText, className, mode, multiline) {
  const box = createEditableBox(id, className, multiline);
  const title = createFieldLabel(id, titleText);
  const textbox = new Textbox(box, title, mode);
  return { title: textbox.title, box };
}

function createEditableBox(id, className, multiline) {
  const box = document.createElement("div");
  box.id = id;
  box.className = className;
  box.contentEditable = "true";
  box.setAttribute("role", "textbox");
  box.setAttribute("aria-multiline", multiline ? "true" : "false");
  return box;
}

function createFieldLabel(id, titleText) {
  const title = document.createElement("label");
  title.className = "field-label";
  title.htmlFor = id;
  title.textContent = titleText;
  return title;
}

function createStaticUrl() {
  const line = document.createElement("p");
  line.className = "field-static-url";
  const label = document.createElement("label");
  label.className = "field-label";
  label.textContent = "URL";
  return { row: createUrlRow(label, line), line };
}

function createUrlRow(label, field) {
  const row = document.createElement("div");
  row.className = "field-row field-row--url";
  row.appendChild(label);
  row.appendChild(field);
  return row;
}

function createLabeledRow(label, field) {
  const row = document.createElement("div");
  row.className = "field-row";
  row.appendChild(label);
  row.appendChild(field);
  return row;
}

function createRatingRow(rating) {
  const row = document.createElement("div");
  row.className = "field-row field-row--inline";
  const suffix = document.createElement("span");
  suffix.className = "field-suffix";
  suffix.textContent = "/10";
  row.appendChild(rating.title);
  row.appendChild(rating.box);
  row.appendChild(suffix);
  return row;
}

export { createSharedPanelUI, populatePanel, clearPanel, makeFormObj };
