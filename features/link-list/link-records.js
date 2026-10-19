const RECORDS_CHANGED_EVENT = "ponnew-records-changed";

const LinkRecords = {
  GET_STORAGE_FORMS: GET_STORAGE_FORMS,
  GET_USER_SETTINGS: GET_USER_SETTINGS,
  SET_USER_SETTING: SET_USER_SETTING,
  HAS_PASSWORD: HAS_PASSWORD,
  SET_PASSWORD: SET_PASSWORD,
  REMOVE_PASSWORD: REMOVE_PASSWORD,
  send,
  getCurrentWindowId,
  toLinkItem,
  notifyChanged,
};

window.LinkRecords = LinkRecords;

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
        resolve(response);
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

// A record with no names or categories stores the word "None". Version 1 kept
// that out of the display, and so does this.
function dropPlaceholder(value) {
  const text = Array.isArray(value)
    ? value.map((item) => String(item ?? "").trim()).filter(Boolean).join(", ")
    : String(value ?? "").trim();
  return text.toLowerCase() === "none" ? "" : text;
}

function notifyChanged() {
  document.dispatchEvent(new CustomEvent(RECORDS_CHANGED_EVENT));
}
