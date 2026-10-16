// Scroll is cached for pons, cats, choose, and showAll.
// Show all and choose store the link lists from link-query.
// Choose also keeps the picked categories and names.
// Pons and cats cache the label indexes, not the links.
// A rebuild sets that part's scroll back to its default.


// Scroll for pons, cats, choose, and showAll. Choose's default is the top of the picked links.
function defaultScrollPos() {
  return { pons: 0, cats: 0, choose: -1, showAll: 0 };
}

async function getScrollPos() {
  const stored = await storage("get", SCROLL_POS_KEY);
  if (stored) return stored;
  return defaultScrollPos();
}

async function setScrollPos(scroll) {
  if (!scroll) throw new Error("Scroll position is required");
  const current = await getScrollPos();
  await storage("set", SCROLL_POS_KEY, { ...current, ...scroll });
}

async function resetScrollPos(parts) {
  const defaults = defaultScrollPos();
  const scroll = {};
  for (const part of parts) scroll[part] = defaults[part];
  await setScrollPos(scroll);
}

async function clearShowCaches() {
  await storage("remove", [SHOW_ALL_KEY, CHOOSE_LINKS_KEY]);
}

async function remakeCache(list = null) {
  const parts = list ?? ["cats", "pons", "showAll", "choose"];
  await resetScrollPos(parts);
  await refreshIndexCache(parts);
  if (parts.includes("showAll")) await refreshShowAllCache();
  if (parts.includes("choose")) await refreshChooseCache();
}

// Pons and cats: label indexes, not links. makeIndexes builds both maps. Only the requested one is written.
async function refreshIndexCache(parts) {
  const cats = parts.includes("cats");
  const pons = parts.includes("pons");
  if (!cats && !pons) return;

  const maps = await makeIndexes();
  const stored = {};
  if (pons) stored[NAMES_KEY] = maps.names;
  if (cats) stored[CATEGORIES_KEY] = maps.categories;
  await storage("set", stored);
}

// Show all: cached links.
async function refreshShowAllCache() {
  const sortMode = (await getSettings()).sortMode;
  await storage("set", SHOW_ALL_KEY, await getShowAllLinks(sortMode));
}

// Choose: cached links.
async function refreshChooseCache() {
  const cached = await storage("get", CHOOSE_LINKS_KEY);
  if (cached) {
    const lists = await getPickedLinks(cached.categories, cached.names, (await getSettings()).sortMode);
    await storage("set", CHOOSE_LINKS_KEY, {
      categories: cached.categories,
      names: cached.names,
      ...lists,
    });
  }
}

async function getVisiblePopupForms(sortMode) {
  const scroll = (await getScrollPos()).showAll;
  const cached = await storage("get", SHOW_ALL_KEY);
  if (cached && cached.titleStrs) {
    return { list: cached, scroll };
  } else {
    const lists = await getShowAllLinks(sortMode);
    void storage("set", SHOW_ALL_KEY, lists);
    return { list: lists, scroll };
  }
}

async function getChooseLists() {
  const scroll = await getScrollPos();
  return {
    categories: { list: await getCategoryList(), scroll: scroll.cats },
    names: { list: await getNameList(), scroll: scroll.pons },
  };
}

async function getPickedPopupGroups(categories, names, sortMode) {
  if (!categories) throw new Error("Categories are required");
  if (!names) throw new Error("Names are required");
  const cached = await storage("get", CHOOSE_LINKS_KEY);
  if (cached && cached.titleStrs && samePickedSelection(cached, categories, names)) {
    return { list: cached, scroll: (await getScrollPos()).choose };
  } else {
    const links = { categories, names, ...await getPickedLinks(categories, names, sortMode) };
    await storage("set", CHOOSE_LINKS_KEY, links);
    const choose = defaultScrollPos().choose;
    await setScrollPos({ choose });
    return { list: links, scroll: choose };
  }
}

function samePickedSelection(cached, categories, names) {
  return sameSet(cached.categories, categories) && sameSet(cached.names, names);
}

function sameSet(left, right) {
  if (left === right) return true;
  const saved = new Set(left);
  const selected = new Set(right);
  return saved.size === selected.size && saved.isSubsetOf(selected);
}
