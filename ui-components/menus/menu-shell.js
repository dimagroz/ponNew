import { ExpandedView, EXPAND_MS } from "../../ui-animations/expanded-view/expanded-view.js";

const parsed = await fetch(new URL("./menus.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => new DOMParser().parseFromString(html, "text/html"));

function menuPart(id) {
  return parsed.getElementById(id).content.firstElementChild.cloneNode(true);
}

function bindClose(panel, button, onClose) {
  button.addEventListener("click", () => {
    panel.remove();
    if (onClose) onClose();
  });
}

function bindMinimize(panel, button) {
  const view = new ExpandedView(panel.querySelector("[data-part=expand]"));
  button.querySelector(".menu__chevron").style.transition = `transform ${EXPAND_MS}ms ease`;
  button.addEventListener("click", () => {
    const open = view.element.classList.contains("is-open");
    if (open) view.collapse();
    else view.expand();
    button.setAttribute("aria-expanded", String(!open));
  });
}

export { menuPart, bindClose, bindMinimize };
