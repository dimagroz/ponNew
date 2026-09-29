import "../../forms/shared/textbox.js";
import "../../forms/shared/chips.js";
import "../../forms/shared/fields.js";

let formCount = 0;

// One list of saved names and categories is enough for every form on the page,
// and Show All draws one form per link row, so the request is shared.
let chooseListsRequest = null;

function createForm(valueBoxes, urlUi, feedback) {
  function read() {
    const values = {};

    Object.keys(valueBoxes).forEach((key) => {
      const valueBox = valueBoxes[key];
      values[key] = valueBox.getValue();
      if (typeof valueBox.snapshotTyped === "function") {
        values[`${key}Typed`] = valueBox.snapshotTyped();
      }
    });

    return toDraft(values);
  }

  function snapshot() {
    const values = {};

    Object.keys(valueBoxes).forEach((key) => {
      const valueBox = valueBoxes[key];
      values[key] =
        typeof valueBox.snapshotChosen === "function"
          ? valueBox.snapshotChosen()
          : valueBox.getValue();

      if (typeof valueBox.snapshotTyped === "function") {
        values[`${key}Typed`] = valueBox.snapshotTyped();
      }
    });

    return toDraft(values);
  }

  return {
    read,
    snapshot,
    getValues: read,
    snapshotValues: snapshot,
    setValues(values) {
      populateFields(valueBoxes, values);
    },
    restoreValues(values) {
      populateFields(valueBoxes, values);
    },
    clear() {
      clearFields(valueBoxes);
      return urlUi?.afterClear?.() ?? Promise.resolve();
    },
    setFeedback(text) {
      feedback.textContent = text;
    },
    async submit() {
      const values = read();

      if (!values.url) {
        feedback.textContent = "Enter a URL first.";
        return false;
      }

      const response = await saveForm(values);

      if (!response?.ok) {
        feedback.textContent = "Could not save. Reload the extension and try again.";
        return false;
      }

      if (!response.data) {
        feedback.textContent = "That link is already added.";
        return false;
      }

      clearFields(valueBoxes);
      await (urlUi?.afterClear?.() ?? Promise.resolve());
      feedback.textContent = "Saved.";
      return true;
    },
  };
}

function nextFormId() {
  return `add-item-${++formCount}`;
}

function createFormPanel() {
  const panel = document.createElement("section");
  panel.className = "add-item-panel";
  panel.setAttribute("aria-label", "Add new item");
  return panel;
}

function appendSharedFields(panel, formId) {
  const namesPair = createFieldPair(`${formId}-names`, "Names", "field-input field-input--wide-locked", false);
  const categoriesPair = createFieldPair(`${formId}-categories`, "Categories", "field-input field-input--wide-locked", false);
  const ratingPair = createFieldPair(`${formId}-rating`, "Rating", "field-input field-input--rating", false);
  const descriptionPair = createFieldPair(`${formId}-description`, "Description", "field-input field-input--description", true);
  const names = new Textbox(namesPair.box, namesPair.title, "fixed");
  const categories = new Textbox(categoriesPair.box, categoriesPair.title, "fixed");
  const rating = new Textbox(ratingPair.box, ratingPair.title, "fixed");
  const description = new Textbox(descriptionPair.box, descriptionPair.title, "grow");

  const namesPicker = new ChipMenu(names.box);
  const categoriesPicker = new ChipMenu(categories.box);

  panel.appendChild(createLabeledRow(names.title, namesPicker.element));
  panel.appendChild(createLabeledRow(categories.title, categoriesPicker.element));
  panel.appendChild(createRatingRow(rating));
  panel.appendChild(createLabeledRow(description.title, description.box));

  return {
    itemNamesInput: names.box,
    itemCategoriesInput: categories.box,
    itemRatingInput: rating.box,
    itemDescriptionInput: description.box,
    namesPicker,
    categoriesPicker,
  };
}

function createFeedback(formId) {
  const feedback = document.createElement("p");
  feedback.className = "form-feedback";
  feedback.id = `${formId}-feedback`;
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  return feedback;
}

function toDraft(values = {}) {
  return formatDraft(values);
}

function saveDraft(kind, raw) {
  const draft = formatDraft(raw);
  if (kind === "editing") {
    return sendBackgroundMessage({ type: SAVE_EDITING_DRAFT, draft });
  }
  return sendBackgroundMessage({ type: SAVE_ADD_NEW_DRAFT, draft });
}

function populateFromDraft(form, draft) {
  form?.restoreValues?.(draft ?? {});
}

function saveToDraft(kind, form) {
  if (!form) {
    return Promise.resolve();
  }

  return saveDraft(kind, form.snapshotValues());
}

function saveForm(raw, options = {}) {
  const form = formatForm(raw);
  if (options.id) {
    return sendBackgroundMessage({ type: UPDATE_FORM, form });
  }
  return sendBackgroundMessage({ type: ADD_FORM, form });
}

async function loadPickerSuggestions(namesPicker, categoriesPicker) {
  if (!chooseListsRequest) {
    chooseListsRequest = sendBackgroundMessage({ type: GET_CHOOSE_LISTS });
  }

  const response = await chooseListsRequest;

  if (!response?.ok) {
    return;
  }

  namesPicker.setSuggestions(response.data?.names ?? []);
  categoriesPicker.setSuggestions(response.data?.categories ?? []);
}

Object.assign(globalThis, {
  createForm,
  nextFormId,
  createFormPanel,
  appendSharedFields,
  createFeedback,
  toDraft,
  saveDraft,
  populateFromDraft,
  saveToDraft,
  saveForm,
  loadPickerSuggestions,
});
