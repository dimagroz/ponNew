// Turns a url, id, or position update into the row positions display-links uses.
// url and id take "show all" or "choose" and read that cached url list.

async function sendLinkStrUpdate(key, updates, source = null) {
  if (key !== "url" && key !== "id" && key !== "pos") throw new Error("Link update key is required");
  if (!updates) throw new Error("Link update is required");

  if (key === "pos") {
    postLinkStrUpdate(updates);
  } else if (source === "show all" || source === "choose") {
    const cached = source === "show all" ? await getShowAllCache() : await getChooseCache();
    if (cached === null) throw new Error("Links are required");
    postLinkStrUpdate(positionsFor(key, updates, cached.urlStrs));
  } else {
    throw new Error("Link list is required");
  }
}

function positionsFor(key, updates, urlStrs) {
  const at = indexLinks(key, urlStrs);
  const byPos = {};
  const names = Object.keys(updates);
  for (let index = 0; index < names.length; index++) {
    const name = names[index];
    const position = at[name];
    if (position !== undefined) byPos[position] = updates[name];
  }
  return byPos;
}

function indexLinks(key, urlStrs) {
  const at = {};
  let position = 0;
  for (let groupIndex = 0; groupIndex < urlStrs.length; groupIndex++) {
    const group = urlStrs[groupIndex];
    for (let linkIndex = 0; linkIndex < group.length; linkIndex++) {
      const url = group[linkIndex];
      const name = key === "id" ? storedIdForUrl(url) : url;
      at[name] = position;
      position += 1;
    }
  }
  return at;
}

function postLinkStrUpdate(update) {
  if (update && Object.keys(update).length) {
    chrome.runtime.sendMessage({ type: UPDATE_LINKS, update }, () => {
      void chrome.runtime.lastError;
    });
  }
}
