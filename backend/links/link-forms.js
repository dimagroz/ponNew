// Popup form shape and getters.

async function getPopupFormByUrl(url) {
  return toPopupForm(await getLinkByUrl(url));
}

async function getVisiblePopupForms(sortMode) {
  //sortMode = sortMode || "rating";
  const cached = await storage("get", SHOW_ALL_KEY);
  if (cached && Array.isArray(cached.forms) && cached.sortMode === sortMode) {
    return cached.forms;
  }
  const forms = await buildVisiblePopupForms(sortMode);
  void storage("set", SHOW_ALL_KEY, { sortMode, forms });
  return forms;
}

async function buildVisiblePopupForms(sortMode) {
  const links = await getLinks(await getIds(), sortMode || "rating");
  return links.filter((link) => !link.hidden).map(toPopupForm);
}

async function getStoragePopupForms() {
  const links = await getLinks(await getIds(), "newest");
  return links.map(toPopupForm);
}

async function getChooseLists() {
  return {
    categories: await getCategoryList(),
    names: await getNameList(),
  };
}

async function getPickedPopupGroups(categories, names, sortMode) {
  //throw---------------
  if (!categories) throw new Error("Categories are required");
  if (!names) throw new Error("Names are required");
  //-----------
  const groups = await getGroupedLinks(categories, names, sortMode);
  return groups.map((group) => ({
    label: Array.isArray(group.label) ? group.label.join(", ") : String(group.label),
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
