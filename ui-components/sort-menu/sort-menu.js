const parsed = await fetch(new URL("./sort-menu.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => new DOMParser().parseFromString(html, "text/html"));

function createSortMenu(element, onChange) {
  if (!element) throw new Error("Sort element is required");
  const root = parsed.getElementById("sort-menu").content.firstElementChild.cloneNode(true);
  const button = root.querySelector("[data-part=button]");
  const list = root.querySelector("[data-part=list]");
  const options = root.querySelectorAll("[data-sort]");
  let mode = null;
  let open = false;

  element.append(root);
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(!open);
  });
  options.forEach((option) => {
    option.addEventListener("click", () => {
      const next = option.dataset.sort;
      setOpen(false);
      if (next !== mode) {
        mode = next;
        showSelection();
        if (onChange) onChange(next);
      }
    });
  });
  document.addEventListener("click", () => {
    setOpen(false);
  });

  return sendBackgroundMessage({ type: GET_USER_SETTINGS, key: "sortMode", bunch: "sortMode" }).then((stored) => {
    mode = stored;
    showSelection();
    return stored;
  });

  function showSelection() {
    options.forEach((option) => {
      const selected = option.dataset.sort === mode;
      option.classList.toggle("is-selected", selected);
      option.setAttribute("aria-checked", String(selected));
    });
  }

  function setOpen(next) {
    open = next;
    list.hidden = !open;
    button.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
  }
}

export { createSortMenu };
