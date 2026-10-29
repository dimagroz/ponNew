import { ShowForm } from "../show-form/show-form.js";

const rowHtml = await fetch(new URL("./storage-link.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => new DOMParser().parseFromString(html, "text/html"))
  .then((parsed) => parsed.querySelector(".storage-link").outerHTML);

class StorageLink {
  constructor(list, item, hooks) {
    if (!list) throw new Error("List is required");
    if (!item) throw new Error("Link is required");
    const holder = document.createElement("div");
    holder.innerHTML = rowHtml;
    this.element = holder.firstElementChild;
    this.url = item.url;
    this.hidden = item.hidden;
    this.checked = false;
    this.showForm = null;
    this.hooks = hooks;
    this.text = this.element.querySelector("[data-part=text]");
    this.check = this.element.querySelector("[data-part=check]");
    this.hideButton = this.element.querySelector("[data-part=hide]");
    this.form = this.element.querySelector("[data-part=form]");
    this.text.textContent = item.text;
    this.setHidden(item.hidden);
    list.append(this.element);

    this.check.addEventListener("change", () => {
      this.setChecked(this.check.checked);
      this.hooks.onCheck(this);
    });
    this.text.addEventListener("click", () => {
      this.hooks.onText(this);
    });
    this.hideButton.addEventListener("click", () => {
      this.hooks.onHide(this);
    });
  }

  setChecked(on) {
    this.checked = on;
    this.check.checked = on;
    this.element.classList.toggle("is-checked", on);
  }

  setHidden(hidden) {
    this.hidden = hidden;
    this.element.classList.toggle("is-hidden", hidden);
    if (hidden) this.hideButton.textContent = "Show";
    else this.hideButton.textContent = "Hide";
  }

  openForm() {
    if (this.showForm) return this.showForm.ready;
    const anchor = document.createElement("div");
    this.form.replaceChildren(anchor);
    this.showForm = new ShowForm(anchor, this.url, {
      showEdit: false,
      showSkips: false,
      showDelete: false,
      showHide: false,
      draftCheck: false,
    });
    this.element.classList.add("is-open");
    return this.showForm.ready;
  }

  closeForm() {
    const showForm = this.showForm;
    this.showForm = null;
    this.element.classList.remove("is-open");
    if (showForm) {
      return showForm.fullClose().then(() => {
        this.form.replaceChildren();
      });
    } else {
      return Promise.resolve();
    }
  }
}

export { StorageLink };
