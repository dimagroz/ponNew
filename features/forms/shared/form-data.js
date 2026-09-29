function getDraftObj(kind) {
  const type = kind === "editing" ? GET_EDITING_DRAFT : GET_ADD_NEW_DRAFT;
  return sendBackgroundMessage({ type }).then((response) =>
    response?.ok ? response.data ?? null : null
  );
}

function saveDraftObj(kind, draft) {
  const type = kind === "editing" ? SAVE_EDITING_DRAFT : SAVE_ADD_NEW_DRAFT;
  return sendBackgroundMessage({ type, draft: formatDraft(draft) });
}

function getFormObj(url) {
  return sendBackgroundMessage({ type: GET_FORM_BY_URL, url }).then((response) =>
    response?.ok ? response.data ?? null : null
  );
}

function saveFormObj(form) {
  const stored = formatForm(form);
  const type = stored.id ? UPDATE_FORM : ADD_FORM;
  return sendBackgroundMessage({ type, form: stored });
}

let chooseListsRequest = null;

function loadFieldSuggestions() {
  if (!chooseListsRequest) {
    chooseListsRequest = sendBackgroundMessage({ type: GET_CHOOSE_LISTS });
  }

  return chooseListsRequest.then((response) => ({
    names: response.data.names,
    categories: response.data.categories,
  }));
}

export { getDraftObj, saveDraftObj, getFormObj, saveFormObj, loadFieldSuggestions };
