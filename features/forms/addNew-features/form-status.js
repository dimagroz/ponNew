//holds both url and save status, used for edit and new form


// URL status: the line on the URL title. It switches the message for the current tab and a link that is already saved.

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


  //add new should do the appends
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

// Save status: the line under the buttons. It reports whether the add saved.

function createSaveStatus() {
  //add new should create element
  const line = document.createElement("p");
  line.className = "form-feedback";
  line.setAttribute("role", "status");
  line.setAttribute("aria-live", "polite");
  return { line };
}

function showSaveStatus(status, outcome) {
  const text = {
    "missing-url": "Enter a URL first.",
    "save-failed": "Could not save. Reload the extension and try again.",
    "already-added": "That link is already added.",
    saved: "Saved.",
  }[outcome] ?? "";

  status.line.textContent = text;
}

export { createUrlStatus, showUrlStatus, createSaveStatus, showSaveStatus };
