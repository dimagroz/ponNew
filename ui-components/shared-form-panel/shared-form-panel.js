import "../../features/forms/textbox.js";
import { ChipMenu } from "../../features/chips/chip-menu.js";
import { loadFieldSuggestions } from "../../features/forms/form-data.js";

const panelTemplate = await fetch(new URL("./shared-form-panel.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.getElementById("shared-form-panel");
  });

let panelCount = 0;

function createSharedFormPanel(fields, suggestions = null) {
  const panelId = `shared-form-panel-${++panelCount}`;
  const element = panelTemplate.content.firstElementChild.cloneNode(true);
  const loaded = suggestions === null ? loadFieldSuggestions() : null;
  const namesList = suggestions === null ? loaded.then((lists) => lists.names) : Promise.resolve(suggestions.names);
  const categoriesList = suggestions === null ? loaded.then((lists) => lists.categories) : Promise.resolve(suggestions.categories);

  const names = bindPicker(
    element,
    "names",
    `${panelId}-names`,
    fields.names,
    namesList
  );
  const categories = bindPicker(
    element,
    "categories",
    `${panelId}-categories`,
    fields.categories,
    categoriesList
  );
  const description = bindText(element, "description", `${panelId}-description`, fields.description, "grow");
  const rating = bindText(element, "rating", `${panelId}-rating`, fields.rating, "fixed");

  function clearForm() {
    names.clear();
    categories.clear();
    rating.textbox.clear();
    description.textbox.clear();
  }

  return {
    element,
    names,
    categories,
    rating,
    description,
    actions: element.querySelector("[data-field=actions]"),
    clearForm,
  };
}

function bindPicker(element, key, id, titleText, suggestions) {
  const label = element.querySelector(`[data-field=${key}-label]`);
  const box = element.querySelector(`[data-field=${key}]`);
  const picker = box.parentElement;
  const menu = picker.querySelector(".field-picker__menu");
  const chosen = picker.querySelector(".field-picker__chosen");
  label.textContent = titleText;
  label.htmlFor = id;
  box.id = id;
  new Textbox(box, label, "fixed");
  return new ChipMenu(box, menu, chosen, suggestions);
}

function bindText(element, key, id, titleText, mode) {
  const label = element.querySelector(`[data-field=${key}-label]`);
  const box = element.querySelector(`[data-field=${key}]`);
  label.textContent = titleText;
  label.htmlFor = id;
  box.id = id;
  new Textbox(box, label, mode);
  return box;
}

export { createSharedFormPanel };
