// Add, remove, and replace stored links. Indexes stay in sync.


async function addLink(form, toBack, remake = true) {
  //throw--------
  if (form == null || typeof form !== "object") throw new Error("Form is required");
  if (form.id == null) throw new Error("Form id is required");
  //-----------
  const id = form.id;
  const ids = await getIds();
  if (ids.includes(id)) return false;

  if (toBack) ids.push(id);
  else ids.unshift(id);

  await storage("set", {
    [id]: form,
    [IDS_KEY]: ids,
  });
  if (remake) await remakeCache();
  return true;
}

async function removeLinks(idsToRemove) { //move whats needed to forms
  //throw---------------
  if (idsToRemove == null || idsToRemove === "") throw new Error("Link ids are required");
  //-------------
  if (!Array.isArray(idsToRemove)) idsToRemove = [idsToRemove];
  if (idsToRemove.length < 1) return;

  const ids = new Set(await getIds());
  for (const id of idsToRemove) ids.delete(id);

  await storage("remove", idsToRemove);
  await storage("set", IDS_KEY, [...ids]);
  await remakeCache();
}

async function clearAllLinks() {
  const ids = await getIds();
  if (ids.length > 0) await storage("remove", ids);
  await storage("set", IDS_KEY, []); //will update
  await remakeCache();
}

async function updateStoredLink(form) {
  //throw-----------
  if (!form || typeof form !== "object") throw new Error("Form is required");
  if (!form.id) throw new Error("Form id is required");
  //----------
  const id = form.id;
  const existing = await storage("get", id);
  if (!existing) return;

  const next = { ...existing, ...form };

  await storage("set", id, next);
  await remakeCache();
  return next;
}


//if it sets hidden to true or false then rename function
async function hideLink(id, hidden) {
  //throw--------------
  if (!id) throw new Error("Form id is required");
  if (typeof hidden !== "boolean") throw new Error("Hidden flag is required");
  //--------------
  const form = await storage("get", id);
  if (!form) return false;
  if (form.hidden === hidden) return false;

  form.hidden = hidden;
  await storage("set", id, form);
  await remakeCache();
  return true;
}

//dealing with replacing links bellow

async function replaceStoredLinkId(oldId, newId) {
  //throw--------------
  if (!oldId) throw new Error("Link id is required");
  if (!newId) throw new Error("Link id is required");
  //--------------
  //if (oldId === newId) return false; //saftey check

  const form = await storage("get", oldId);
  if (!form) return false; //saftey check

  form.id = newId;
  await storage("set", newId, form);
  await storage("remove", oldId);
  await replaceIdInList(oldId, newId);
  await storage("set", SHOW_ALL_KEY, null);
  //await remakeCache(); //just make it clear
  return true;
}

// Helper functions

async function replaceIdInList(oldId, newId) {
  //throw--------------
  if (!oldId) throw new Error("Link id is required");
  if (!newId) throw new Error("Link id is required");
  //--------------
  const ids = await getIds();
  const at = ids.indexOf(oldId);
  if (at === -1) return;

  ids[at] = newId;
  await storage("set", IDS_KEY, ids);
}