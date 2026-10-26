import { ExpandedView, EXPAND_MS } from "../../ui-animations/expanded-view/expanded-view.js";
import { clearPanel } from "../../features/forms/form-ui.js";
import { discardDraftObj, getShowFormItems, hideFormObj, removeFormObj } from "../../features/forms/form-data.js";
import { createEditFormComponent } from "../edit-form/edit-form.js";
import { createTagsView } from "../tags-view/tags-view.js";
import { createTimeSkips } from "../time-skips/time-skips.js";

const formHtml = await fetch(new URL("./show-form.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.querySelector(".show-form").innerHTML;
  });

const partMotion = { expandAnimation: true, collapseAnimation: true };
const OPEN_MARGIN = 6;
const EDITOR_BOTTOM = 12;

function defaultShowForm() {
  return {
    draftCheck: true,
    slideOpen: true,
    slideClose: true,
    showSkips: true,
    showEdit: true,
    showDelete: true,
    items: null,
    outerSlide: true,
    autoScroll: true,
  };
}

function showFormOptions(given = null) {
  const options = defaultShowForm();
  if (given !== null) {
    const names = Object.keys(given);
    for (let index = 0; index < names.length; index++) options[names[index]] = given[names[index]];
  }
  return options;
}

class ShowForm {
  constructor(saveState, anchor) {
    if (!saveState) throw new Error("Save state is required");
    if (!anchor) throw new Error("Element is required");

    anchor.classList.add("show-form");
    anchor.innerHTML = formHtml;
    this.element = anchor;
    this.form = { url: null, row: null, saved: null };
    this.still = false;
    this.link = {
      line: bindStaticUrl(this.element.querySelector(".show-form__link")),
      tags: null,
    };
    this.edit = {
      cancel: this.element.querySelector("[data-part=cancel]"),
      clear: this.element.querySelector("[data-part=clear]"),
      save: saveState,
      form: null,
      base: null,
      on: false,
    };

    const expanded = new ExpandedView(this.element.querySelector("[data-part=expanded]"), partMotion);
    const editor = new ExpandedView(this.element.querySelector("[data-part=editor]"), partMotion);
    const editLine = new ExpandedView(this.element.querySelector("[data-part=edit-line]"), partMotion);
    const skips = new ExpandedView(this.element.querySelector("[data-part=skips]"), partMotion);
    const hideDelete = new ExpandedView(this.element.querySelector("[data-part=hide-delete]"), partMotion);
    const shell = new ExpandedView(this.element, {
      ...partMotion,
      scrollFit: true,
      scrollBack: true,
    });
    this.view = {
      expanded,
      editor,
      editLine,
      skips,
      hideDelete,
      shell,
      note: this.element.querySelector(".show-form__hidden-note"),
      parts: [expanded, editLine, hideDelete],
    };

    this.element.querySelectorAll(".show-form__choice").forEach((button) => {
      button.addEventListener("click", () => this.onChoice(button));
    });
    this.element.querySelectorAll(".show-form__slider-input").forEach((input) => {
      input.addEventListener("change", () => this.onSlider(input));
    });
    this.element.querySelector(".show-form__delete").addEventListener("click", () => {
      removeFormObj(this.form.url, this.form.row);
    });
  }

  static open(saveState, anchor, override = null, url, row = null) {
    if (!url) throw new Error("Url is required");
    const options = showFormOptions(override);
    const ready = options.items !== null ? Promise.resolve(options.items) : getShowFormItems(url);
    return ready.then((items) => {
      if (items.form === null) throw new Error("Form is required");
      const showForm = new ShowForm(saveState, anchor);
      showForm.form.row = row;
      showForm.mount(items);
      showForm.applyShown(options);
      if (!items.skipParts) showForm.element.querySelector('[data-slider="skips"]').hidden = true;
      if (options.draftCheck && items.draft !== null) options.autoScroll = false;
      if (!options.outerSlide || !options.autoScroll) showForm.view.shell.scrollFit = false;
      if (!options.outerSlide) showForm.setSlide(false, false);
      else showForm.setSlide(options.slideOpen, options.slideClose);
      let opened;
      if (options.draftCheck && items.draft !== null) {
        showForm.prepareDraft(items.draft);
        opened = Promise.resolve(showForm.edit.save("add")).then((ok) => {
          if (ok === true) showForm.showContentEdit(true);
          else showForm.expand();
          return showForm;
        });
      } else {
        showForm.expand();
        opened = showForm;
      }
      return Promise.resolve(opened).then((openedForm) => {
        if (!options.outerSlide) openedForm.setSlide(options.slideOpen, options.slideClose);
        openedForm.view.shell.scrollFit = options.autoScroll;
        return openedForm;
      });
    });
  }

  prepareDraft(draft) {
    this.edit.base = draft;
    this.edit.form.show(draft);
    this.still = true;
    const slider = this.element.querySelector('[data-slider="content"]');
    const input = slider.querySelector("input");
    input.checked = true;
    slider.classList.add("is-on");
    slider.setAttribute("aria-expanded", "true");
  }

  mount(items) {
    const form = items.form;
    this.form.url = form.url;
    this.form.saved = form;
    this.edit.base = form;
    this.link.tags = createTagsView(form);
    this.element.querySelector("[data-part=expanded-clip]").appendChild(this.link.tags.element);
    const setTags = this.element.querySelector('[data-slider="content"]');
    this.edit.form = createEditFormComponent(this.element.querySelector("[data-part=editor-clip]"), setTags, {
      names: items.names,
      categories: items.categories,
    });
    this.edit.form.show(form);
    this.edit.form.onCancel(() => this.cancelEdit());
    this.edit.cancel.addEventListener("click", () => this.edit.form.cancel());
    this.edit.clear.addEventListener("click", () => clearPanel(this.edit.form.shared));
    this.skips = createTimeSkips(form);
    this.element.querySelector("[data-part=skips-clip]").appendChild(this.skips.element);
    if (form.hidden) this.setHideOn(true);
    const prefix = "https://";
    if (form.url.slice(0, prefix.length) === prefix) {
      this.link.line.textContent = form.url.slice(prefix.length);
    } else {
      this.link.line.textContent = form.url;
    }
  }

  setHideOn(hidden) {
    const slider = this.element.querySelector('[data-slider="hide"]');
    const input = slider.querySelector("input");
    input.checked = hidden;
    slider.classList.toggle("is-on", hidden);
  }

  saveEdit() {
    if (this.edit.on) return this.edit.form.saveForm(this.form.row);
  }

  saveStateEdit() {
    if (this.edit.on) return this.edit.form.saveDraft();
  }

  close(override = null) {
    const options = showFormOptions(override);
    this.applyShown(options);
    this.setSlide(options.slideOpen, options.slideClose);
    return Promise.resolve(this.edit.save("remove")).then((ok) => {
      if (ok === true) return this.collapse();
    });
  }

  applyShown(options) {
    this.element.querySelector('[data-slider="skips"]').hidden = !options.showSkips;
    this.element.querySelector('[data-slider="content"]').hidden = !options.showEdit;
    this.element.querySelector(".show-form__delete").hidden = !options.showDelete;
  }

  setSlide(slideOpen, slideClose) {
    const views = [this.view.expanded, this.view.editor, this.view.editLine, this.view.skips, this.view.hideDelete, this.view.shell];
    for (let index = 0; index < views.length; index++) {
      views[index].expandAnimation = slideOpen;
      views[index].collapseAnimation = slideClose;
    }
  }

  onChoice(button) {
    const input = button.querySelector("input");
    input.checked = !input.checked;
    input.dispatchEvent(new Event("change"));
  }

  onSlider(input) {
    const slider = input.closest(".show-form__slider");
    if (slider.dataset.slider === "content") {
      this.whenTrue(this.edit.save(input.checked ? "add" : "remove"), input, slider, () => {
        slider.setAttribute("aria-expanded", String(input.checked));
        this.showContentEdit(input.checked);
      });
    } else if (slider.dataset.slider === "skips") {
      slider.classList.toggle("is-on", input.checked);
      slider.setAttribute("aria-pressed", String(input.checked));
      this.showSkips(input.checked);
    } else if (slider.dataset.slider === "hide") {
      this.whenTrue(hideFormObj(this.form.url, input.checked, this.form.row), input, slider, () => {
        this.setEditLineOpen(!input.checked);
      });
    }
  }

  whenTrue(sent, input, slider, action) {
    Promise.resolve(sent).then((ok) => {
      if (ok === true) {
        slider.classList.toggle("is-on", input.checked);
        action();
      } else {
        input.checked = !input.checked;
      }
    });
  }

  cancelEdit() {
    discardDraftObj("editing");
    this.edit.form.show(this.edit.base);
    const input = this.element.querySelector('[data-slider="content"] input');
    if (input.checked) {
      input.checked = false;
      input.dispatchEvent(new Event("change"));
    }
  }

  showSkips(open) {
    sendBackgroundMessage({ type: SET_EDIT_SKIPS, enabled: open });
    if (open) this.skips.load();
    const contentOn = this.element.querySelector('[data-slider="content"] input').checked;
    this.applyChanges([
      { part: this.view.skips, open },
      { part: this.view.hideDelete, open: !open && !contentOn },
    ]);
  }

  expand() {
    const hideOn = this.element.querySelector('[data-slider="hide"] input').checked;
    const contentOn = this.element.querySelector('[data-slider="content"] input').checked;
    const skipsOn = this.element.querySelector('[data-slider="skips"] input').checked;
    const closed = this.view.parts.filter((part) => {
      if (part === this.view.editLine && hideOn) return false;
      if (part === this.view.expanded && contentOn) return false;
      if (part === this.view.hideDelete && (contentOn || skipsOn)) return false;
      return !part.element.classList.contains("is-open");
    });
    if (closed.length > 0 || !this.element.classList.contains("is-open")) {
      this.applyChanges(closed.map((part) => ({ part, open: true })));
    }
    if (hideOn) this.view.note.hidden = false;
  }

  collapse() {
    this.edit.on = false;
    const open = this.view.parts.filter((part) => part.element.classList.contains("is-open"));
    const editorOpen = this.view.editor.element.classList.contains("is-open");
    if (open.length > 0 || editorOpen || this.element.classList.contains("is-open")) {
      open.forEach((part) => part.collapse());
      if (editorOpen) this.view.editor.collapse();
      this.edit.cancel.hidden = true;
      this.edit.clear.hidden = true;
      const contentSlider = this.element.querySelector('[data-slider="content"]');
      const contentInput = contentSlider.querySelector("input");
      contentInput.checked = false;
      contentSlider.classList.remove("is-on");
      return this.view.shell.collapse(0);
    } else {
      return Promise.resolve();
    }
  }

  showContentEdit(open) {
    this.edit.on = open;
    this.tuck(open);
    this.edit.cancel.hidden = true;
    this.edit.clear.hidden = true;
    const opening = open ? this.view.editor : this.view.expanded;
    const closing = open ? this.view.expanded : this.view.editor;
    const skipsOn = this.element.querySelector('[data-slider="skips"] input').checked;
    const changes = [
      { part: closing, open: false },
      { part: opening, open: true, onFinish: open ? () => { this.edit.cancel.hidden = false; this.edit.clear.hidden = false; } : null },
      { part: this.view.hideDelete, open: !open && !skipsOn },
    ];
    if (open) changes.push({ part: this.view.editLine, open: true });
    this.applyChanges(changes);
  }

  setEditLineOpen(open) {
    this.view.note.hidden = open;
    this.applyChanges([{ part: this.view.editLine, open }]);
  }

  applyChanges(changes) {
    const starting = changes.filter((change) => {
      const isOpen = change.part.element.classList.contains("is-open");
      return change.open !== isOpen;
    });
    changes.forEach((change) => {
      const isOpen = change.part.element.classList.contains("is-open");
      if (change.open === isOpen && change.onFinish) change.onFinish();
    });
    if (starting.length > 0 || !this.element.classList.contains("is-open")) {
      this.view.shell.expand(this.settledHeight(changes));
      starting.forEach((change) => {
        if (change.open) change.part.expand(undefined, change.onFinish);
        else change.part.collapse(undefined, change.onFinish);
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
        const gap = child.matches(".show-form__editor, .show-form__edit, .show-form__skips, .show-form__hide") ? OPEN_MARGIN : 0;
        const editorPad = child.matches(".show-form__editor") && !child.classList.contains("is-open") ? EDITOR_BOTTOM : 0;
        const padStyle = child.classList.contains("show-form__pad") ? getComputedStyle(child) : null;
        const line = padStyle ? parseFloat(padStyle.borderTopWidth) + parseFloat(padStyle.borderBottomWidth) : 0;
        return total + content.scrollHeight + line + gap + editorPad;
      } else {
        return total;
      }
    }, 0);
  }

  tuck(open) {
    const title = document.getElementById("home-extension-title");
    const button = document.getElementById("private-btn");
    const details = document.querySelector(".home-site-details");
    if (title && button && details) {
      if (!this.tuckSlides) {
        const warning = document.querySelector(".info-panel--warning");
        const info = document.querySelector(".info-panel:not(.info-panel--warning)");
        this.tuckSlides = {
          private: new ExpandedView(button, { slide: true }),
          warning: warning ? new ExpandedView(warning, { slide: true }) : null,
          info: info ? new ExpandedView(info, { slide: true }) : null,
          details: new ExpandedView(details, { slide: true }),
        };
      }
      const slides = [this.tuckSlides.private, this.tuckSlides.warning, this.tuckSlides.info, this.tuckSlides.details].filter((slide) => slide && slide.element.isConnected);
      const distance = tuckDistance(title, button, this.tuckSlides.private);
      const animated = !this.still;
      if (open) slides.forEach((slide) => slide.slideUp(distance, animated));
      else slides.forEach((slide) => slide.slideDown(distance, animated));
      tuckSection(details, open ? distance : 0, animated);
    }
    this.still = false;
  }
}

function tuckDistance(title, button, slide) {
  const titleBox = title.getBoundingClientRect();
  const buttonBox = button.getBoundingClientRect();
  const titleMid = titleBox.top + titleBox.height / 2;
  const buttonMid = buttonBox.top + buttonBox.height / 2 - slide.currentTranslate();
  return buttonMid - titleMid;
}

function tuckSection(section, distance, animated) {
  section.style.transition = animated ? `transform ${EXPAND_MS}ms ease, margin-bottom ${EXPAND_MS}ms ease` : "none";
  section.style.marginBottom = distance ? `${-distance}px` : "";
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
