// The line above the URL. It switches the message for the current tab and a link that is already saved.


function createUrlStatus() {
  const row = document.createElement("div");
  row.className = "url-status-row";

  const statusText = document.createElement("span");
  statusText.className = "url-status-text";
  statusText.hidden = true;

  const useTabButton = document.createElement("button");
  useTabButton.type = "button";
  useTabButton.className = "url-use-tab-btn";
  useTabButton.textContent = "Use current Tab";
  useTabButton.hidden = true;

  row.appendChild(statusText);
  row.appendChild(useTabButton);

  return { row, statusText, useTabButton };
}

function showUrlStatus(status, { placeholder, currentUrl, locked, userEdited, tabAdded }) {
  if (placeholder && (!currentUrl || placeholder === currentUrl)) {
    status.useTabButton.hidden = true;
    status.statusText.textContent = "Adding for Current Tab";
    status.statusText.hidden = false;
    return;
  }

  if (!currentUrl && !placeholder) {
    status.useTabButton.hidden = true;
    status.statusText.textContent = "Tab Added";
    status.statusText.hidden = !tabAdded;
    return;
  }

  if (locked) {
    status.statusText.textContent = "this url has been added";
    status.statusText.hidden = false;
    return;
  }

  if (placeholder !== currentUrl) {
    status.statusText.hidden = true;
    status.useTabButton.hidden = Boolean(userEdited);
    return;
  }

  status.statusText.hidden = true;
  status.useTabButton.hidden = true;
}

Object.assign(globalThis, {
  createUrlStatus,
  showUrlStatus,
});
