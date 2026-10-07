// Popups send { type, ... } here and get { ok, data } back.
// listen.js registers chrome.runtime.onMessage and calls handleBackendMessage.
// Message type strings live in messages.js.

const BACKEND_HANDLERS = {
  [ADD_FORM]: (message) => applyAddForm(message.form),
  [GET_ALL_FORMS]: (message) => getVisiblePopupForms(message.sortMode),
  [IS_URL_ADDED]: (message) => isUrlAdded(message.url),
  [UPDATE_FORM]: (message) => applyUpdateForm(message.form),
  [REMOVE_FORM]: (message) => applyRemoveForm(message.url),
  [HIDE_FORM]: (message) => applyHideForm(message.url, message.hidden),
  [GET_CURRENT_URL]: () => getActiveTabUrl(),
  [GET_FORM_BY_URL]: (message) => getPopupFormByUrl(message.url),
  [GET_URL_ID]: (message) => storedIdForUrl(message.url),
  [GET_CHOOSE_LISTS]: () => getChooseLists(),
  [GET_PICKED_FORMS]: (message) => getPickedPopupGroups(message.categories, message.names, message.sortMode),
  [GET_STORAGE_FORMS]: () => getStoragePopupForms(),
  [IMPORT_FORMS]: (message) => applyImportForms(message.forms),
  [CLEAR_LINK_DATA]: () => clearAllLinks(),
  [GET_UI_STATE]: () => getSaveState(),
  [SAVE_STATE]: (message) => setSaveState(message.state),
  [SET_SCROLL_POS]: (message) => setScrollPos(message.scroll),
  [CLEAR_UI_STATE]: () => clearSaveState(),
  [GET_USER_SETTINGS]: (message) => getUserSettingsFromMessage(message),
  [SET_USER_SETTING]: setUserSettingFromMessage,
  [GET_INFO_DISMISSED]: () => getInfoDismissed(),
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
  [IS_LOGGED_ON]: () => isLoggedOn(),
  [GET_SKIP_STATE]: (message) => getSkipPageState(message.url),
  [SET_SEEKER]: (message, sender) => setSeekerFromMessage(message, sender),
  [SET_EDIT_SKIPS]: (message) => setEditSkips(message.enabled),
  [GET_OPEN_TABS]: () => getTrackedWindowTabs(),
  [CHECK_PASSWORD]: (message) => unlockSession(message.password)
};

//will fix up this entire function
async function getUserSettingsFromMessage(message) {
  if (message?.key) return getSetting(message.key, message.bunch);
  return getSettings(message?.bunch);
}

function setUserSettingFromMessage(message) {

  //review and fix myself once I focus on front end skip parts
  if (message.key === "skipParts") return setSkipPartsSetting(message.value);
  return setSetting(message.key, message.value, message.bunch);
}

async function handleBackendMessage(message, sender) {
  const handler = BACKEND_HANDLERS[message?.type];
  if (!handler) return null;

  try {
    const data = await handler(message, sender);
    return { ok: true, data };
  } catch (error) {

    return { ok: false, error: String(error) };
  }
}