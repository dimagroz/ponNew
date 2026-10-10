const viewTemplate = await fetch(new URL("./expanded-link-view.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return parsed.getElementById("expanded-link-view");
  });

function createExpandedLinkView(link) {
  const element = viewTemplate.content.firstElementChild.cloneNode(true);
  const site = element.querySelector("[data-field=site]");
  const columns = element.querySelector("[data-field=columns]");
  const names = element.querySelector("[data-field=names]");
  const namesValue = element.querySelector("[data-field=names-value]");
  const categories = element.querySelector("[data-field=categories]");
  const categoriesValue = element.querySelector("[data-field=categories-value]");
  const description = element.querySelector("[data-field=description]");

  function show(next) {
    const siteText = next.websiteName || next.url;
    site.textContent = siteText;
    site.hidden = !siteText;

    namesValue.textContent = next.names;
    names.hidden = !next.names;
    categoriesValue.textContent = next.categories;
    categories.hidden = !next.categories;
    columns.hidden = !next.names && !next.categories;

    description.textContent = next.description;
    description.hidden = !next.description;
  }

  show(link);
  return { element, show };
}

export { createExpandedLinkView };
