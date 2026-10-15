//review this file
//just have two if staments

function getDraftObj(kind) {
  const type = kind === "editing" ? GET_EDITING_DRAFT : GET_ADD_NEW_DRAFT;
  return sendBackgroundMessage({ type });
}

function saveDraftObj(kind, draft) {
  const type = kind === "editing" ? SAVE_EDITING_DRAFT : SAVE_ADD_NEW_DRAFT;
  return sendBackgroundMessage({ type, draft: draft});
}

function getFormObj(url) {
  return sendBackgroundMessage({ type: GET_FORM_BY_URL, url });
}

function saveFormObj(form, update = false) {
  const type = update ? UPDATE_FORM : ADD_FORM;
  return sendBackgroundMessage({ type, form });
}

function removeFormObj(url) {
  if (!url) throw new Error("Url is required");
  return sendBackgroundMessage({ type: REMOVE_FORM, url });
}

function hideFormObj(url, hidden) {
  if (!url) throw new Error("Url is required");
  return sendBackgroundMessage({ type: HIDE_FORM, url, hidden });
}

let chooseListsRequest = null;

function loadFieldSuggestions() {
  if (!chooseListsRequest) {
    chooseListsRequest = sendBackgroundMessage({ type: GET_CHOOSE_LISTS });
  }

  return chooseListsRequest.then((response) => ({
    names: response.names.list,
    categories: response.categories.list,
  }));
}

export { getDraftObj, saveDraftObj, getFormObj, saveFormObj, removeFormObj, hideFormObj, loadFieldSuggestions };
