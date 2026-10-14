class LinkStr {
  constructor(element, linkStr, shortUrl, tabOpen) {
    if (!element) throw new Error("Element is required");
    if (linkStr == null) throw new Error("Link string is required");

    this.element = element;
    this.expandButton = element.querySelector("[data-part=expand]");
    this.text = element.querySelector("[data-part=text]");
    this.closeButton = element.querySelector("[data-part=close]");
    this.hovering = false;
    this.selected = false;
    this.expanded = false;

    this.setLinkStr(linkStr);
    this.setShortUrl(shortUrl);
    this.setExpandShown(false);
    this.setSelected(false);
    this.setTabOpen(tabOpen);
  }

  setLinkStr(next) {
    this.linkStr = next ?? "";
    this.text.textContent = this.linkStr;
  }

  setShortUrl(next) {
    this.shortUrl = next ?? "";
    this.text.title = this.shortUrl;
  }

  setTabOpen(open) {
    this.tabOpen = Boolean(open);
    this.element.classList.toggle("is-tab-open", this.tabOpen);
    this.setCloseShown(this.hovering);
  }

  setSelected(selected) {
    this.selected = Boolean(selected);
    this.element.classList.toggle("is-selected", this.selected);
  }

  setExpanded(expanded) {
    this.expanded = Boolean(expanded);
    this.element.classList.toggle("is-expanded", this.expanded);
    this.expandButton.setAttribute("aria-expanded", String(this.expanded));
    this.setExpandShown(this.expanded || this.hovering);
  }

  setExpandShown(shown) {
    this.expandShown = Boolean(shown);
    this.expandButton.classList.toggle("is-shown", this.expandShown);
  }

  setCloseShown(shown) {
    this.closeShown = Boolean(shown) && this.tabOpen;
    this.closeButton.classList.toggle("is-shown", this.closeShown);
  }

  onHover(hovering) {
    this.hovering = Boolean(hovering);
    this.setExpandShown(this.hovering || this.expanded);
    this.setCloseShown(this.hovering);
  }
}

export { LinkStr };
