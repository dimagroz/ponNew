// The URL is fixed while editing and shown as a label instead of an input.

import "../shared-features/form.js";
import "../../forms/shared/fields.js";

function buildEditForm(container, values = {}, options = {}) {
  const formId = nextFormId();
  const panel = createFormPanel();
  const staticUrlLine = document.createElement("p");
  staticUrlLine.className = "field-static-url";

  panel.appendChild(
    createLabeledRow("URL", staticUrlLine, {
      extraClass: "field-row--url",
      labelFor: staticUrlLine.id,
    })
  );

  const fields = appendSharedFields(panel, formId);
  const valueBoxes = {
    url: createStaticValue(staticUrlLine),
    names: fields.namesPicker,
    categories: fields.categoriesPicker,
    rating: createTextValue(fields.itemRatingInput),
    description: createTextValue(fields.itemDescriptionInput),
  };

  const feedback = createFeedback(formId);
  const form = createForm(valueBoxes, null, feedback);
  panel.appendChild(createEditActionRow(formId, () => options.onCancelClick?.(form)));
  panel.appendChild(feedback);
  container.appendChild(panel);

  populateFromDraft(form, values);
  loadPickerSuggestions(fields.namesPicker, fields.categoriesPicker);
  initEnterNavigation([
    fields.itemNamesInput,
    fields.itemCategoriesInput,
    fields.itemRatingInput,
    fields.itemDescriptionInput,
    panel.querySelector(".action-btn"),
  ]);
  return form;
}

// helper ----------------------

function createEditActionRow(formId, cancelClickHandler) {
  const row = document.createElement("div");
  row.className = "action-row";

  const cancelButton = document.createElement("button");
  cancelButton.id = `${formId}-cancel`;
  cancelButton.className = "action-btn action-btn--secondary";
  cancelButton.type = "button";
  cancelButton.textContent = "Cancel";
  cancelButton.addEventListener("click", cancelClickHandler);

  row.appendChild(cancelButton);
  return row;
}

globalThis.buildEditForm = buildEditForm;
