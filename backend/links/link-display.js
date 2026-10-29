// Talks to display-links.
// Starts the open-window lookup first, then the edit draft and the cached lists.
// One walk builds each send. A finished lookup goes out with the lists.
// A lookup that is still running is sent in .then, after that reply goes back.


async function getShowAll(sortMode = null) {
  const mode = await useSortMode(sortMode);
  return sendDisplay(() => getVisiblePopupForms(mode));
}

async function getChoose(categories, names, sortMode = null) {
  const mode = await useSortMode(sortMode);
  return sendDisplay(() => getPickedPopupGroups(categories, names, mode));
}

async function useSortMode(sortMode) {
  const saved = await getSetting("sortMode", "sortMode");
  if (sortMode !== null && sortMode !== saved) {
    await setSortMode(sortMode);
    return sortMode;
  } else {
    return sortMode || saved;
  }
}

async function sendDisplay(readCache) {
  const windows = watchWindows();
  const draftPromise = getEditingDraft();
  const cachePromise = readCache();
  const draft = await draftPromise;
  const cached = await cachePromise;

  if (windows.done) {
    return linksMessage(cached.list, draft, windows.tabs, cached.scroll);
  } else {
    windows.promise.then((tabs) => {
      sendWindowUpdate(cached.list, tabs);
    });
    return linksMessage(cached.list, draft, null, cached.scroll);
  }
}

function watchWindows() {
  const watched = { done: false, tabs: null };
  watched.promise = getTrackedWindowTabs().then((tabs) => {
    watched.tabs = tabs;
    watched.done = true;
    return tabs;
  }).catch(() => {
    watched.done = true;
    watched.tabs = null;
    return null;
  });
  return watched;
}

function linksMessage(list, draft, tabs, scroll) {
  const walked = walkLinks(list, tabs, selectedLookup());
  walked.set.scroll = scroll;
  postSelectedCount();
  const message = { set: walked.set };
  if (walked.update !== null) message.update = walked.update;
  const editing = editingPosition(list.urlStrs, draft === null ? null : draft.url);
  if (editing !== null) message.editing = editing;
  return message;
}

function sendWindowUpdate(list, tabs) {
  if (tabs) {
    const walked = walkLinks(list, tabs);
    if (walked.update !== null) sendLinkStrUpdate("pos", walked.update);
  }
}

function editingPosition(urlStrs, editUrl) {
  let position = null;
  if (editUrl !== null) {
    const index = urlStrs.flat().indexOf(editUrl);
    if (index !== -1) position = index;
  }
  return position;
}

function walkLinks(list, tabs, selected = null) {
  const openIds = {};
  let focusedId = "";
  if (tabs) {
    for (let index = 0; index < tabs.length; index++) {
      const id = linkId(tabs[index].url);
      if (id) openIds[id] = true;
      if (id && tabs[index].active) focusedId = id;
    }
  }

  const update = {};
  let position = 0;

  for (let groupIndex = 0; groupIndex < list.urlStrs.length; groupIndex++) {
    const group = list.urlStrs[groupIndex];
    for (let linkIndex = 0; linkIndex < group.length; linkIndex++) {
      const id = linkId(group[linkIndex]);

      const actions = [];
      if (openIds[id]) actions.push(["set window open"]);
      if (focusedId && id === focusedId) actions.push(["set window focused"]);
      if (selected !== null && selected[group[linkIndex]]) actions.push(["set selected", true]);
      if (actions.length) update[position] = actions;
      position += 1;
    }
  }

  const set = {
    titleStrs: list.titleStrs,
    linkStrs: list.linkStrs,
    urlStrs: list.urlStrs,
  };
  if (Object.keys(update).length) return { set, update };
  else return { set, update: null };
}

function selectedLookup() {
  const picked = {};
  const urls = getSelectedUrls();
  for (let index = 0; index < urls.length; index++) picked[urls[index]] = true;
  return picked;
}

function linkId(url) {
  if (url) return storedIdForUrl(url);
  else return "";
}
