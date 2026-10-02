const panelTemplate = await fetch(new URL("./info.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.getElementById("info-panel");
  });

function createInfoPanel({ title, kind, lines, size, onClose }) {
  const element = panelTemplate.content.firstElementChild.cloneNode(true);
  const titleEl = element.querySelector("[data-info=title]");
  const body = element.querySelector("[data-info=body]");
  const list = element.querySelector("[data-info=list]");
  const closeButton = element.querySelector("[data-info=close]");

  titleEl.textContent = title ?? "";
  if (kind === "warning") {
    element.classList.add("info-panel--warning");
  }

  if (size === "max") {
    body.style.setProperty("--info-size", "none");
  } else if (size != null) {
    body.style.setProperty("--info-size", typeof size === "number" ? `${size}px` : String(size));
  }

  if (Array.isArray(lines)) {
    lines.forEach((line) => {
      const item = document.createElement("li");
      item.className = "info-panel__item";
      item.textContent = String(line);
      list.appendChild(item);
    });
  }

  closeButton.addEventListener("click", () => {
    element.remove();
    onClose?.();
  });

  return { element };
}

export { createInfoPanel };
