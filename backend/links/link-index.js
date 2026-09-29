// Name and category indexes: label → [ids]. Hidden links are not indexed.


async function getIndexes() {
  const stored = await storage("get", [NAMES_KEY, CATEGORIES_KEY]);
  if (stored[NAMES_KEY] && stored[CATEGORIES_KEY]) {
    return {
      names: stored[NAMES_KEY],
      categories: stored[CATEGORIES_KEY],
    };
  }
  return await rebuildIndexes()
}

async function rebuildIndexes() {
  const maps = await makeIndexes();
  setIndexes(maps.names, maps.categories);
  return maps;
}

async function makeIndexes() {
  const names = {};
  const categories = {};
  const links = await readLinks(await getIds());
  for (const link of links) indexLink(names, categories, link);
  return { names, categories };
}

async function setIndexes(names, categories) {
  //throw----------------
  if (!names || typeof names !== "object") throw new Error("Name index is required");
  if (!categories || typeof categories !== "object") throw new Error("Category index is required");
  //---------

  await storage("set", {
    [NAMES_KEY]: names,
    [CATEGORIES_KEY]: categories,
  });
}

async function remakeCache() {
  await rebuildIndexes();
  const sortMode = (await getSettings()).sortMode;
  const forms = await buildVisiblePopupForms(sortMode);
  await storage("set", SHOW_ALL_KEY, { sortMode, forms });
}

async function getNameList() {
  const { names } = await getIndexes();
  return sortedIndexLabels(names);
}

async function getCategoryList() {
  const { categories } = await getIndexes();
  return sortedIndexLabels(categories);
}

function indexLink(names, categories, link) {
  //throw------------
  if (!names || !categories) throw new Error("Indexes are required");
  if (!link) throw new Error("Link is required");
  //----------
  if (link.hidden) return;
  addToIndex(names, link.names, link.id);
  addToIndex(categories, link.categories, link.id);
}

function unindexLink(names, categories, link) {
  //throw-------------
  if (!names || !categories) throw new Error("Indexes are required");
  if (!link) throw new Error("Link is required");
  //-----------
  
  removeFromIndex(names, link.names, link.id);
  removeFromIndex(categories, link.categories, link.id);
}

function addToIndex(index, labels, id) {
  for (const label of labels ?? []) {
    if (!index[label]) index[label] = [];
    if (!index[label].includes(id)) index[label].push(id);
  }
}

function removeFromIndex(index, labels, id) {
  //throw--------------
  if (index == null) throw new Error("Index is required");
  if (labels == null) throw new Error("Labels are required");
  if (id == null) throw new Error("Link id is required");
  //---------------
  for (const label of labels) {
    const list = index[label];
    if (!list) continue;
    const at = list.indexOf(id);
    if (at !== -1) list.splice(at, 1);
    if (!list.length) delete index[label];
  }
}

function sortedIndexLabels(index) {
  //throw-----------------------
  if (index == null) throw new Error("Index is required");
  //------------
  const rows = [];
  for (const label in index) {
    if (label.toLowerCase() === "none") rows.push([label, -1]);
    else rows.push([label, index[label].length]);
  }
  rows.sort((a, b) => b[1] - a[1]);
  return rows.map((row) => row[0]);
}
