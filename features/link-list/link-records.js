const RECORDS_CHANGED_EVENT = "ponnew-records-changed";

const LinkRecords = {
  GET_ALL_FORMS: GET_ALL_FORMS,
  GET_CHOOSE_LISTS: GET_CHOOSE_LISTS,
  GET_PICKED_FORMS: GET_PICKED_FORMS,
  GET_STORAGE_FORMS: GET_STORAGE_FORMS,
  IMPORT_FORMS: IMPORT_FORMS,
  CLEAR_LINK_DATA: CLEAR_LINK_DATA,
  ADD_FORM: ADD_FORM,
  GET_CURRENT_URL: GET_CURRENT_URL,
  GET_FORM_BY_URL: GET_FORM_BY_URL,
  UPDATE_FORM: UPDATE_FORM,
  REMOVE_FORM: REMOVE_FORM,
  HIDE_FORM: HIDE_FORM,
  OPEN_URLS: OPEN_URLS,
  OPEN_PRIVATE_WINDOW: OPEN_PRIVATE_WINDOW,
  GET_PRIVATE_WINDOW_STATE: GET_PRIVATE_WINDOW_STATE,
  GET_USER_SETTINGS: GET_USER_SETTINGS,
  SET_USER_SETTING: SET_USER_SETTING,
  GET_ERRORS: GET_ERRORS,
  CLEAR_ERRORS: CLEAR_ERRORS,
  SET_EDIT_SKIPS: SET_EDIT_SKIPS,
  SET_SEEKER: SET_SEEKER,
  HAS_PASSWORD: HAS_PASSWORD,
  SET_PASSWORD: SET_PASSWORD,
  REMOVE_PASSWORD: REMOVE_PASSWORD,
  LOG_OFF: LOG_OFF,
  SESSION_START: SESSION_START,
  GET_EDITING_DRAFT: GET_EDITING_DRAFT,
  SAVE_EDITING_DRAFT: SAVE_EDITING_DRAFT,
  APPLY_EDITING_DRAFT: APPLY_EDITING_DRAFT,
  DISCARD_EDITING_DRAFT: DISCARD_EDITING_DRAFT,
  DISCARD_DRAFTS: DISCARD_DRAFTS,
  getEditingDraft,
  saveEditingDraft,
  applyEditingDraft,
  discardEditingDraft,
  send,
  getCurrentWindowId,
  toLinkItem,
  toLinkDetails,
  notifyChanged,
  onChanged,
};

window.LinkRecords = LinkRecords;

function getEditingDraft() {
  return send({ type: GET_EDITING_DRAFT }).then((response) =>
    response?.ok ? response.data ?? null : null
  );
}

function saveEditingDraft(draft) {
  return send({
    type: SAVE_EDITING_DRAFT,
    draft: draft ? outgoingDraft(draft) : draft,
  });
}

function applyEditingDraft(draft) {
  return send({
    type: APPLY_EDITING_DRAFT,
    draft: draft ? outgoingDraft(draft) : draft,
  });
}

function discardEditingDraft() {
  return send({ type: DISCARD_EDITING_DRAFT });
}

function outgoingDraft(draft) {
  return typeof formatDraft === "function" ? formatDraft(draft) : draft;
}

function send(message) {
  return getCurrentWindowId().then((windowId) => {
    const payload =
      typeof windowId === "number" && message.windowId == null
        ? { ...message, windowId }
        : message;

    return new Promise((resolve) => {
      if (!chrome?.runtime?.sendMessage) {
        resolve(null);
        return;
      }

      chrome.runtime.sendMessage(payload, (response) => {
        void chrome.runtime.lastError;
        resolve(response ?? null);
      });
    });
  });
}

function getCurrentWindowId() {
  return new Promise((resolve) => {
    if (!chrome?.windows?.getCurrent) {
      resolve(null);
      return;
    }

    chrome.windows.getCurrent((win) => {
      void chrome.runtime.lastError;
      resolve(typeof win?.id === "number" ? win.id : null);
    });
  });
}

// Version 1 wrote the clickable line in Classes.js addFormStr: rating, then the
// comment with a colon, then names, then categories, then the site name in
// brackets, cut to 38 characters. Same line here, without the trailing dots.
const MAX_LINK_TEXT = 38;

function toLinkItem(form) {
  if (!form) {
    return { url: "" };
  }

  const written = [
    form.rating,
    form.description ? `${form.description}:` : "",
    dropPlaceholder(form.names),
    dropPlaceholder(form.categories),
  ]
    .filter(Boolean)
    .join(" ");

  const fullText = [written, `(${form.siteName})`].filter(Boolean).join(" ");

  return {
    url: form.url,
    text: fullText.slice(0, MAX_LINK_TEXT).trimEnd(),
    title: written ? fullText : form.url,
  };
}

function toLinkDetails(form) {
  if (!form) {
    return {};
  }

  return {
    id: form.id,
    rating: form.rating ? `${form.rating} / 10` : "",
    description: form.description,
    names: dropPlaceholder(form.names),
    categories: dropPlaceholder(form.categories),
    websiteName: form.siteName,
    url: form.url,
    hidden: Boolean(form.hidden),
    seeker: Array.isArray(form.seeker) ? form.seeker : [],
  };
}

// A record with no names or categories stores the word "None". Version 1 kept
// that out of the display, and so does this.
function dropPlaceholder(value) {
  const text = Array.isArray(value)
    ? value.map((item) => String(item ?? "").trim()).filter(Boolean).join(", ")
    : String(value ?? "").trim();
  return text.toLowerCase() === "none" ? "" : text;
}

// Editing and deleting happen inside the details panel, which does not own the
// list it sits in. The page listens for this and reloads.
function notifyChanged() {
  document.dispatchEvent(new CustomEvent(RECORDS_CHANGED_EVENT));
}

function onChanged(handler) {
  document.addEventListener(RECORDS_CHANGED_EVENT, handler);
}
