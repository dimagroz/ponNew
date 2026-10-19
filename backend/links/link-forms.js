// Popup form shape and getters.

//before getpopupform didnt check if getlinkbyurl returned form
async function getPopupFormByUrl(url) {
  const form = await getLinkByUrl(url);
  if (form) {
    return toPopupForm(form);
  } else {
    return null;
  }
}

async function getShowFormItems(url) {
  if (url == null || url === "") throw new Error("Url is required");
  const id = makeIDfromURL(url);
  const keys = [EDITING_KEY, SETTINGS_KEY, NAMES_KEY, CATEGORIES_KEY];
  if (id) keys.push(id);
  const stored = await storage("get", keys);
  const link = id ? stored[id] ?? null : null;
  const form = link === null ? null : toPopupForm(link);
  const savedDraft = stored[EDITING_KEY] ?? null;
  const names = stored[NAMES_KEY] ?? null;
  const categories = stored[CATEGORIES_KEY] ?? null;
  const settings = stored[SETTINGS_KEY] ?? null;
  return {
    form,
    draft: form !== null && savedDraft !== null && savedDraft.url === form.url ? savedDraft : null,
    names: names === null ? [] : sortedIndexLabels(names),
    categories: categories === null ? [] : sortedIndexLabels(categories),
    skipParts: settings === null ? false : settings.skipParts,
  };
}

async function buildVisiblePopupForms(sortMode) {
  const links = await getLinks(await getIds(), sortMode || "rating");
  return links.filter((link) => !link.hidden).map(toPopupForm);
}

async function getStoragePopupForms() {
  const links = await getLinks(await getIds(), "newest");
  return links.map(toPopupForm);
}

async function buildPickedPopupGroups(categories, names, sortMode) {
  const groups = await getGroupedLinks(categories, names, sortMode);
  return groups.map((group) => ({
    label: group.label,
    forms: group.links.filter((link) => !link.hidden).map(toPopupForm),
  }));
}

function toPopupForm(form) {
  //throw-------
  if (!form) throw new Error("no valid form provided");
  //-----------------------
  replaceIdWithUrl(form);
  const path = stripUrl(form.url);
  const dot = path.indexOf(".");
  form.siteName = dot >= 0 ? path.slice(0, dot) : path;
  return form;
}

function replaceIdWithUrl(form) {
  if (!form) throw new Error("no valid form provided");
  form.url = makeURLfromID(form.id);
  delete form.id;
  return form;
}
