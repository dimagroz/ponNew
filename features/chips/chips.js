// Chosen labels and which suggestions are still available.

class Chips {
  constructor() {
    this.chosenLabels = new Set();
    this.suggestions = [];
    this.typed = "";
  }

  add(label) {
    if (!label || this.chosenLabels.has(label)) {
      return false;
    } else {
      this.chosenLabels.add(label);
      return true;
    }
  }

  remove(label) {
    this.chosenLabels.delete(label);
  }

  typedWords() {
    return this.typed
      .split(",")
      .map((word) => word.trim())
      .filter(Boolean);
  }

  labelHidden(label) {
    const typed = this.typed.trim().toLowerCase();
    return this.chosenLabels.has(label) || !label.toLowerCase().includes(typed);
  }

  setSuggestions(labels) {
    this.suggestions = labels;
  }

  getValue() {
    return [...this.chosenLabels];
  }

  snapshotChosen() {
    return [...this.chosenLabels];
  }

  snapshotTyped() {
    return this.typed;
  }

  setValue(value, typed) {
    this.chosenLabels = new Set();
    const labels = value ?? null;
    if (labels !== null) labels.forEach((label) => this.add(label));
    if (typed != null) this.typed = typed;
    else this.typed = "";
  }

  clear() {
    this.chosenLabels = new Set();
    this.typed = "";
  }
}

export { Chips };
