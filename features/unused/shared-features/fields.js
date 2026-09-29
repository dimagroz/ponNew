function createTextValue(field) {
  return {
    getValue: () => field.textContent.trim(),
    setValue: (value) => fillField(field, value),
    clear: () => {
      field.textbox.clear();
    },
  };
}

function createStaticValue(line) {
  return {
    getValue: () => line.textContent.trim(),
    setValue: (value) => fillField(line, value),
    clear: () => {},
  };
}

function createFieldPair(id, titleText, className, multiline) {
  const box = document.createElement("div");
  box.id = id;
  box.className = className;
  box.contentEditable = "true";
  box.setAttribute("role", "textbox");
  box.setAttribute("aria-multiline", multiline ? "true" : "false");

  const title = document.createElement("label");
  title.className = "field-label";
  title.htmlFor = id;
  title.textContent = titleText;

  return { box, title };
}

function createLabeledRow(labelText, field, options = {}) {
  const row = document.createElement("div");
  row.className = options.extraClass ? `field-row ${options.extraClass}` : "field-row";

  const label = labelText instanceof HTMLElement ? labelText : document.createElement("label");
  if (!(labelText instanceof HTMLElement)) {
    label.className = "field-label";
    label.htmlFor = options.labelFor || field.id;
    label.textContent = labelText;
  }

  row.appendChild(label);
  row.appendChild(field);
  return row;
}

function createRatingRow(ratingBox) {
  const row = document.createElement("div");
  row.className = "field-row field-row--inline";

  const suffix = document.createElement("span");
  suffix.className = "field-suffix";
  suffix.textContent = "/10";

  row.appendChild(ratingBox.title);
  row.appendChild(ratingBox.box);
  row.appendChild(suffix);
  return row;
}

function populateFields(valueBoxes, values = {}) {
  Object.keys(valueBoxes).forEach((key) => {
    valueBoxes[key].setValue(values[key], values[`${key}Typed`]);
  });
}

function clearFields(valueBoxes) {
  Object.values(valueBoxes).forEach((valueBox) => {
    valueBox.clear();
  });
}

function fillField(field, value) {
  field.textContent = value == null ? "" : String(value);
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

Object.assign(globalThis, {
  createTextValue,
  createStaticValue,
  createFieldPair,
  createLabeledRow,
  createRatingRow,
  populateFields,
  clearFields,
  fillField,
  initEnterNavigation,
});
