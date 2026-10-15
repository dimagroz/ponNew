// Sends one link-row update to display-links.

function sendLinkStrUpdate(update) {
  if (update && Object.keys(update).length) {
    chrome.runtime.sendMessage({ type: UPDATE_LINKS, update }, () => {
      void chrome.runtime.lastError;
    });
  }
}
