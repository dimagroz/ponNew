import { ExpandedView } from "../../ui-animations/expanded-view/expanded-view.js";
import { clearPanel } from "../../features/forms/form-ui.js";
import { getDraftObj } from "../../features/forms/form-data.js";
import { createEditFormComponent } from "../edit-form/edit-form.js";
import { createTagsView } from "../tags-view/tags-view.js";

const formHtml = await fetch(new URL("./show-form.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.querySelector(".show-form").innerHTML;
  });

const partMotion = { expandAnimation: true, collapseAnimation: true };
const OPEN_MARGIN = 6;
const EDITOR_BOTTOM = 12;

class ShowForm {
  constructor(anchor, form, options = {}) {
    if (!anchor) throw new Error("Element is required");

    anchor.classList.add("show-form");
    anchor.innerHTML = formHtml;
    this.element = anchor;
    this.url = form.url;
    this.editing = false;
    this.linkLine = bindStaticUrl(this.element.querySelector(".show-form__link"));
    this.link = createTagsView(form);
    this.element.querySelector("[data-part=expanded-clip]").appendChild(this.link.element);

    this.cancel = this.element.querySelector("[data-part=cancel]");
    this.clear = this.element.querySelector("[data-part=clear]");
    const setTags = this.element.querySelector('[data-slider="content"]');
    this.editForm = createEditFormComponent(this.element.querySelector("[data-part=editor-clip]"), setTags);
    this.editForm.show(form);
    this.cancel.addEventListener("click", () => this.editForm.cancel());
    this.clear.addEventListener("click", () => clearPanel(this.editForm.shared));

    this.expanded = new ExpandedView(this.element.querySelector("[data-part=expanded]"), partMotion);
    this.editor = new ExpandedView(this.element.querySelector("[data-part=editor]"), partMotion);
    this.editLine = new ExpandedView(this.element.querySelector("[data-part=edit-line]"), partMotion);
    this.hideDelete = new ExpandedView(this.element.querySelector("[data-part=hide-delete]"), partMotion);
    this.shell = new ExpandedView(this.element, {
      ...partMotion,
      scrollFit: true,
      scrollBack: true,
    });
    this.parts = [this.expanded, this.editLine, this.hideDelete];
    this.hiddenNote = this.element.querySelector(".show-form__hidden-note");

    if (options.hideSkipToggle) this.element.querySelector('[data-slider="skips"]').hidden = true;
    if (form.hidden) this.setHideOn(true);

    this.element.querySelectorAll(".show-form__choice").forEach((button) => {
      button.addEventListener("click", () => this.onChoice(button));
    });
    this.element.querySelectorAll(".show-form__slider-input").forEach((input) => {
      input.addEventListener("change", () => this.onSlider(input));
    });

    this.show(form);
  }

  setHideOn(hidden) {
    const slider = this.element.querySelector('[data-slider="hide"]');
    const input = slider.querySelector("input");
    input.checked = hidden;
    slider.classList.toggle("is-on", hidden);
  }

  openEdit() {
    return getDraftObj("editing").then((draft) => {
      if (draft !== null && draft.url === this.url) {
        const input = this.element.querySelector('[data-slider="content"] input');
        input.checked = true;
        input.dispatchEvent(new Event("change"));
        this.editForm.show(draft);
      }
    });
  }

  show(next) {
    const url = next.url ?? "";
    const prefix = "https://";
    if (url.slice(0, prefix.length) === prefix) {
      this.linkLine.textContent = url.slice(prefix.length);
    } else {
      this.linkLine.textContent = url;
    }
    this.linkLine.hidden = !next.url;
    this.link.show(next);
  }

  onChoice(button) {
    const input = button.querySelector("input");
    input.checked = !input.checked;
    input.dispatchEvent(new Event("change"));
  }

  onSlider(input) {
    const slider = input.closest(".show-form__slider");
    slider.classList.toggle("is-on", input.checked);
    if (slider.dataset.slider === "content") {
      slider.setAttribute("aria-expanded", String(input.checked));
      this.showContentEdit(input.checked);
    } else if (slider.classList.contains("show-form__choice")) slider.setAttribute("aria-pressed", String(input.checked));
    else if (slider.dataset.slider === "hide") this.setEditLineOpen(!input.checked);
  }

  expand() {
    const hideOn = this.element.querySelector('[data-slider="hide"] input').checked;
    const contentOn = this.element.querySelector('[data-slider="content"] input').checked;
    const skipsOn = this.element.querySelector('[data-slider="skips"] input').checked;
    const closed = this.parts.filter((part) => {
      if (part === this.editLine && hideOn) return false;
      if (part === this.expanded && contentOn) return false;
      if (part === this.hideDelete && (contentOn || skipsOn)) return false;
      return !part.element.classList.contains("is-open");
    });
    if (closed.length > 0 || !this.element.classList.contains("is-open")) {
      this.applyChanges(closed.map((part) => ({ part, open: true })));
    }
    if (hideOn) this.hiddenNote.hidden = false;
  }

  collapse() {
    this.editing = false;
    const open = this.parts.filter((part) => part.element.classList.contains("is-open"));
    const editorOpen = this.editor.element.classList.contains("is-open");
    if (open.length > 0 || editorOpen || this.element.classList.contains("is-open")) {
      open.forEach((part) => part.collapse());
      if (editorOpen) this.editor.collapse();
      this.cancel.hidden = true;
      this.clear.hidden = true;
      const contentSlider = this.element.querySelector('[data-slider="content"]');
      const contentInput = contentSlider.querySelector("input");
      contentInput.checked = false;
      contentSlider.classList.remove("is-on");
      return this.shell.collapse(0);
    } else {
      return Promise.resolve();
    }
  }

  showContentEdit(open) {
    this.editing = open;
    this.cancel.hidden = true;
    this.clear.hidden = true;
    const opening = open ? this.editor : this.expanded;
    const closing = open ? this.expanded : this.editor;
    const skipsOn = this.element.querySelector('[data-slider="skips"] input').checked;
    const changes = [
      { part: closing, open: false },
      { part: opening, open: true, onFinish: open ? () => { this.cancel.hidden = false; this.clear.hidden = false; } : null },
      { part: this.hideDelete, open: !open && !skipsOn },
    ];
    if (open) changes.push({ part: this.editLine, open: true });
    this.applyChanges(changes);
  }

  setEditLineOpen(open) {
    this.hiddenNote.hidden = open;
    this.applyChanges([{ part: this.editLine, open }]);
  }

  applyChanges(changes) {
    const still = this.element.dataset.restoring === "true";
    const views = [this.expanded, this.editor, this.editLine, this.hideDelete, this.shell];
    if (still) {
      views.forEach((view) => {
        view.expandAnimation = false;
        view.collapseAnimation = false;
      });
    }
    const starting = changes.filter((change) => {
      const isOpen = change.part.element.classList.contains("is-open");
      return change.open !== isOpen;
    });
    changes.forEach((change) => {
      const isOpen = change.part.element.classList.contains("is-open");
      if (change.open === isOpen && change.onFinish) change.onFinish();
    });
    if (starting.length > 0 || !this.element.classList.contains("is-open")) {
      this.shell.expand(this.settledHeight(changes));
      starting.forEach((change) => {
        if (change.open) change.part.expand(undefined, change.onFinish);
        else change.part.collapse(undefined, change.onFinish);
      });
    }
    if (still) {
      views.forEach((view) => {
        view.expandAnimation = true;
        view.collapseAnimation = true;
      });
    }
  }

  settledHeight(changes) {
    const openByElement = new Map(changes.map((change) => [change.part.element, change.open]));
    const clip = this.element.querySelector(".show-form__clip");
    const style = getComputedStyle(clip);
    const frame = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);

    return frame + [...clip.children].reduce((total, child) => {
      const open = openByElement.has(child) ? openByElement.get(child) : !child.classList.contains("expanded-view") || child.classList.contains("is-open");
      if (open && !child.hidden) {
        const content = child.classList.contains("expanded-view") ? child.firstElementChild : child;
        const gap = child.matches(".show-form__editor, .show-form__edit, .show-form__hide, .link-details-panel__skip-box") ? OPEN_MARGIN : 0;
        const editorPad = child.matches(".show-form__editor") && !child.classList.contains("is-open") ? EDITOR_BOTTOM : 0;
        return total + content.scrollHeight + gap + editorPad;
      } else {
        return total;
      }
    }, 0);
  }
}

function bindStaticUrl(line) {
  const syncOverflow = () => {
    const overflows = !line.classList.contains("is-expanded") && line.scrollWidth > line.clientWidth;
    line.classList.toggle("is-overflowing", overflows);
  };

  line.addEventListener("click", () => {
    if (line.classList.contains("is-overflowing")) {
      line.classList.add("is-expanded");
      line.classList.remove("is-overflowing");
    }
  });

  function collapseIfLeft() {
    new Promise((resolve) => setTimeout(resolve, 250)).then(() => {
      if (!line.matches(":hover") && line.classList.contains("is-expanded")) {
        line.classList.remove("is-expanded");
        requestAnimationFrame(syncOverflow);
      }
    });
  }

  line.addEventListener("mouseleave", collapseIfLeft);

  new MutationObserver(() => requestAnimationFrame(syncOverflow)).observe(line, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  window.addEventListener("resize", syncOverflow);
  requestAnimationFrame(syncOverflow);

  return line;
}

export { ShowForm };
