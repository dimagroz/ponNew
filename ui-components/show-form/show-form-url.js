class ShowFormUrl {
  constructor(element, url, length) {
    if (!element) throw new Error("Element is required");
    if (!url) throw new Error("Url is required");
    if (length == null) throw new Error("Length is required");

    this.element = element.querySelector(".show-form-url");
    this.url = url;
    this.length = length;
    this.text = element.querySelector("[data-part=text]");
    this.more = element.querySelector("[data-part=more]");
    this.mode = "name";
    this.text.addEventListener("click", () => this.onTextClick());
    this.more.addEventListener("click", () => this.displayWhole());
    this.displaySiteName();
  }

  onTextClick() {
    if (this.mode === "name") this.displayOneLine();
    else this.displaySiteName();
  }

  displaySiteName() {
    this.mode = "name";
    this.element.classList.remove("is-whole");
    this.more.hidden = true;
    this.text.textContent = siteName(this.url);
  }

  displayOneLine() {
    this.mode = "line";
    this.element.classList.remove("is-whole");
    if (this.url.length > this.length) {
      this.text.textContent = this.url.slice(0, this.length);
      this.more.hidden = false;
    } else {
      this.text.textContent = this.url;
      this.more.hidden = true;
    }
  }

  /*
  keepDisplay() {
    this.previous = this.mode;
    this.displayOneLine();
  }

  restoreDisplay() {
    if (this.previous === "whole") this.displayWhole();
    else if (this.previous === "line") this.displayOneLine();
    else this.displaySiteName();
  }
  */

  displayWhole() {
    this.mode = "whole";
    this.more.hidden = true;
    this.element.classList.add("is-whole");
    this.text.textContent = this.url;
  }
}

function siteName(url) {
  const head = url.slice(0, 8).toLowerCase();
  let text = url;
  if (head === "https://") text = url.slice(8);
  else if (head.slice(0, 7) === "http://") text = url.slice(7);
  if (text.slice(0, 4).toLowerCase() === "www.") text = text.slice(4);
  const dot = text.indexOf(".");
  if (dot >= 0) return text.slice(0, dot);
  return text;
}

export { ShowFormUrl };
