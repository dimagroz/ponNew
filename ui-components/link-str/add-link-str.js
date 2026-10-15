import { LinkStr } from "./link-str.js";
import { createShowForm } from "../show-form/show-form.js";
import { ExpandedView } from "../../ui-animations/expanded-view/expanded-view.js";
import { expandLink, clearExpanded } from "../../features/display-links.js";
import { removeFormObj, hideFormObj } from "../../features/forms/form-data.js";

const rowHtml = await fetch(new URL("./link-str.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.querySelector(".link-str").outerHTML;
  });

function makeLinkStrElement() {
  const holder = document.createElement("div");
  holder.innerHTML = rowHtml;
  return holder.firstElementChild;
}

function addLinkStr(list, linkStr, shortUrl, tabOpen) {
  const element = makeLinkStrElement();
  const row = new LinkStr(element, linkStr, shortUrl, tabOpen);
  list.appendChild(element);

  row.text.addEventListener("click", () => {
    const action = row.clickLink(window.parent.selectMultiple);
    if (action === "select") row.setSelected(!row.selected);
    else if (action === "focus") focus(row);
    else if (action === "open") open(row);
  });

  const formClip = row.formAnchor.querySelector("[data-part=form-clip]");
  const formSlot = new ExpandedView(row.formAnchor, {
    expandAnimation: true,
    collapseAnimation: true,
    scrollFit: true,
    scrollBack: true,
  });
  let showForm = null;

  function openShowForm() {
    row.lockExpand();
    row.setExpanded(true);
    sendBackgroundMessage({ type: GET_FORM_BY_URL, url: row.shortUrl }).then((form) => {
      if (row.expanded) {
        const formElement = document.createElement("div");
        showForm = createShowForm(formElement, form, { hideSkipToggle: true });
        formElement.querySelector(".show-form__delete").addEventListener("click", () => {
          removeFormObj(form.url);
        });
        formElement.querySelector('[data-slider="hide"] input').addEventListener("change", (event) => {
          hideFormObj(form.url, event.target.checked);
        });
        formClip.replaceChildren(formElement);
        formElement.dataset.restoring = "true";
        showForm.expand();
        delete formElement.dataset.restoring;
        return formSlot.expand();
      }
    }).then(() => row.unlockExpand());
  }

  async function closeEdit() {
    if (showForm && showForm.editing) {
      showForm.editForm.saveForm();
      showForm.collapse();
    }
    return Promise.resolve();
  }

  async function closeShowForm() {
    row.lockExpand();
    clearExpanded(Number(row.element.dataset.row));
    row.setExpanded(false);
    await closeEdit();
    showForm = null;
    await formSlot.collapse(0);
    formClip.replaceChildren();
    row.unlockExpand();
  }

  row.requestClose = closeShowForm;

  row.expandButton.addEventListener("click", () => {
    const action = row.expanded ? row.clickMinus() : row.clickPlus();
    if (action === "expand") {
      expandLink(Number(row.element.dataset.row));
      openShowForm();
    } else if (action === "collapse") {
      closeShowForm();
    }
  });

  row.closeButton.addEventListener("click", () => {
    const action = row.clickX();
    if (action === "close") close(row);
  });

  element.addEventListener("mouseenter", () => {
    row.onHover(true);
  });

  element.addEventListener("mouseleave", () => {
    row.onHover(false);
  });

  return row;
}

function focus(row) {
  return sendBackgroundMessage({ type: FOCUS_TAB_BY_URL, url: row.shortUrl });
}

function open(row) {
  return sendBackgroundMessage({ type: OPEN_URLS, urls: [row.shortUrl] });
}

function close(row) {
  sendBackgroundMessage({
    type: CLOSE_WINDOW_BY_URL,
    url: row.shortUrl,
    setHome: row.focused,
  }).then((closed) => {
    if (closed) row.clearOpen();
  });
}

export { addLinkStr };
