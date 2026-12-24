// Stored links as forms.

//before getpopupform didnt check if getlinkbyurl returned form
async function getFormByUrl(url) {
  const linkObj = await getLinkObjByUrl(url);
  
  //if (form) {
  return toLinkForm(linkObj);
  //} else {
  //  return null;
  //}
}

//replace this function with the thing to get multiple
//look into how show- multiple works and replace this function with something better
async function getShowFormItems(url) {
  if (url == null || url === "") throw new Error("Url is required");
  const id = makeIDfromURL(url);
  const keys = [EDITING_KEY, NAMES_KEY, CATEGORIES_KEY];
  if (id) keys.push(id);
  const stored = await storage("get", keys);
  const link = id ? stored[id] ?? null : null;
  const form = link === null ? null : toLinkForm(link);
  const savedDraft = stored[EDITING_KEY] ?? null;
  const names = stored[NAMES_KEY] ?? null;
  const categories = stored[CATEGORIES_KEY] ?? null;
  return {
    form,
    draft: form !== null && savedDraft !== null && savedDraft.url === form.url ? savedDraft : null,
    names: names === null ? [] : sortedIndexLabels(names),
    categories: categories === null ? [] : sortedIndexLabels(categories),
    skipParts: false,
    cannotSave: cannotSaveUrl(url, await getCannotSaveSites()),
  };
}

async function buildShowAllForms(sortMode) {
  const links = await getLinks(await getIds(), sortMode || "rating");
  return links.filter((link) => !link.hidden).map(toLinkForm);
}

async function getStorageForms(sortMode = null) {
  const mode = await useSortMode(sortMode);
  const links = await getLinks(await getIds(), mode);
  return links.map(toLinkForm);
}

async function buildPickedGroups(categories, names, sortMode) {
  const groups = await getGroupedLinks(categories, names, sortMode);
  return groups.map((group) => ({
    label: group.label,
    forms: group.links.filter((link) => !link.hidden).map(toLinkForm),
  }));
}

function toLinkForm(form) {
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
