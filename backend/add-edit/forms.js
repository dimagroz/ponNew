// Form writes go through here. Draft leftover is merged, then storage is updated.

//for applying form and descarding its draft
async function applyAddForm(form, toBack, remake = true) {
  //throw--------------
  if (!form) throw new Error("Form is required");
  //--------------
  const added = await addLink(draftToForm(form), toBack, remake);
  if (added) await discardAddNewDraft(); //why discarding if not addedd?
  return added;
}

//for removing a form and its draft if there
async function applyRemoveForm(url) {
  const urls = Array.isArray(url) ? url : [url];
  //throw--------------
  if (urls.length < 1 || urls.some((item) => item == null || item === "")) {
    throw new Error("Form url is required");
  }
  //--------------
  const ids = urls.map((item) => makeIDfromURL(item));
  await removeLinks(ids);
  const draft = await getEditingDraft();
  if (draft && urls.some((item) => compareURLtoURL(draft.url, item))) await discardEditingDraft();
}

async function applyEditingDraft(draft) { //can take blank
  const toApply = draft || (await getEditingDraft());
  if (!toApply) return;
  return applyUpdateForm(toApply);
}

async function applyUpdateForm(form) {
  //throw--------------
  if (!form) throw new Error("Form is required");
  //--------------
  await updateStoredLink(draftToForm(form));
  await discardEditingDraft();
}

async function applyImportForms(forms) {
  //throw--------------
  if (!Array.isArray(forms)) throw new Error("Forms are required");
  //--------------
  const rejected = [];
  let added = 0;
  for (const form of forms) {
    form.id = makeIDfromURL(form.url);
    if (await applyAddForm(form, true, false)) added += 1;
    else rejected.push(form.url);
  }
  await remakeCache();
  return { added, rejected };
}

function draftToForm(draft) {
  const form = formatForm(draft);
  form.id = makeIDfromURL(form.url);
  delete form.url;
  return form;
}