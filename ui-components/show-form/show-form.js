const FIELD_LABELS = {
  names: "Names",
  categories: "Categories",
};

function createShowForm(form) {
  const element = document.createElement("div");
  element.className = "show-form";

  function show(next) {
    element.replaceChildren();
    appendHeaderRow(element, next);
    appendDescription(element, next);
    appendNamesCategoriesRow(element, next);
  }

  show(form);
  return { element, show };
}

function appendHeaderRow(element, form) {
  const rating = formatValue(form?.rating);
  const websiteName = formatValue(form?.websiteName);
  if (!rating && !websiteName) return;

  const row = document.createElement("div");
  row.className = "show-form__header";

  if (rating) row.appendChild(createValue("rating", rating));
  if (websiteName) row.appendChild(createValue("websiteName", websiteName));
  element.appendChild(row);
}

function appendDescription(element, form) {
  const description = formatValue(form?.description);
  if (!description) return;
  element.appendChild(createValue("description", description));
}

function appendNamesCategoriesRow(element, form) {
  const names = formatValue(form?.names);
  const categories = formatValue(form?.categories);
  if (!names && !categories) return;

  const row = document.createElement("div");
  row.className = "show-form__columns";
  if (names) row.appendChild(createLabeledBlock("names", names));
  if (categories) row.appendChild(createLabeledBlock("categories", categories));
  element.appendChild(row);
}

function createValue(fieldKey, value) {
  const valueLine = document.createElement("p");
  valueLine.className = `show-form__value show-form__value--${fieldKey}`;
  valueLine.textContent = value;
  return valueLine;
}

function createLabeledBlock(fieldKey, value) {
  const block = document.createElement("div");
  block.className = "show-form__block";

  const label = document.createElement("span");
  label.className = "show-form__label";
  label.textContent = FIELD_LABELS[fieldKey];

  block.appendChild(label);
  block.appendChild(createValue(fieldKey, value));
  return block;
}

function formatValue(value) {
  if (value == null) return "";
  if (Array.isArray(value)) {
    return value.map((item) => String(item ?? "").trim()).filter(Boolean).join(", ");
  }
  return String(value).trim();
}

const root = document.getElementById("show-form-root");
if (root) root.appendChild(createShowForm({}).element);

export { createShowForm };
