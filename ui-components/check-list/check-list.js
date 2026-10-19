const listHtml = await fetch(new URL("./check-list.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.querySelector(".check-list").outerHTML;
  });

class CheckList {
  constructor(host) {
    if (!host) throw new Error("Element is required");
    const holder = document.createElement("div");
    holder.innerHTML = listHtml;
    this.element = holder.firstElementChild;
    this.empty = this.element.querySelector("[data-part=empty]");
    this.template = this.element.querySelector("[data-part=row]");
    this.template.remove();
    host.appendChild(this.element);
  }

  show(labels) {
    const rows = this.element.querySelectorAll("[data-part=row]");
    for (let index = 0; index < rows.length; index++) rows[index].remove();
    if (labels.length === 0) {
      this.empty.hidden = false;
    } else {
      this.empty.hidden = true;
      for (let index = 0; index < labels.length; index++) {
        const row = this.template.cloneNode(true);
        row.hidden = false;
        row.querySelector("[data-part=label]").textContent = labels[index];
        this.element.appendChild(row);
      }
    }
  }

  clear() {
    const inputs = this.element.querySelectorAll("input");
    for (let index = 0; index < inputs.length; index++) inputs[index].checked = false;
  }

  getPicked() {
    const picked = [];
    const rows = this.element.querySelectorAll("[data-part=row]");
    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      if (row.querySelector("input").checked) picked.push(row.querySelector("[data-part=label]").textContent);
    }
    return picked;
  }

  setPicked(labels) {
    const picked = {};
    for (let index = 0; index < labels.length; index++) picked[labels[index]] = true;
    const rows = this.element.querySelectorAll("[data-part=row]");
    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      row.querySelector("input").checked = picked[row.querySelector("[data-part=label]").textContent] === true;
    }
  }
}

export { CheckList };
