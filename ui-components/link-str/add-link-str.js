import { LinkStr } from "./link-str.js";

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

  row.expandButton.addEventListener("click", () => {
    row.setExpanded(!row.expanded);
  });

  row.closeButton.addEventListener("click", () => {
    row.setTabOpen(false);
  });

  element.addEventListener("mouseenter", () => {
    row.onHover(true);
  });

  element.addEventListener("mouseleave", () => {
    row.onHover(false);
  });

  return row;
}

export { addLinkStr };
