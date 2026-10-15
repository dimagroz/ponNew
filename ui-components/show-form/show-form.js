import { ExpandedView } from "../../ui-animations/expanded-view/expanded-view.js";
import { clearPanel } from "../../features/forms/form-ui.js";
import { createEditFormComponent } from "../edit-form/edit-form.js";
import { createTagsView } from "../tags-view/tags-view.js";

const formHtml = await fetch(new URL("./show-form.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.querySelector(".show-form").innerHTML;
  });

function createShowForm(anchor, form, options = {}) {
  if (!anchor) throw new Error("Element is required");

  anchor.classList.add("show-form");
  anchor.innerHTML = formHtml;
  const element = anchor;
  const linkLine = bindStaticUrl(element.querySelector(".show-form__link"));
  const link = createTagsView(form);
  element.querySelector("[data-part=expanded-clip]").appendChild(link.element);

  const cancel = element.querySelector("[data-part=cancel]");
  const clear = element.querySelector("[data-part=clear]");
  const setTags = element.querySelector('[data-slider="content"]');
  const editForm = createEditFormComponent(element.querySelector("[data-part=editor-clip]"), setTags);
  editForm.show(form);
  cancel.addEventListener("click", () => editForm.cancel());
  clear.addEventListener("click", () => clearEditFields(editForm.shared));

  const animation = createFormAnimation(element, cancel, clear);
  if (options.hideSkipToggle) element.querySelector('[data-slider="skips"]').hidden = true;

  element.querySelectorAll(".show-form__choice").forEach((button) => {
    button.addEventListener("click", () => {
      const input = button.querySelector("input");
      input.checked = !input.checked;
      input.dispatchEvent(new Event("change"));
    });
  });

  element.querySelectorAll(".show-form__slider-input").forEach((input) => {
    input.addEventListener("change", () => {
      const slider = input.closest(".show-form__slider");
      slider.classList.toggle("is-on", input.checked);
      if (slider.dataset.slider === "content") {
        slider.setAttribute("aria-expanded", String(input.checked));
        animation.showContentEdit(input.checked);
      } else if (slider.classList.contains("show-form__choice")) slider.setAttribute("aria-pressed", String(input.checked));
      else if (slider.dataset.slider === "hide") animation.setEditLineOpen(!input.checked);
    });
  });

  function show(next) {
    const url = next.url ?? "";
    const prefix = "https://";
    if (url.slice(0, prefix.length) === prefix) {
      linkLine.textContent = url.slice(prefix.length);
    } else {
      linkLine.textContent = url;
    }
    linkLine.hidden = !next.url;
    link.show(next);
  }

  show(form);

  return {
    element,
    show,
    expand: animation.expand,
    collapse: animation.collapse,
    get editing() {
      return animation.editing;
    },
    expanded: animation.expanded,
    editor: animation.editor,
    editForm,
    hideDelete: animation.hideDelete,
    applyChanges: animation.applyChanges,
  };
}

function clearEditFields(shared) {
  clearPanel(shared);
}

function createFormAnimation(element, cancel, clear) {
  const partMotion = { expandAnimation: true, collapseAnimation: true };
  const OPEN_MARGIN = 6;
  const EDITOR_BOTTOM = 12;

  const expanded = new ExpandedView(element.querySelector("[data-part=expanded]"), partMotion);
  const editor = new ExpandedView(element.querySelector("[data-part=editor]"), partMotion);
  const editLine = new ExpandedView(element.querySelector("[data-part=edit-line]"), partMotion);
  const hideDelete = new ExpandedView(element.querySelector("[data-part=hide-delete]"), partMotion);
  const shell = new ExpandedView(element, {
    ...partMotion,
    scrollFit: true,
    scrollBack: true,
  });
  const parts = [expanded, editLine, hideDelete];
  const hiddenNote = element.querySelector(".show-form__hidden-note");
  let editing = false;

  function expand() {
    const hideOn = element.querySelector('[data-slider="hide"] input').checked;
    const contentOn = element.querySelector('[data-slider="content"] input').checked;
    const skipsOn = element.querySelector('[data-slider="skips"] input').checked;
    const closed = parts.filter((part) => {
      if (part === editLine && hideOn) return false;
      if (part === expanded && contentOn) return false;
      if (part === hideDelete && (contentOn || skipsOn)) return false;
      return !part.element.classList.contains("is-open");
    });
    if (closed.length > 0 || !element.classList.contains("is-open")) {
      beginTogether(closed.map((part) => ({ part, open: true })));
    }
    if (hideOn) hiddenNote.hidden = false;
  }

  function collapse() {
    editing = false;
    const open = parts.filter((part) => part.element.classList.contains("is-open"));
    const editorOpen = editor.element.classList.contains("is-open");
    if (open.length > 0 || editorOpen || element.classList.contains("is-open")) {
      open.forEach((part) => part.collapse());
      if (editorOpen) editor.collapse();
      cancel.hidden = true;
      clear.hidden = true;
      const contentSlider = element.querySelector('[data-slider="content"]');
      const contentInput = contentSlider.querySelector("input");
      contentInput.checked = false;
      contentSlider.classList.remove("is-on");
      return shell.collapse(0);
    } else {
      return Promise.resolve();
    }
  }

  function showContentEdit(open) {
    editing = open;
    cancel.hidden = true;
    clear.hidden = true;
    const opening = open ? editor : expanded;
    const closing = open ? expanded : editor;
    const skipsOn = element.querySelector('[data-slider="skips"] input').checked;
    const changes = [
      { part: closing, open: false },
      { part: opening, open: true, onFinish: open ? () => { cancel.hidden = false; clear.hidden = false; } : null },
      { part: hideDelete, open: !open && !skipsOn },
    ];
    if (open) changes.push({ part: editLine, open: true });
    beginTogether(changes);
  }

  function setEditLineOpen(open) {
    hiddenNote.hidden = open;
    beginTogether([{ part: editLine, open }]);
  }

  function beginTogether(changes) {
    const still = element.dataset.restoring === "true";
    const views = [expanded, editor, editLine, hideDelete, shell];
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
    if (starting.length > 0 || !element.classList.contains("is-open")) {
      shell.expand(settledHeight(changes));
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

  function settledHeight(changes) {
    const openByElement = new Map(changes.map((change) => [change.part.element, change.open]));
    const clip = element.querySelector(".show-form__clip");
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

  return {
    expand,
    collapse,
    showContentEdit,
    setEditLineOpen,
    applyChanges: beginTogether,
    expanded,
    editor,
    hideDelete,
    get editing() {
      return editing;
    },
  };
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

export { createShowForm };
