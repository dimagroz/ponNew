// Urls picked while Select multiple is on.
// Open marks those rows as open tabs. Turning the switch off unselects them.

let selectedUrls = [];

function getSelectedUrls() {
  return selectedUrls;
}

function addSelectedUrl(url) {
  if (url == null || url === "") throw new Error("Url is required");
  if (selectedUrls.indexOf(url) === -1) {
    selectedUrls.push(url);
    postSelectedCount();
  }
}

function removeSelectedUrl(url) {
  if (url == null || url === "") throw new Error("Url is required");
  const index = selectedUrls.indexOf(url);
  if (index !== -1) {
    selectedUrls.splice(index, 1);
    postSelectedCount();
  }
}

async function openSelectedUrls(source) {
  if (source !== "show all" && source !== "choose") throw new Error("Link list is required");
  const urls = selectedUrls.slice();
  const opened = await openUrlsFromExtension(urls);
  if (urls.length) {
    const updates = {};
    for (let index = 0; index < urls.length; index++) {
      updates[urls[index]] = [["set selected", false], ["set window open"]];
    }
    await sendLinkStrUpdate("url", updates, source);
    selectedUrls = [];
    postSelectedCount();
  }
  return opened;
}

async function clearSelectedUrls(source) {
  if (source !== "show all" && source !== "choose") throw new Error("Link list is required");
  const urls = selectedUrls.slice();
  selectedUrls = [];
  if (urls.length) {
    const updates = {};
    for (let index = 0; index < urls.length; index++) {
      updates[urls[index]] = [["set selected", false]];
    }
    await sendLinkStrUpdate("url", updates, source);
  }
}

function postSelectedCount() {
  chrome.runtime.sendMessage({ type: SELECTED_URL_COUNT, count: selectedUrls.length }, () => {
    void chrome.runtime.lastError;
  });
}
