// Scroll is cached for choose and showAll.
// Show all and choose store the link lists from link-query.
// Choose also keeps the picked categories and names.
// Pons and cats cache the label indexes, not the links.
// A rebuild sets that part's scroll back to its default.


// Scroll for choose and showAll. Choose's default is the top of the picked links.
function defaultScrollPos() {
  return { choose: -1, showAll: 0 };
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
  for (const part of parts) {
    if (part in defaults) scroll[part] = defaults[part];
  }
  await setScrollPos(scroll);
}

function defaultCacheHit() {
  return { cats: false, pons: false, choose: false, showAll: false };
}

async function getCacheHit() {
  const stored = await storage("get", CACHE_HIT_KEY);
  if (stored === null) {
    const hit = defaultCacheHit();
    void storage("set", CACHE_HIT_KEY, hit);
    return hit;
  } else {
    return stored;
  }
}

async function setCacheHit(next) {
  const current = await getCacheHit();
  void storage("set", CACHE_HIT_KEY, { ...current, ...next });
}

function clearShowCaches() {
  void setCacheHit({ showAll: false, choose: false });
}

async function remakeCache(list = null) {
  const parts = list ?? ["cats", "pons", "showAll", "choose"];
  await resetScrollPos(parts);
  await refreshIndexCache(parts);
  if (parts.includes("showAll")) await refreshShowAllCache();
  const hit = {};
  for (const part of parts) hit[part] = true;
  if (parts.includes("choose")) hit.choose = await refreshChooseCache();
  void setCacheHit(hit);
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
  const sortMode = await getSetting("sortMode", "sortMode");
  await storage("set", SHOW_ALL_KEY, await getShowAllLinks(sortMode));
}

// Choose: cached links.
async function refreshChooseCache() {
  const cached = await storage("get", CHOOSE_LINKS_KEY);
  if (cached) {
    const lists = await getPickedLinks(cached.categories, cached.names, await getSetting("sortMode", "sortMode"));
    await storage("set", CHOOSE_LINKS_KEY, {
      categories: cached.categories,
      names: cached.names,
      ...lists,
    });
    return true;
  } else {
    return false;
  }
}

function getShowAllCache() {
  return storage("get", SHOW_ALL_KEY);
}

function getChooseCache() {
  return storage("get", CHOOSE_LINKS_KEY);
}

async function getVisiblePopupForms(sortMode) {
  const scroll = (await getScrollPos()).showAll;
  const cached = (await getCacheHit()).showAll ? await storage("get", SHOW_ALL_KEY) : null;
  if (cached !== null) {
    return { list: cached, scroll };
  } else {
    const lists = await getShowAllLinks(sortMode);
    void storage("set", SHOW_ALL_KEY, lists);
    void setCacheHit({ showAll: true });
    return { list: lists, scroll };
  }
}

async function getChooseLists() {
  const hit = await getCacheHit();
  const parts = [];
  if (!hit.cats) parts.push("cats");
  if (!hit.pons) parts.push("pons");
  if (parts.length) {
    await refreshIndexCache(parts);
    const next = {};
    for (const part of parts) next[part] = true;
    void setCacheHit(next);
  }
  return {
    categories: { list: await getCategoryList() },
    names: { list: await getNameList() },
  };
}

async function getPickedPopupGroups(categories, names, sortMode) {
  if (!categories) throw new Error("Categories are required");
  if (!names) throw new Error("Names are required");
  const scroll = (await getScrollPos()).choose;
  if ((await getCacheHit()).choose) {
    const stored = await storage("get", CHOOSE_LINKS_KEY);
    if (samePickedSelection(stored, categories, names)) {
      return { list: stored, scroll };
    } else {
      return replaceChoose(categories, names, sortMode);
    }
  } else {
    return replaceChoose(categories, names, sortMode);
  }
}

async function replaceChoose(categories, names, sortMode) {
  const links = { categories, names, ...await getPickedLinks(categories, names, sortMode) };
  await storage("set", CHOOSE_LINKS_KEY, links);
  void setCacheHit({ choose: true });
  const choose = defaultScrollPos().choose;
  await setScrollPos({ choose });
  return { list: links, scroll: choose };
}

function samePickedSelection(cached, categories, names) {
  if (cached.categories == null || cached.names == null) return false;
  return sameSet(cached.categories, categories) && sameSet(cached.names, names);
}

function sameSet(left, right) {
  if (left === right) return true;
  const saved = new Set(left);
  const selected = new Set(right);
  return saved.size === selected.size && saved.isSubsetOf(selected);
}
