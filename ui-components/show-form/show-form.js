import { ExpandedView } from "../../ui-animations/expanded-view/expanded-view.js";
import { getFormObj, getShowFormItems, hideFormObj, removeFormObj } from "../../features/forms/form-data.js";
import { createEditFormComponent } from "../edit-form/edit-form.js";
import { createTagsView } from "../tags-view/tags-view.js";
import { createTimeSkips } from "../time-skips/time-skips.js";
import { ShowFormShell } from "./show-form-shell.js";
import { ShowFormUrl } from "./show-form-url.js";


//look over----------------------------------------------------------------------
const formHtml = await fetch(new URL("./show-form.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.querySelector(".show-form").innerHTML;
  });
//----------------------------------------------------------------------------

function defaultShowForm() {
  return {
    draftCheck: true,
    slideOpen: true,
    slideClose: true,
    fullOpen: true,
    fullClose: true,
    showSkips: true,
    showEdit: true,
    showDelete: true,
    showHide: true,
    items: null,
    //outerSlide: true,
    autoScroll: false,
    tuck: null,
    save: null,
  };
}

const URL_LENGTH = 47;

function showFormOptions(given = null) {
  return {
    ...defaultShowForm(),
    ...given,
  };
}

class ShowForm {
  constructor(anchor, url, override = null, row = null) {
    if (!anchor) throw new Error("Element is required");
    if (!url) throw new Error("Url is required");

    anchor.classList.add("show-form");
    anchor.innerHTML = formHtml;
    this.element = anchor;
    this.pageUrl = url;
    this.row = row;
    this.shown = {
      tagsOpen: false,
      skipsOpen: false,
      hidden: false,
      tagsShown: false,
      skipsShown: false,
    };
    this.options = showFormOptions(override);
    this.query = this.setQueries();
    this.views = this.setViews();
    this.shell = new ShowFormShell(this.element, this.options);
    this.setListeners();
    this.ready = this.loadItems(url);
  }

  loadItems(url) {
    const given = this.options.items;
    this.options.items = null;
    const ready = given !== null ? Promise.resolve(given) : getShowFormItems(url);
    return ready.then((items) => {
      if (items.form === null) throw new Error("Form is required");
      this.items = items;
      this.form = items.form;
      this.form.row = this.row;
      this.base = items.form;
      this.shown.hidden = this.options.showHide ? items.form.hidden : false;
      this.url = new ShowFormUrl(this.element, items.form.url, URL_LENGTH);
      if (this.options.showHide && items.form.hidden) this.setHidden(true);
      if (this.options.draftCheck && items.draft !== null) {
        this.shown.tagsOpen = true;
        this.setTagsColor(true);
        const opened = this.openEditForm(items.draft, false);
        this.shown.tagsShown = true;
        if (this.options.save) this.options.save("add");
        return opened.then(() => {
          this.removeFromOptions();
          this.updateShown();
          return this.shell.fullOpen();
        });
      } else {
        this.openTagsView(false);
        if (this.options.showHide) this.openHideView(false);
        this.removeFromOptions();
        this.updateShown();
        return this.shell.fullOpen();
      }
    });
  }

  removeFromOptions() {
    if (!this.options.showEdit) this.query.tagsButton.remove();
    if (!this.options.showSkips || !this.items.skipParts) this.query.skipsButton.remove();
    if (!this.options.showDelete) this.query.deleteButton.remove();
    if (!this.options.showHide) this.query.hide.remove();
    if (!this.options.showEdit && !this.options.showSkips) this.query.editLine.remove();
  }

  setQueries() {
    const root = this.element;
    const hideSlider = root.querySelector('[data-slider="hide"]');
    return {
      tagsClip: root.querySelector("[data-part=tags-clip]"),
      editClip: root.querySelector("[data-part=edit-clip]"),
      skipsClip: root.querySelector("[data-part=skips-clip]"),
      tagsButton: root.querySelector('[data-slider="content"]'),
      skipsButton: root.querySelector('[data-slider="skips"]'),
      note: root.querySelector(".show-form__hidden-note"),
      deleteButton: root.querySelector(".show-form__delete"),
      hideSlider,
      hideInput: hideSlider.querySelector("input"),
      tags: root.querySelector("[data-part=tags]"),
      edit: root.querySelector("[data-part=edit]"),
      editLine: root.querySelector(".show-form__edit-line"),
      skips: root.querySelector("[data-part=skips]"),
      hide: root.querySelector("[data-part=hide]"),
    };
  }

  setViews() {
    return {
      tags: new ExpandedView(this.query.tags),
      edit: new ExpandedView(this.query.edit),
      skips: new ExpandedView(this.query.skips),
      hide: new ExpandedView(this.query.hide),
    };
  }

  setListeners() {
    this.query.tagsButton.addEventListener("click", () => this.onTagsButton());
    this.query.skipsButton.addEventListener("click", () => this.setSkips(!this.shown.skipsOpen));
    this.query.deleteButton.addEventListener("click", () => this.deleteForm());
    this.query.hideInput.addEventListener("change", (event) => this.onHide(event.target));
  }

  deleteForm() {
    removeFormObj(this.form.url, this.form.row);
  }

  saveEdit() {
    if (this.shown.tagsShown) return this.edit.commitEdit();
  }

  saveStateEdit() {
    if (this.shown.tagsShown) return this.edit.saveDraft();
  }

  onTagsButton() {
    if (this.shown.tagsShown) this.tagsButtonOff();
    else this.tagsButtonOn();
  }

  tagsButtonOn() {
    this.shown.tagsOpen = true;
    this.setTagsColor(true);
    this.saveState(true);
    this.updateShown();
  }

  tagsButtonOff() {
    this.edit.commitEdit().then((form) => {
      if (form !== false) {
        if (form) {
          this.form = form;
          this.form.row = this.row;
          this.base = form;
        }
        this.shown.tagsOpen = false;
        this.setTagsColor(false);
        this.saveState(false);
        this.updateShown();
      }
    });
  }

  saveState(open) {
    if (this.options.save) this.options.save(open ? "add" : "remove");
  }

  setTagsColor(tagsOpen) {
    this.query.tagsButton.classList.toggle("is-on", tagsOpen);
  }

  setSkips(skipsOpen) {
    sendBackgroundMessage({ type: SET_EDIT_SKIPS, enabled: skipsOpen });
    this.shown.skipsOpen = skipsOpen;
    this.setSkipsColor(skipsOpen);
    this.updateShown();
  }

  setSkipsColor(skipsOpen) {
    this.query.skipsButton.classList.toggle("is-on", skipsOpen);
  }

  onHide(input) {
    hideFormObj(this.form.url, input.checked, this.form.row).then((ok) => {
      if (ok === true) {
        this.shown.hidden = input.checked;
        this.setHidden(input.checked);
        this.updateShown();
      } else input.checked = !input.checked;
    });
  }

  setHidden(hidden) {
    this.query.hideInput.checked = hidden;
    this.query.hideSlider.classList.toggle("is-on", hidden);
  }

  updateShown() {
    const tagsOpen = this.shown.tagsOpen && !this.shown.hidden;
    const skipsOpen = this.shown.skipsOpen && !this.shown.hidden;

    if (tagsOpen) {
      this.closeTagView();
      this.openEditForm();
    } else {
      this.closeEditForm();
      this.openTagsView();
    }
    this.shown.tagsShown = tagsOpen;

    if (skipsOpen) this.openSkipsView();
    else this.closeSkipsView();
    this.shown.skipsShown = skipsOpen;

    if (this.options.showHide) {
      if (tagsOpen || skipsOpen) this.closeHideView();
      else this.openHideView();
    }

    this.showLine();
  }

  showLine() {
    this.query.tagsButton.hidden = this.shown.hidden;
    this.query.skipsButton.hidden = this.shown.hidden;
    this.query.note.hidden = !this.shown.hidden;
  }

  tuck(open, animate) {
    if (this.options.tuck) this.options.tuck(open, animate);
  }

  openTagsView(animate = true) {
    if (this.views.tags.element.classList.contains("is-open")) return Promise.resolve();
    this.views.tags.expandAnimation = animate && this.options.slideOpen;
    const tags = createTagsView(this.form);
    this.query.tagsClip.replaceChildren(tags.element);
    return this.views.tags.expand();
  }

  closeTagView() {
    if (!this.views.tags.element.classList.contains("is-open")) return Promise.resolve();
    this.views.tags.collapseAnimation = this.options.slideClose;
    return this.views.tags.collapse();
  }

  openHideView(animate = true) {
    if (this.views.hide.element.classList.contains("is-open")) return Promise.resolve();
    this.views.hide.expandAnimation = animate && this.options.slideOpen;
    return this.views.hide.expand();
  }

  closeHideView() {
    if (!this.views.hide.element.classList.contains("is-open")) return Promise.resolve();
    this.views.hide.collapseAnimation = this.options.slideClose;
    return this.views.hide.collapse();
  }

  openEditForm(values, animate = this.options.slideOpen) {
    if (this.shown.tagsShown) return Promise.resolve();
    const ready = this.form ? Promise.resolve(this.form) : getFormObj(this.pageUrl);
    return ready.then((form) => {
      if (!this.form && form) {
        this.form = form;
        this.form.row = this.row;
        this.base = form;
      }
      const showValues = values ?? this.form;
      if (showValues) {
        this.url.displayOneLine();
        this.views.edit.expandAnimation = animate;
        this.query.editClip.replaceChildren();
        const suggestions = this.items ? { names: this.items.names, categories: this.items.categories } : null;
        const edit = createEditFormComponent(this.query.editClip, this.query.tagsButton, suggestions);
        this.edit = edit;
        edit.setSaved(this.base, this.form.row);
        edit.show(showValues);
        edit.onCancel(() => {
          this.shown.tagsOpen = false;
          this.setTagsColor(false);
          this.saveState(false);
          this.updateShown();
        });
        this.tuck(true, animate);
        this.query.editLine.style.transition = animate ? "" : "none";
        const opened = this.views.edit.expand();
        if (animate) {
          this.shell.expand([
            { part: this.views.tags, open: false },
            { part: this.views.edit, open: true },
            { part: this.views.hide, open: false },
          ]);
        }
        return opened;
      }
    });
  }

  closeEditForm() {
    if (!this.shown.tagsShown) return Promise.resolve();
    this.views.edit.collapseAnimation = this.options.slideClose;
    this.tuck(false, this.options.slideClose);
    this.url.displaySiteName();
    this.query.editLine.style.transition = this.options.slideClose ? "" : "none";
    const closed = this.views.edit.collapse();
    this.shell.collapse();
    return closed;
  }

  openSkipsView() {
    if (this.shown.skipsShown) return Promise.resolve();
    this.views.skips.expandAnimation = this.options.slideOpen;
    const skips = createTimeSkips(this.form);
    this.skips = skips;
    this.query.skipsClip.replaceChildren(skips.element);
    skips.load();
    return this.views.skips.expand();
  }

  closeSkipsView() {
    if (!this.shown.skipsShown) return Promise.resolve();
    this.views.skips.collapseAnimation = this.options.slideClose;
    return this.views.skips.collapse();
  }

  fullClose() {
    const saved = this.shown.tagsShown ? this.saveEdit() : Promise.resolve();
    const animate = this.options.fullClose !== false;
    let openingTags = false;
    if (this.shown.tagsShown) {
      this.views.edit.collapseAnimation = animate;
      this.query.editLine.style.transition = animate ? "" : "none";
      this.views.edit.collapse();
      this.shown.tagsShown = false;
      this.openTagsView(animate);
      openingTags = true;
    }
    if (!openingTags && this.views.tags.element.classList.contains("is-open")) {
      this.views.tags.collapseAnimation = animate;
      this.views.tags.collapse();
    }
    if (this.views.skips.element.classList.contains("is-open")) {
      this.views.skips.collapseAnimation = animate;
      this.views.skips.collapse();
    }
    if (this.views.hide.element.classList.contains("is-open")) {
      this.views.hide.collapseAnimation = animate;
      this.views.hide.collapse();
    }
    return Promise.all([saved, this.shell.fullClose()]).then(() => {});
  }
}

export { ShowForm };

/*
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

function settledHeight(changes) {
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

function scrollToHeight(height) {
  if (this.scrollFit) {
    const scroller = document.scrollingElement || document.documentElement;
    const from = scroller.scrollTop;
    const style = getComputedStyle(this.element);
    const chrome = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    const bottom = this.element.getBoundingClientRect().top + chrome + height;
    const distance = bottom - window.innerHeight;
    if (distance > 0) {
      this.animateScroll(scroller, from, from + distance);
      return distance;
    }
  }
  return 0;
}

function undoOpenScroll() {
  if (this.scrollMoved) {
    const scroller = document.scrollingElement || document.documentElement;
    const moved = this.scrollMoved;
    this.scrollMoved = 0;
    this.animateScroll(scroller, scroller.scrollTop, scroller.scrollTop - moved);
  }
}

function animateScroll(scroller, from, to) {
  const token = ++scrollToken;
  const start = performance.now();
  const step = (now) => {
    if (token !== scrollToken) return;
    const t = Math.min(1, (now - start) / EXPAND_MS);
    scroller.scrollTop = from + (to - from) * ease(t);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function ease(t) {
  return t * t * (3 - 2 * t);
}
*/
