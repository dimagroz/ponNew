// Form writes go through here. Draft leftover is merged, then storage is updated.

//for applying form and descarding its draft
async function applyAddForm(form, toBack, rechache = true) { //rename remake to rechache
  //throw--------------
  if (!form) throw new Error("Form is required");
  //--------------
  const added = await addLink(draftToForm(form), toBack, rechache);
  if (added) await discardAddNewDraft();
  return added;
}

//for removing a form and its draft if there
async function applyHideForm(url, hidden, row = null) {
  if (url == null || url === "") throw new Error("Form url is required");
  const id = makeIDfromURL(url);
  const changed = await hideLink(id, hidden);
  if (changed && row !== null) {
    if (hidden) {
      sendLinkStrUpdate("pos", { [row]: [["set hidden", true]] });
    } else {
      const stored = await storage("get", id);
      const text = linkString(toPopupForm({ ...stored }));
      sendLinkStrUpdate("pos", { [row]: [["set hidden", false], ["update string", text]] });
    }
  }
  return changed;
}

async function applyRemoveForm(url, row = null) {
  const urls = Array.isArray(url) ? url : [url];
  //throw--------------
  if (urls.length < 1 || urls.some((item) => item == null || item === "")) {
    throw new Error("Form url is required");
  }
  //--------------
  const ids = urls.map((item) => makeIDfromURL(item));
  const stored = row !== null ? await storage("get", ids[0]) : null;
  await removeLinks(ids);
  const draft = await getEditingDraft();
  if (draft && urls.some((item) => item === draft.url)) await discardEditingDraft();//removed to id to check
  if (stored && row !== null) {
    sendLinkStrUpdate("pos", { [row]: [["set deleted"]] });
  }
}

async function applyEditingDraft(draft) { //can take blank
  const toApply = draft || (await getEditingDraft());
  if (!toApply) return;
  return applyUpdateForm(toApply);
}

async function applyUpdateForm(form, row = null) {
  //throw--------------
  if (!form) throw new Error("Form is required");
  //--------------
  const stored = await updateStoredLink(draftToForm(form));
  await discardEditingDraft();
  if (stored && row !== null) {
    const text = linkString(toPopupForm({ ...stored }));
    sendLinkStrUpdate("pos", { [row]: [["update string", text]] });
  }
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