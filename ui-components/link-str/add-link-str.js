import { LinkStr } from "./link-str.js";
import { ShowForm } from "../show-form/show-form.js";
import { expandLink, clearExpanded } from "../../features/display-links.js";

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

class AddLinkStr extends LinkStr {
  constructor(list, linkStr, shortUrl, tabOpen) {
    if (!list) throw new Error("Element is required");
    const element = makeLinkStrElement();
    super(element, linkStr, shortUrl, tabOpen);
    list.appendChild(this.element);

    this.text.addEventListener("click", () => {
      const action = this.clickLink(window.parent.selectMultiple);
      if (action === "select") {
        this.setSelected(true);
        if (this.selected) addSelected(this);
      } else if (action === "deselect") {
        this.setSelected(false);
        removeSelected(this);
      } else if (action === "focus") focus(this);
      else if (action === "open") open(this);
    });

    this.formClip = this.formAnchor.querySelector("[data-part=form-clip]");
    this.showForm = null;

    this.expandButton.addEventListener("click", () => {
      const action = this.expanded ? this.clickMinus() : this.clickPlus();
      if (action === "expand") {
        expandLink(Number(this.element.dataset.row));
        this.openShowForm();
      } else if (action === "collapse") {
        this.requestClose();
      }
    });

    this.closeButton.addEventListener("click", () => {
      const action = this.clickX();
      if (action === "close") close(this);
    });

    this.element.addEventListener("mouseenter", () => {
      this.onHover(true);
    });

    this.element.addEventListener("mouseleave", () => {
      this.onHover(false);
    });
  }

  setEditing(editing) {
    super.setEditing(editing);
    if (this.editing) {
      expandLink(Number(this.element.dataset.row));
      return this.openShowForm(true);
    }
  }

  openShowForm(editing = null) {
    this.lockExpand();
    this.setExpanded(true);
    const anchor = document.createElement("div");
    this.formClip.replaceChildren(anchor);
    const options = { showSkips: false, save: (which) => this.setEditView(which) };
    if (editing !== true) options.draftCheck = false;
    const showForm = new ShowForm(anchor, this.shortUrl, options, this.element.dataset.row);
    this.showForm = showForm;
    return showForm.ready.then(() => {
      if (!this.expanded || !anchor.isConnected) this.showForm = null;
    }).then(() => this.unlockExpand());
  }

  setEditView(which) {
    if (which === "add") window.parent.tabState.editing = this.element.dataset.row;
    else if (which === "remove") window.parent.tabState.editing = null;
    return true;
  }

  saveEdit() {
    if (this.showForm) return this.showForm.saveEdit();
  }

  saveStateEdit() {
    if (this.showForm) return this.showForm.saveStateEdit();
  }

  closeEdit() {
    if (this.showForm) return this.showForm.closeEditForm();
  }

  async requestClose() {
    this.lockExpand();
    clearExpanded(Number(this.element.dataset.row));
    const showForm = this.showForm;
    this.showForm = null;
    if (showForm) {
      if (showForm.shown.tagsShown) this.setEditView("remove");
      await showForm.fullClose();
    }
    this.setExpanded(false);
    this.formClip.replaceChildren();
    this.unlockExpand();
  }

  setHidden(hidden) {
    super.setHidden(hidden);
    if (this.hidden) this.markClosed("hidden", true, false);
    else this.element.classList.remove("is-hidden");
  }

  setDeleted(deleted) {
    super.setDeleted(deleted);
    if (this.deleted) this.markClosed("deleted", false, true);
    else this.element.classList.remove("is-deleted");
  }

  markClosed(text, animated, hideExpand) {
    const apply = () => {
      const active = text === "hidden" ? this.hidden : this.deleted;
      if (active) {
        this.element.classList.add(text === "hidden" ? "is-hidden" : "is-deleted");
        this.setLinkStr(text);
        if (hideExpand) this.expandButton.disabled = true;
      }
    };
    if (this.expanded) this.closeForm(animated).then(apply);
    else apply();
  }

  closeForm(animated) {
    this.lockExpand();
    clearExpanded(Number(this.element.dataset.row));
    const showForm = this.showForm;
    if (showForm && showForm.shown.tagsShown) this.setEditView("remove");
    this.showForm = null;
    const finish = () => {
      this.setExpanded(false);
      this.formClip.replaceChildren();
      this.unlockExpand();
    };
    if (animated && showForm) {
      return showForm.fullClose().then(finish);
    } else {
      finish();
      return Promise.resolve();
    }
  }
}

function addSelected(row) {
  return sendBackgroundMessage({ type: ADD_SELECTED_URL, url: row.shortUrl });
}

function removeSelected(row) {
  return sendBackgroundMessage({ type: REMOVE_SELECTED_URL, url: row.shortUrl });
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

export { AddLinkStr };
