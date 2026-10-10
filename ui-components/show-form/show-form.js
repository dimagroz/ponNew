import { ExpandedView } from "../../ui-animations/expanded-view/expanded-view.js";
import { createEditFormComponent } from "../edit-form/edit-form.js";
import { createExpandedLinkView } from "../expanded-link-view/expanded-link-view.js";

const formTemplate = await fetch(new URL("./show-form.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.getElementById("show-form");
  });

function createShowForm(form) {
  const element = formTemplate.content.firstElementChild.cloneNode(true);
  const link = createExpandedLinkView(form);
  element.querySelector("[data-part=expanded-clip]").appendChild(link.element);

  const cancel = element.querySelector("[data-part=cancel]");
  const editForm = createEditFormComponent(element.querySelector("[data-part=editor-clip]"), cancel);
  editForm.show(form);
  cancel.addEventListener("click", () => editForm.cancel());

  const animation = createFormAnimation(element, cancel);

  element.querySelectorAll(".show-form__slider-input").forEach((input) => {
    input.addEventListener("change", () => {
      const slider = input.closest(".show-form__slider");
      slider.classList.toggle("is-on", input.checked);
      if (slider.dataset.slider === "content") animation.showContentEdit(input.checked);
      else if (slider.dataset.slider === "hide") animation.setEditLineOpen(!input.checked);
    });
  });

  return {
    element,
    show: link.show,
    expand: animation.expand,
    collapse: animation.collapse,
    expanded: animation.expanded,
    editor: animation.editor,
    editForm,
    hideDelete: animation.hideDelete,
    applyChanges: animation.applyChanges,
  };
}

function createFormAnimation(element, cancel) {
  const partMotion = { expandAnimation: true, collapseAnimation: true };
  const OPEN_MARGIN = 6;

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

  function expand() {
    const hideOn = element.querySelector('[data-slider="hide"] input').checked;
    const closed = parts.filter((part) => {
      if (part === editLine && hideOn) return false;
      return !part.element.classList.contains("is-open");
    });
    if (closed.length > 0 || !element.classList.contains("is-open")) {
      beginTogether(closed.map((part) => ({ part, open: true })));
    }
  }

  function collapse() {
    const open = parts.filter((part) => part.element.classList.contains("is-open"));
    const editorOpen = editor.element.classList.contains("is-open");
    if (open.length > 0 || editorOpen || element.classList.contains("is-open")) {
      open.forEach((part) => part.collapse());
      if (editorOpen) editor.collapse();
      cancel.hidden = true;
      const contentSlider = element.querySelector('[data-slider="content"]');
      const contentInput = contentSlider.querySelector("input");
      contentInput.checked = false;
      contentSlider.classList.remove("is-on");
      shell.collapse(0);
    }
  }

  function showContentEdit(editing) {
    cancel.hidden = !editing;
    const opening = editing ? editor : expanded;
    const closing = editing ? expanded : editor;
    const skipsOn = element.querySelector('[data-slider="skips"] input').checked;
    beginTogether([
      { part: closing, open: false },
      { part: opening, open: true },
      { part: hideDelete, open: !editing && !skipsOn },
    ]);
  }

  function setEditLineOpen(open) {
    beginTogether([{ part: editLine, open }]);
  }

  function beginTogether(changes) {
    const starting = changes.filter((change) => {
      const isOpen = change.part.element.classList.contains("is-open");
      return change.open !== isOpen;
    });
    if (starting.length > 0 || !element.classList.contains("is-open")) {
      shell.expand(settledHeight(changes));
      starting.forEach((change) => {
        if (change.open) change.part.expand();
        else change.part.collapse();
      });
    }
  }

  function settledHeight(changes) {
    const openByElement = new Map(changes.map((change) => [change.part.element, change.open]));
    const sections = [expanded.element, editor.element, editLine.element, hideDelete.element];
    const skip = element.querySelector(".link-details-panel__skip-box");
    if (skip) sections.push(skip);

    return sections.reduce((total, section) => {
      const open = openByElement.has(section) ? openByElement.get(section) : section.classList.contains("is-open");
      if (open) {
        const gap = section.matches(".show-form__editor, .show-form__edit, .show-form__hide, .link-details-panel__skip-box") ? OPEN_MARGIN : 0;
        return total + section.firstElementChild.scrollHeight + gap;
      } else {
        return total;
      }
    }, 0);
  }

  return { expand, collapse, showContentEdit, setEditLineOpen, applyChanges: beginTogether, expanded, editor, hideDelete };
}

export { createShowForm };
