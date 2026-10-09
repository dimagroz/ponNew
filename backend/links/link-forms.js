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
