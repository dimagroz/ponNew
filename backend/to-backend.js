// Popups send { type, ... } here and get { ok, data } back.
// listen.js registers chrome.runtime.onMessage and calls handleBackendMessage.
// Message type strings live in messages.js.
//reviewed this file
const BACKEND_HANDLERS = {
  [ADD_FORM]: (message) => applyAddForm(message.form),
  [GET_ALL_FORMS]: (message) => getShowAll(message.sortMode),
  [IS_URL_ADDED]: (message) => isUrlAdded(message.url),
  [UPDATE_FORM]: (message) => applyUpdateForm(message.form, message.row),
  [REMOVE_FORM]: (message) => applyRemoveForm(message.url, message.row),
  [HIDE_FORM]: (message) => applyHideForm(message.url, message.hidden, message.row),
  [GET_CURRENT_URL]: () => getActiveTabUrl(),
  [GET_FORM_BY_URL]: (message) => getFormByUrl(message.url),
  [GET_SHOW_FORM_ITEMS]: (message) => getShowFormItems(message.url), //use a function that gets multiple keys instead
  [GET_URL_ID]: (message) => storedIdForUrl(message.url),
  [GET_CHOOSE_LISTS]: () => getChooseLists(),
  [GET_PICKED_FORMS]: (message) => getChoose(message.categories, message.names, message.sortMode),
  [GET_STORAGE_FORMS]: (message) => getStorageForms(message.sortMode), //whats this?
  [IMPORT_FORMS]: (message) => applyImportForms(message.forms),
  [CLEAR_LINK_DATA]: () => clearAllLinks(),
  [GET_UI_STATE]: () => getSaveState(),
  [SAVE_STATE]: (message) => setSaveState(message.state),
  [SET_SCROLL_POS]: (message) => setScrollPos(message.scroll),
  [CLEAR_UI_STATE]: () => clearSaveState(), //whny not name is correctly?
  [GET_USER_SETTINGS]: getUserSettingsFromMessage, //be gone
  [GET_ALL_SETTINGS]: () => getSettings(),
  [SET_USER_SETTING]: setUserSettingFromMessage, //be gone
  [GET_ERRORS]: () => getErrors(),
  [CLEAR_ERRORS]: () => clearErrors(),
  [HAS_PASSWORD]: async () => ({ hasPassword: await hasPassword() }),
  [SET_PASSWORD]: (message) => setPassword(message.password),
  [REMOVE_PASSWORD]: () => removePassword(),
  [LOG_OFF]: () => logOffFromPopup(),
  [SESSION_START]: () => startPopupSession(),
  [GET_ADD_NEW_DRAFT]: () => getAddNewDraft(),
  [SAVE_ADD_NEW_DRAFT]: (message) => saveAddNewDraft(message.draft),
  [DISCARD_ADD_NEW_DRAFT]: () => discardAddNewDraft(),
  [GET_EDITING_DRAFT]: () => getEditingDraft(),
  [SAVE_EDITING_DRAFT]: (message) => saveEditingDraft(message.draft),
  [APPLY_EDITING_DRAFT]: (message) => applyEditingDraft(message.draft),
  [DISCARD_EDITING_DRAFT]: () => discardEditingDraft(),
  [DISCARD_DRAFTS]: () => discardDrafts(),
  [OPEN_PRIVATE_WINDOW]: () => openOrFocusPrivateWindow(),
  [GET_PRIVATE_WINDOW_STATE]: () => getPrivateWindowState(),
  [OPEN_URLS]: (message) => openUrlsFromExtension(message.urls),
  [ADD_SELECTED_URL]: (message) => addSelectedUrl(message.url), //used for multiple links
  [REMOVE_SELECTED_URL]: (message) => removeSelectedUrl(message.url),
  [OPEN_SELECTED_URLS]: (message) => openSelectedUrls(message.source),
  [CLEAR_SELECTED_URLS]: (message) => clearSelectedUrls(message.source),
  [CLOSE_WINDOW_BY_URL]: (message) => closeWindowByUrl(message.url, message.setHome),
  [FOCUS_TAB_BY_URL]: (message) => focusTabByUrl(message.url),
  [IS_LOGGED_ON]: () => isLoggedOn(),
  [GET_SKIP_STATE]: (message) => getSkipPageState(message.url),
  [SET_SEEKER]: (message, sender) => setSeekerFromMessage(message, sender),
  [SET_EDIT_SKIPS]: (message) => setEditSkips(message.enabled),
  [GET_OPEN_TABS]: () => getTrackedWindowTabs(),
  [CHECK_PASSWORD]: (message) => unlockSession(message.password)
};

async function handleBackendMessage(message, sender) {
  const handler = BACKEND_HANDLERS[message.type];
  if (!handler) throw new Error("Unknown message");
  const result = await handler(message, sender);
  // Chrome does not deliver a reply of undefined, so a finished handler comes back as true.
  return result === undefined ? true : result;
}