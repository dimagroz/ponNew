// Sorted lists and Choose groups.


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
