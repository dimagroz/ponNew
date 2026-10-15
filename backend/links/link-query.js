// Sorted lists and Choose groups.
// Show all and Choose lists are { titleStrs, linkStrs, urlStrs }.
// A null title means that group has no heading.


async function getLinks(ids, sortMode = "rating") {
  if (ids == null) throw new Error("Link ids are required");
  const links = await readLinks(ids);
  const orderIds = sortMode === "newest" ? await getIds() : null;
  const sorted = sortLinksByMode(links, sortMode, orderIds);

  const visible = [];
  const hidden = [];
  for (const link of sorted) {
    link.hidden ? hidden.push(link) : visible.push(link);
  }
  return [...visible, ...hidden];
}

async function getGroupedLinks(selectedCategories, selectedNames, sortMode = "rating") {
  if (selectedCategories == null) throw new Error("Categories are required");
  if (selectedNames == null) throw new Error("Names are required");
  const { names, categories } = await getIndexes();

  if (selectedCategories === "all" && selectedNames === "all") {
    const links = await getLinks(idsFromIndex(categories, true), sortMode);
    return [{ label: "All Links", links }];
  }

  if (!Array.isArray(selectedCategories)) throw new Error("Categories are required");
  if (!Array.isArray(selectedNames)) throw new Error("Names are required");
  const selected = [...selectedNames, ...selectedCategories];
  const combined = { ...names, ...categories };
  const labelsById = {};

  for (const label in combined) {
    if (selected.includes(label)) {
      for (const id of combined[label]) {
        if (!labelsById[id]) labelsById[id] = [];
        labelsById[id].push(label);
      }
    }
  }

  const idsByGroup = {};
  for (const id in labelsById) {
    const group = labelsById[id];
    if (!idsByGroup[group]) idsByGroup[group] = [];
    idsByGroup[group].push(id);
  }

  const orderIds = sortMode === "newest" ? await getIds() : null;
  const groupKeys = Object.keys(idsByGroup).sort((a, b) => b.length - a.length);
  const groups = [];
  for (const group of groupKeys) {
    const links = await readLinks(idsByGroup[group]);
    groups.push({
      label: group,
      links: sortLinksByMode(links, sortMode, orderIds),
    });
  }
  return groups;
}

function sortLinksByMode(links, sortMode, ids) {
  if (links == null) throw new Error("Links are required");
  const list = [...links];
  if (list.length < 2) return list;

  if (sortMode === "newest") {
    if (ids == null) throw new Error("Link ids are required");
    const indexById = new Map(ids.map((id, i) => [id, i]));
    return list.sort((a, b) => (indexById.get(a.id) ?? -1) - (indexById.get(b.id) ?? -1));
  }

  return list.sort((a, b) => Number(b.rating) - Number(a.rating));
}

async function getShowAllLinks(sortMode) {
  const forms = await buildVisiblePopupForms(sortMode);
  return linkLists([{ label: null, forms }]);
}

async function getPickedLinks(categories, names, sortMode) {
  const groups = await buildPickedPopupGroups(categories, names, sortMode);
  return linkLists(groups);
}

function linkLists(groups) {
  const titleStrs = [];
  const linkStrs = [];
  const urlStrs = [];

  for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
    const group = groups[groupIndex];
    const links = [];
    const urls = [];
    for (let formIndex = 0; formIndex < group.forms.length; formIndex++) {
      const form = group.forms[formIndex];
      links.push(linkString(form));
      urls.push(form.url);
    }
    titleStrs.push(group.label);
    linkStrs.push(links);
    urlStrs.push(urls);
  }

  return { titleStrs, linkStrs, urlStrs };
}

const MAX_LINK_TEXT = 46;

function linkString(form) {
  const written = [
    form.rating,
    form.description ? `${form.description}:` : "",
    dropPlaceholder(form.names),
    dropPlaceholder(form.categories),
  ]
    .filter(Boolean)
    .join(" ");

  const fullText = [written, `(${form.siteName})`].filter(Boolean).join(" ");
  return fitLinkText(fullText);
}

function fitLinkText(fullText) {
  if (fullText.length > MAX_LINK_TEXT) {
    return fullText.slice(0, MAX_LINK_TEXT - 3) + "...";
  } else {
    return fullText;
  }
}

function dropPlaceholder(value) {
  const text = Array.isArray(value)
    ? value.map((item) => String(item ?? "").trim()).filter(Boolean).join(", ")
    : String(value ?? "").trim();
  return text.toLowerCase() === "none" ? "" : text;
}

function idsFromIndex(index, all = false, selected = null) {
  //throw------------------------------
  if (!index) throw new Error("Index is required");
  //-----------------
  const found = [];
  for (const label in index) {
    if (!all && selected && !selected.includes(label)) continue;
    for (const id of index[label]) {
      if (!found.includes(id)) found.push(id);
    }
  }
  return found;
}
