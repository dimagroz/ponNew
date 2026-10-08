// Chips and the suggestion menu for a names or categories box.

class ChipMenu {
  constructor(field, suggestionsPromise) {
    this.field = field;
    this.chosenLabels = new Set();
    this.suggestions = [];

    const picker = field.parentElement?.classList.contains("field-picker") ? field.parentElement : null;
    const chosenBox = picker?.querySelector(":scope > .field-picker__chosen");
    const menu = picker?.querySelector(":scope > .field-picker__menu");

    if (picker && chosenBox && menu) {
      this.element = picker;
      this.chosenBox = chosenBox;
      this.menu = menu;
    } else {
      this.element = document.createElement("div");
      this.element.className = "field-picker";
      this.chosenBox = document.createElement("div");
      this.chosenBox.className = "field-picker__chosen";
      this.menu = document.createElement("ul");
      this.menu.className = "field-picker__menu";
      this.menu.hidden = true;
      this.element.append(this.field, this.chosenBox, this.menu);
    }

    this.bindField();
    suggestionsPromise?.then((labels) => this.setSuggestions(labels));
  }

  addChip(label) {
    if (!label || this.chosenLabels.has(label)) {
      return;
    }

    this.chosenLabels.add(label);

    const chip = document.createElement("button");
    chip.className = "field-picker__chip";
    chip.type = "button";
    chip.textContent = label;
    chip.title = "Remove";
    chip.addEventListener("click", () => {
      this.chosenLabels.delete(label);
      chip.remove();
      this.syncMenu();
      //this.field.focus();
    });

    this.chosenBox.appendChild(chip);
    this.chosenBox.scrollTop = this.chosenBox.scrollHeight;
  }

  typedWords() {
    return String(this.field.textContent)
      .split(",")
      .map((word) => word.trim())
      .filter(Boolean);
  }

  commitTypedLabels() {
    const labels = this.typedWords();

    if (!labels.length) { //0 is false
      return false;
    }

    labels.forEach((label) => this.addChip(label));
    this.field.textContent = "";
    this.syncMenu();
    return true;
  }

  syncMenu() {
    const typed = this.field.textContent.trim().toLowerCase();
    let visibleCount = 0;

    Array.from(this.menu.children).forEach((option) => {
      const label = option.dataset.label;
      const isHidden = this.chosenLabels.has(label) || !label.toLowerCase().includes(typed);
      option.hidden = isHidden;

      if (!isHidden) {
        visibleCount += 1;
      }
    });

    this.menu.hidden = visibleCount === 0 || !this.isPickerActive();
  }

  // The menu needs the box to be clicked into, plus either the pointer inside
  // the control or something typed in the box. Typing keeps it open so the
  // filtered list stays visible while the mouse is elsewhere.
  isPickerActive() {
    if (!this.element.contains(document.activeElement)) {
      return false;
    }

    return this.isPointerInside() || this.field.textContent.trim() !== "";
  }

  // Only the field and the menu count. The picker stretches across the whole
  // row, so testing it would count the empty space beside the field, and the
  // chips sitting to the right are not part of the box being typed into.
  isPointerInside() {
    return this.field.matches(":hover") || this.menu.matches(":hover");
  }

  bindField() {
    this.field.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== ",") {
        return;
      }

      event.preventDefault();

      if (this.commitTypedLabels()) {
        event.stopImmediatePropagation();
      }
    });

    this.field.addEventListener("mousedown", () => this.field.textbox.setFocus());
    this.field.addEventListener("input", () => this.syncMenu());
    this.field.addEventListener("focus", () => this.syncMenu());

    const keepFocus = (event) => event.preventDefault();
    this.chosenBox.addEventListener("mousedown", keepFocus);
    this.menu.addEventListener("mousedown", keepFocus);
    document.addEventListener("mousedown", (event) => {
      const inside = this.field.contains(event.target)
        || this.chosenBox.contains(event.target)
        || this.menu.contains(event.target);
      if (!inside) this.field.textbox.clearFocus();
    });

    [this.field, this.menu].forEach((hoverTarget) => {
      hoverTarget.addEventListener("mouseenter", () => this.syncMenu());
      hoverTarget.addEventListener("mouseleave", () => this.syncMenu());
    });

    document.addEventListener("focusin", () => {
      if (!this.element.contains(document.activeElement)) {
        this.menu.hidden = true;
      }
    });

    // Scrolling can move the box out from under a resting pointer, which fires no
    // mouse event of its own. Capture catches scrolling in any ancestor.
    document.addEventListener("scroll", () => this.syncMenu(), true);
  }

  setSuggestions(labels) {
    this.suggestions = Array.isArray(labels) ? labels : [];
    this.menu.replaceChildren();

    this.suggestions.forEach((label) => {
      const option = document.createElement("li");
      option.className = "field-picker__option";
      option.dataset.label = label;

      const optionButton = document.createElement("button");
      optionButton.type = "button";
      optionButton.className = "field-picker__option-btn";
      optionButton.textContent = label;
      optionButton.addEventListener("click", () => {
        this.addChip(label);
        this.field.textContent = "";
        this.syncMenu();
        this.field.textbox.setFocus();
      });

      option.appendChild(optionButton);
      this.menu.appendChild(option);
    });

    this.syncMenu();
  }

  getValue() {
    return [...this.chosenLabels];
  }

  snapshotChosen() {
    return [...this.chosenLabels];
  }

  snapshotTyped() {
    return this.field.textContent;
  }

  setValue(value, typed) {
    this.chosenLabels.clear();
    this.chosenBox.replaceChildren();
    this.field.textContent = "";

    if (Array.isArray(value)) {
      value.forEach((label) => this.addChip(label));
    }

    if (typed != null) {
      this.field.textContent = String(typed);
    }

    this.syncMenu();
  }

  clear() {
    this.chosenLabels.clear();
    this.chosenBox.replaceChildren();
    this.field.textContent = "";
    this.syncMenu();
  }
}

globalThis.ChipMenu = ChipMenu;
