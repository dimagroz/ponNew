// Hosts that must not be saved. site is an exact host. startsWith blocks any host that begins with that text.

let cannotSaveSites = null;

async function getCannotSaveSites() {
  if (cannotSaveSites === null) {
    const response = await fetch(chrome.runtime.getURL("backend/links/cannot-save-sites.json"));
    cannotSaveSites = await response.json();
  }
  return cannotSaveSites;
}

function cannotSaveUrl(url, sites) {
  const path = stripUrl(url).toLowerCase();
  const slash = path.indexOf("/");
  const host = slash < 0 ? path : path.slice(0, slash);
  let blocked = false;
  for (let index = 0; index < sites.site.length; index++) {
    if (host === sites.site[index]) blocked = true;
  }
  for (let index = 0; index < sites.startsWith.length; index++) {
    if (host.startsWith(sites.startsWith[index])) blocked = true;
  }
  return blocked;
}
