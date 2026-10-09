import "../../features/forms/textbox.js";
import "../../features/forms/chips.js";
import { loadFieldSuggestions } from "../../features/forms/form-data.js";
import { createAddUrlUi } from "../../features/forms/url.js";

const panelTemplate = await fetch(new URL("./shared-form-panel.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.getElementById("shared-form-panel");
  });

let panelCount = 0;

function createSharedFormPanel(fields, staticUrl) {
  const panelId = `shared-form-panel-${++panelCount}`;
  const element = panelTemplate.content.firstElementChild.cloneNode(true);
  const suggestions = loadFieldSuggestions();

  const url = bindUrl(element, panelId, staticUrl, fields.url);
  const names = bindPicker(
    element,
    "names",
    `${panelId}-names`,
    fields.names,
    suggestions.then((lists) => lists.names)
  );
  const categories = bindPicker(
    element,
    "categories",
    `${panelId}-categories`,
    fields.categories,
    suggestions.then((lists) => lists.categories)
  );
  const description = bindText(element, "description", `${panelId}-description`, fields.description, "grow");
  const rating = bindText(element, "rating", `${panelId}-rating`, fields.rating, "fixed");

  return {
    element,
    url,
    names,
    categories,
    rating,
    description,
    actions: element.querySelector("[data-field=actions]"),
  };
}

function bindUrl(element, panelId, staticUrl, titleText) {
  const label = element.querySelector("[data-field=url-label]");
  const input = element.querySelector("[data-field=url-input]");
  const line = element.querySelector("[data-field=url-line]");
  label.textContent = titleText;

  if (staticUrl) {
    input.remove();
    return { row: element.querySelector(".field-url"), line: bindStaticUrl(line) };
  }

  line.remove();
  input.id = `${panelId}-url`;
  label.htmlFor = input.id;
  const url = createAddUrlUi(input, label);
  element.querySelector(".field-url__title").appendChild(url.row);
  return url;
}

function bindStaticUrl(line) {
  line.parentElement.querySelector(".field-url__title").remove();

  const syncOverflow = () => {
    const overflows = !line.classList.contains("is-expanded") && line.scrollWidth > line.clientWidth;
    line.classList.toggle("is-overflowing", overflows);
  };

  line.addEventListener("click", () => {
    if (!line.classList.contains("is-overflowing")) return;
    line.classList.add("is-expanded");
    line.classList.remove("is-overflowing");
  });

  document.addEventListener("mousedown", (event) => {
    if (!line.classList.contains("is-expanded") || line.contains(event.target)) return;
    line.classList.remove("is-expanded");
    requestAnimationFrame(syncOverflow);
  });

  new MutationObserver(() => requestAnimationFrame(syncOverflow)).observe(line, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  window.addEventListener("resize", syncOverflow);
  requestAnimationFrame(syncOverflow);

  return line;
}

function bindPicker(element, key, id, titleText, suggestions) {
  const label = element.querySelector(`[data-field=${key}-label]`);
  const box = element.querySelector(`[data-field=${key}]`);
  label.textContent = titleText;
  label.htmlFor = id;
  box.id = id;
  new Textbox(box, label, "fixed");
  return new ChipMenu(box, suggestions);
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
