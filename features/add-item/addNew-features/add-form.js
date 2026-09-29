import "../shared-features/form.js";
import "../../forms/shared/fields.js";
import "./url.js";

function buildAddForm(container, values = {}, options = {}) {
  const formId = nextFormId();
  const panel = createFormPanel();
  const urlUi = createAddUrlUi(formId);
  const siteLinkInput = urlUi.input;
  const addClickHandler = options.onAddClick || ((form) => form.submit());
  const clearClickHandler = options.onClearClick || ((form) => {
    form.clear();
    form.setFeedback("");
  });

  panel.appendChild(urlUi.row);
  panel.appendChild(
    createLabeledRow(urlUi.textbox.title, siteLinkInput, {
      extraClass: "field-row--url",
    })
  );

  const fields = appendSharedFields(panel, formId);
  const valueBoxes = {
    url: createUrlValue(siteLinkInput),
    names: fields.namesPicker,
    categories: fields.categoriesPicker,
    rating: createTextValue(fields.itemRatingInput),
    description: createTextValue(fields.itemDescriptionInput),
  };

  const feedback = createFeedback(formId);
  const form = createForm(valueBoxes, urlUi, feedback);
  panel.appendChild(
    createActionRow(formId, () => addClickHandler(form), () => clearClickHandler(form))
  );
  panel.appendChild(feedback);
  container.appendChild(panel);

  populateFromDraft(form, values);
  loadPickerSuggestions(fields.namesPicker, fields.categoriesPicker);
  initEnterNavigation([
    siteLinkInput,
    fields.itemNamesInput,
    fields.itemCategoriesInput,
    fields.itemRatingInput,
    fields.itemDescriptionInput,
    panel.querySelector(".action-btn"),
  ]);
  initAddUrl(urlUi, panel, valueBoxes, options.prefillCurrentTab !== false);
  return form;
}

// helper ----------------

function createActionRow(formId, addClickHandler, clearClickHandler) {
  const row = document.createElement("div");
  row.className = "action-row";

  const addButton = document.createElement("button");
  addButton.id = `${formId}-add`;
  addButton.className = "action-btn";
  addButton.type = "button";
  addButton.textContent = "Add";
  addButton.addEventListener("click", addClickHandler);

  const clearButton = document.createElement("button");
  clearButton.id = `${formId}-clear`;
  clearButton.className = "action-btn action-btn--secondary";
  clearButton.type = "button";
  clearButton.textContent = "Clear";
  clearButton.addEventListener("click", clearClickHandler);

  row.appendChild(addButton);
  row.appendChild(clearButton);
  return row;
}

globalThis.buildAddForm = buildAddForm;
