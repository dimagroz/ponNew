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

function discardDraftObj(kind) {
  const type = kind === "editing" ? DISCARD_EDITING_DRAFT : DISCARD_ADD_NEW_DRAFT;
  return sendBackgroundMessage({ type });
}

function getFormObj(url) {
  return sendBackgroundMessage({ type: GET_FORM_BY_URL, url });
}

function getShowFormItems(url) {
  return sendBackgroundMessage({ type: GET_SHOW_FORM_ITEMS, url });
}

function saveFormObj(form, update = false, row = null) {
  const type = update ? UPDATE_FORM : ADD_FORM;
  const message = { type, form };
  if (row !== null) message.row = row;
  return sendBackgroundMessage(message);
}

function removeFormObj(url, row = null) {
  if (!url) throw new Error("Url is required");
  return sendBackgroundMessage({ type: REMOVE_FORM, url, row });
}

function hideFormObj(url, hidden, row = null) {
  if (!url) throw new Error("Url is required");
  return sendBackgroundMessage({ type: HIDE_FORM, url, hidden, row });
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

export { getDraftObj, saveDraftObj, discardDraftObj, getFormObj, getShowFormItems, saveFormObj, removeFormObj, hideFormObj, loadFieldSuggestions };
