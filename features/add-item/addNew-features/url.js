// URL field for add new: current-tab placeholder, expand while open, and read the text when focus leaves.

import "../../forms/shared/fields.js";
import "../../forms/shared/textbox.js";
import "../shared-features/form.js";
import "./url-status.js";

function createUrlValue(field) {
  return {
    getValue: () => field.textContent.trim() || field.dataset.placeholder || "",
    snapshotChosen: () => field.textContent.trim(),
    setValue: (value) => {
      fillField(field, value);
      syncUrlEmptyClass(field);
    },
    clear: () => {
      field.textbox.clear();
      syncUrlEmptyClass(field);
    },
  };
}

function createAddUrlUi(formId) {
  const status = createUrlStatus();
  const urlPair = createFieldPair(`${formId}-url`, "URL", "field-input field-input--url", false);
  const textbox = new Textbox(urlPair.box, urlPair.title, "expand");
  return { row: status.row, status, useTabButton: status.useTabButton, input: textbox.box, textbox };
}

function initAddUrl(urlUi, panel, valueBoxes, setPlaceholder) {
  const { input, status, useTabButton } = urlUi;
  let lastUrl = "";
  let locked = false;
  let suppressUrlExpand = false;

  function typedUrl() {
    return stripUrl(input.textContent);
  }

  function placeholderUrl() {
    return stripUrl(input.dataset.placeholder || "");
  }

  function updateUrlLab(userEdited = false) {
    showUrlStatus(status, {
      placeholder: placeholderUrl(),
      currentUrl: typedUrl(),
      locked,
      userEdited,
      tabAdded: input.dataset.tabAdded === "true",
    });
  }

  function urlId(url) {
    if (!url) return "";
    return typeof makeIDfromURL === "function" ? makeIDfromURL(url) : url;
  }

  async function checkUrl() {
    const id = urlId(typedUrl());

    if (id === lastUrl) {
      return;
    }

    locked = false;

    if (id) {
      const response = await sendBackgroundMessage({ type: IS_URL_ADDED, url: id });
      locked = Boolean(response?.data);
    }

    setDuplicateUrlLock(panel, locked);
    lastUrl = id;

    if (locked) {
      updateUrlLab();
    }
  }

  function solidifyPlaceholder() {
    if (!input.dataset.placeholder || input.textContent.trim() || !lowerFieldsHaveInput(valueBoxes)) {
      return;
    }

    fillField(input, input.dataset.placeholder);
    syncUrlEmptyClass(input);
    updateUrlLab();
    checkUrl();
  }

  useTabButton.addEventListener("click", () => {
    input.textbox.clear();
    syncUrlEmptyClass(input);
    updateUrlLab();
    checkUrl();
  });

  input.addEventListener("click", () => {
    if (suppressUrlExpand || input.classList.contains("is-expanded")) {
      return;
    }

    input.textbox.expand();
  });

  input.addEventListener("paste", () => {
    suppressUrlExpand = true;
    requestAnimationFrame(() => {
      input.textbox.collapse();
      suppressUrlExpand = false;
      syncUrlEmptyClass(input);
      checkUrl();
      updateUrlLab(true);
    });
  });

  input.addEventListener("input", () => {
    syncUrlEmptyClass(input);
  });

  input.addEventListener("blur", () => {
    checkUrl();
    updateUrlLab(true);
  });

  document.addEventListener("mousedown", (event) => {
    if (!input.classList.contains("is-expanded")) {
      return;
    }

    if (input.contains(event.target)) {
      return;
    }

    input.textbox.collapse();
  });

  panel.addEventListener("input", (event) => {
    if (event.target === input) {
      return;
    }

    solidifyPlaceholder();
  });

  panel.addEventListener("click", (event) => {
    if (
      event.target.closest(".field-picker__chip") ||
      event.target.closest(".field-picker__option-btn")
    ) {
      solidifyPlaceholder();
    }
  });

  urlUi.afterClear = async () => {
    if (input.dataset.placeholder) {
      const response = await sendBackgroundMessage({
        type: IS_URL_ADDED,
        url: urlId(input.dataset.placeholder),
      });

      if (response?.data) {
        delete input.dataset.placeholder;
        input.dataset.tabAdded = "true";
      }
    }

    input.textbox.collapse();
    syncUrlEmptyClass(input);
    lastUrl = "";
    locked = false;
    setDuplicateUrlLock(panel, false);
    await checkUrl();
    updateUrlLab();
  };

  if (setPlaceholder) {
    setCurrentTabPlaceholder(input).then(() => {
      solidifyPlaceholder();
      return checkUrl();
    }).then(() => {
      updateUrlLab();
    });
    return;
  }

  checkUrl().then(() => updateUrlLab());
}

async function setCurrentTabPlaceholder(input) {
  const response = await sendBackgroundMessage({ type: GET_CURRENT_URL });
  const currentUrl = response?.ok ? response.data : "";

  if (!currentUrl) {
    syncUrlEmptyClass(input);
    return;
  }

  const stripped = stripUrl(currentUrl);
  const added = await sendBackgroundMessage({
    type: IS_URL_ADDED,
    url: typeof makeIDfromURL === "function" ? makeIDfromURL(currentUrl) : stripped,
  });

  if (added?.data) {
    delete input.dataset.placeholder;
    input.dataset.tabAdded = "true";
  } else {
    delete input.dataset.tabAdded;
    input.dataset.placeholder = stripped;
  }

  syncUrlEmptyClass(input);
}

function syncUrlEmptyClass(field) {
  field.classList.toggle("is-empty", field.textContent.trim() === "");
}

function lowerFieldsHaveInput(valueBoxes) {
  return Boolean(
    valueBoxes.names.snapshotChosen?.().length ||
      valueBoxes.names.snapshotTyped?.()?.trim() ||
      valueBoxes.categories.snapshotChosen?.().length ||
      valueBoxes.categories.snapshotTyped?.()?.trim() ||
      valueBoxes.rating.getValue() ||
      valueBoxes.description.getValue()
  );
}

function setDuplicateUrlLock(panel, locked) {
  if (!panel) {
    return;
  }

  const addButton = panel.querySelector(".action-btn:not(.action-btn--secondary):not(.action-btn--danger)");
  if (addButton) {
    addButton.disabled = locked;
  }

  panel.querySelectorAll(".field-input").forEach((field) => {
    if (!field.textbox || field.textbox.mode === "expand") return;
    if (locked) field.textbox.lock();
    else field.textbox.unlock();
  });
}

Object.assign(globalThis, {
  createUrlValue,
  createAddUrlUi,
  initAddUrl,
});
