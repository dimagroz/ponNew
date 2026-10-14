const tagsViewTemplate = await fetch(new URL("./tags-view.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.getElementById("tags-view");
  });

function createTagsView(tags) {
  const element = tagsViewTemplate.content.firstElementChild.cloneNode(true);
  const columns = element.querySelector("[data-field=columns]");
  const names = element.querySelector("[data-field=names]");
  const namesValue = element.querySelector("[data-field=names-value]");
  const categories = element.querySelector("[data-field=categories]");
  const categoriesValue = element.querySelector("[data-field=categories-value]");
  const description = element.querySelector("[data-field=description]");

  function show(next) {
    namesValue.textContent = next.names ?? "";
    names.hidden = namesValue.textContent === "";
    categoriesValue.textContent = next.categories ?? "";
    categories.hidden = categoriesValue.textContent === "";
    columns.hidden = names.hidden && categories.hidden;

    description.textContent = next.description ?? "";
    description.hidden = description.textContent === "";
  }

  show(tags);
  return { element, show };
}

export { createTagsView };
