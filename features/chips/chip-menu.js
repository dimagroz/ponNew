// The names or categories box: field, chips, and suggestion menu.

import { Chips } from "./chips.js";

class ChipMenu extends Chips {
  constructor(field, menu, chosenBox, suggestionsPromise, keepMenuOpen = false, menuOnly = false) {
    super();
    if (!field) throw new Error("Text box is required");
    if (!menu) throw new Error("Drop down is required");
    if (!chosenBox) throw new Error("Chips element is required");

    this.field = field;
    this.menu = menu;
    this.chosenBox = chosenBox;
    this.keepMenuOpen = keepMenuOpen;
    this.menuOnly = menuOnly;

    this.bindField();
    suggestionsPromise?.then((labels) => this.setSuggestions(labels));
  }

  addChip(label) {
    if (this.add(label)) this.paintChip(label);
  }

  paintChip(label) {
    const chip = document.createElement("button");
    chip.className = "field-picker__chip";
    chip.type = "button";
    chip.textContent = label;
    chip.title = "Remove";
    chip.addEventListener("click", () => {
      this.remove(label);
      chip.remove();
      this.syncMenu();
      //this.field.focus();
    });

    this.chosenBox.appendChild(chip);
    this.chosenBox.scrollTop = this.chosenBox.scrollHeight;
  }

  paintChosen() {
    this.chosenBox.replaceChildren();
    this.field.textContent = this.typed;
    this.snapshotChosen().forEach((label) => this.paintChip(label));
    this.syncMenu();
  }

  commitTypedLabels() {
    this.typed = this.field.textContent;
    const labels = this.typedWords();
    if (!labels.length) {
      return false;
    } else {
      labels.forEach((label) => this.addChip(label));
      this.field.textContent = "";
      this.syncMenu();
      return true;
    }
  }

  syncMenu() {
    this.typed = this.field.textContent;
    let visibleCount = 0;

    Array.from(this.menu.children).forEach((option) => {
      const isHidden = this.labelHidden(option.dataset.label);
      option.hidden = isHidden;
      if (!isHidden) visibleCount += 1;
    });

    if (this.keepMenuOpen) this.menu.hidden = visibleCount === 0;
    else this.menu.hidden = visibleCount === 0 || !this.isPickerActive();
  }

  // The menu needs the box to be clicked into, plus either the pointer inside
  // the control or something typed in the box. Typing keeps it open so the
  // filtered list stays visible while the mouse is elsewhere.
  containsFocus() {
    const active = document.activeElement;
    return this.field.contains(active)
      || this.chosenBox.contains(active)
      || this.menu.contains(active);
  }

  isPickerActive() {
    if (!this.containsFocus()) {
      return false;
    } else {
      return this.isPointerInside() || this.typed.trim() !== "";
    }
  }

  // Only the field and the menu count. The picker stretches across the whole
  // row, so testing it would count the empty space beside the field, and the
  // chips sitting to the right are not part of the box being typed into.
  isPointerInside() {
    return this.field.matches(":hover") || this.menu.matches(":hover");
  }

  bindField() {
    this.field.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && this.menuOnly) {
        event.preventDefault();
        this.focusTopOption();
        event.stopImmediatePropagation();
      } else if ((event.key === "Enter" || event.key === ",") && !this.menuOnly) {
        event.preventDefault();
        if (this.commitTypedLabels()) event.stopImmediatePropagation();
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
      if (!this.keepMenuOpen && !this.containsFocus()) this.menu.hidden = true;
    });

    // Scrolling can move the box out from under a resting pointer, which fires no
    // mouse event of its own. Capture catches scrolling in any ancestor.
    document.addEventListener("scroll", () => this.syncMenu(), true);
  }

  focusTopOption() {
    let top = null;
    Array.from(this.menu.children).forEach((option) => {
      if (!option.hidden && top === null) top = option.querySelector("button");
    });
    if (top) top.focus();
  }

  setSuggestions(labels) {
    super.setSuggestions(labels);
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

  setValue(value, typed) {
    super.setValue(value, typed);
    this.paintChosen();
  }

  clear() {
    super.clear();
    this.paintChosen();
  }
}

export { ChipMenu };
