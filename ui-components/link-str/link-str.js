class LinkStr {
  constructor(element, linkStr, shortUrl, tabOpen) {
    if (!element) throw new Error("Element is required");
    if (linkStr == null) throw new Error("Link string is required");

    this.element = element;
    this.expandButton = element.querySelector("[data-part=expand]");
    this.text = element.querySelector("[data-part=text]");
    this.closeButton = element.querySelector("[data-part=close]");
    this.formAnchor = element.querySelector("[data-part=form]");
    this.hovering = false;
    this.selected = false;
    this.focused = false;
    this.hidden = false;
    this.deleted = false;
    this.editing = false;
    this.expanded = false;
    this.expandLocked = false;

    this.setLinkStr(linkStr);
    this.setShortUrl(shortUrl);
    this.setExpandShown(false);
    this.setSelected(false);
    this.setFocused(false);
    this.setHidden(false);
    this.setDeleted(false);
    this.setEditing(false);
    this.setOpen(tabOpen);
  }

  setLinkStr(next) {
    this.linkStr = next ?? "";
    this.text.textContent = this.linkStr;
  }

  setShortUrl(next) {
    this.shortUrl = next ?? "";
    this.text.title = this.shortUrl;
  }

  setOpen(open) {
    this.tabOpen = Boolean(open);
    this.element.classList.toggle("is-tab-open", this.tabOpen);
    this.setCloseShown(this.hovering);
  }

  clearOpen() {
    this.setOpen(false);
    this.setFocused(false);
  }

  setSelected(selected) {
    if (!this.tabOpen || !selected) {
      this.selected = Boolean(selected);
      this.element.classList.toggle("is-selected", this.selected);
    }
  }

  setFocused(focused) {
    this.focused = Boolean(focused);
    this.element.classList.toggle("is-focused", this.focused);
  }

  setHidden(hidden) {
    this.hidden = Boolean(hidden);
  }

  setDeleted(deleted) {
    this.deleted = Boolean(deleted);
  }

  setEditing(editing) {
    this.editing = Boolean(editing);
  }

  setExpanded(expanded) {
    this.expanded = Boolean(expanded);
    this.element.classList.toggle("is-expanded", this.expanded);
    this.expandButton.setAttribute("aria-expanded", String(this.expanded));
    this.setExpandShown(this.expanded);
  }

  setExpandShown(shown) {
    this.expandShown = Boolean(shown);
    this.expandButton.classList.toggle("is-shown", this.expandShown);
  }

  clickLink(selectMultiple) {
    if (selectMultiple) {
      if (this.selected) return "deselect";
      else return "select";
    } else if (this.tabOpen) {
      return "focus";
    } else {
      return "open";
    }
  }

  clickX() {
    if (this.tabOpen) {
      return "close";
    } else {
      return "nothing";
    }
  }

  clickPlus() {
    if (this.expandLocked || this.expanded || this.deleted) {
      return "nothing";
    } else {
      this.lockExpand();
      return "expand";
    }
  }

  clickMinus() {
    if (this.expandLocked || !this.expanded) {
      return "nothing";
    } else {
      this.lockExpand();
      return "collapse";
    }
  }

  lockExpand() {
    this.expandLocked = true;
    this.expandButton.disabled = true;
  }

  unlockExpand() {
    this.expandLocked = false;
    if (this.deleted) {
      this.expandButton.disabled = true;
    } else {
      this.expandButton.disabled = false;
    }
  }

  setCloseShown(shown) {
    this.closeShown = Boolean(shown) && this.tabOpen;
    this.closeButton.classList.toggle("is-shown", this.closeShown);
  }

  onHover(hovering) {
    this.hovering = Boolean(hovering);
    this.setCloseShown(this.hovering);
  }

  applyUpdate(action) {
    const name = action[0];
    if (name === "update url") {
      this.setShortUrl(action[1]);
    } else if (name === "update string") {
      this.setLinkStr(action[1]);
    } else if (name === "set window open") {
      this.setOpen(true);
    } else if (name === "set window focused") {
      this.setFocused(true);
    } else if (name === "set hidden") {
      this.setHidden(action[1]);
    } else if (name === "set deleted") {
      this.setDeleted(true);
    } else if (name === "set selected") {
      this.setSelected(action[1]);
    } else if (name === "set editing") {
      return this.setEditing(action[1]);
    } else {
      throw new Error("Unknown link update");
    }
  }
}

export { LinkStr };
