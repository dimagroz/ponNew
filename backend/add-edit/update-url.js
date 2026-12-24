// Redirects, and later manual url edits.
//will check this
//look over this and understand it

const navStartByTab = new Map();
const committedByTab = new Map();
let redirectTurn = Promise.resolve();

function afterRedirect(work) {
  const run = redirectTurn.then(work, work);
  redirectTurn = run.then(() => undefined, () => undefined);
  return run;
}

function noteNavStart(details) {
  if (details.frameId !== 0) return;
  navStartByTab.set(details.tabId, details.url);
}

function noteNavCommit(details) {
  if (details.frameId !== 0) return;

  const qualifiers = details.transitionQualifiers || [];
  const startedAt = navStartByTab.get(details.tabId);
  navStartByTab.delete(details.tabId);

  let oldUrl = null;
  if (qualifiers.includes("server_redirect")) oldUrl = startedAt;
  else if (qualifiers.includes("client_redirect")) oldUrl = committedByTab.get(details.tabId);

  committedByTab.set(details.tabId, details.url);
  if (!oldUrl || oldUrl === details.url) return;
  void afterRedirect(() => updateUrlFromRedirect(oldUrl, details.url));
}

function forgetNavTab(tabId) {
  navStartByTab.delete(tabId);
  committedByTab.delete(tabId);
}

async function updateUrlFromRedirect(oldUrl, newUrl) {
  const settings = await getSettings("automatic");
  if (!settings.updateRedirect) return;

  const oldId = makeIDfromURL(oldUrl);
  if (!isPackedId(oldId)) return;

  const siteName = URL_SITES[siteKeyFromId(oldId)]?.name;
  if (!siteName) return;

  const nextPath = stripUrl(newUrl).toLowerCase();
  if (!nextPath.startsWith(siteName.toLowerCase())) return;

  const newId = makeIDfromURL(newUrl);
  if (!newId || newId === oldId) return;

  const stored = await storage("get", newId);
  if (stored) await removeLinks(newId);

  const swapped = await replaceStoredLinkId(oldId, newId);
  if (!swapped) return;

  chrome.runtime.sendMessage({ type: REFRESH_OPEN_LINK, oldUrl, newUrl }, () => {
    void chrome.runtime.lastError;
  });
}
