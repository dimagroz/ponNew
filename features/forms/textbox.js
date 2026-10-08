// One text box and the title that belongs with it.
// mode: "fixed" stays one line, "expand" grows down while open, "grow" always wraps.


class Textbox {
  constructor(box, title, mode) {
    this.box = box;
    this.title = title;
    this.mode = mode;
    this.locked = false;
    box.textbox = this;
    this.bindFocus();
  }

  setFocus() {
    if (!this.locked) {
      this.box.focus();
      this.box.classList.add("is-focused");
    }
  }

  clearFocus() {
    this.box.classList.remove("is-focused");
    this.box.blur();
  }

  bindFocus() {
    this.box.addEventListener("focus", () => {
      if (this.locked) return;
      this.box.classList.add("is-focused");
    });
    this.box.addEventListener("blur", () => {
      this.box.classList.remove("is-focused");
    });
  }

  expand() {
    if (this.mode !== "expand" || this.locked) return;
    this.box.classList.add("is-expanded");
    this.box.setAttribute("aria-multiline", "true");
  }

  collapse() {
    if (this.mode !== "expand") return;
    this.box.classList.remove("is-expanded");
    this.box.setAttribute("aria-multiline", "false");
    this.box.textContent = this.box.textContent.replace(/\n/g, " ");
  }

  lock() {
    this.locked = true;
    this.box.contentEditable = "false";
    this.box.setAttribute("aria-disabled", "true");
    this.box.classList.add("is-locked");
    this.clearFocus();
    this.title.classList.add("is-locked");
  }

  unlock() {
    this.locked = false;
    this.box.contentEditable = "true";
    this.box.setAttribute("aria-disabled", "false");
    this.box.classList.remove("is-locked");
    this.title.classList.remove("is-locked");
  }

  clear() {
    this.box.textContent = "";
    if (this.mode === "expand") this.collapse();
  }
}

globalThis.Textbox = Textbox;
