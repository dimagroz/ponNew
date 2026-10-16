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
  const saved = (await getSettings()).sortMode;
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
  const walked = walkLinks(list, draft, tabs);
  walked.set.scroll = scroll;
  if (walked.update) return { set: walked.set, update: walked.update };
  else return { set: walked.set };
}

function sendWindowUpdate(list, tabs) {
  if (tabs) {
    const walked = walkLinks(list, null, tabs);
    sendLinkStrUpdate(walked.update);
  }
}

function walkLinks(list, draft, tabs) {
  const openIds = {};
  let focusedId = "";
  if (tabs) {
    for (let index = 0; index < tabs.length; index++) {
      const id = linkId(tabs[index].url);
      if (id) openIds[id] = true;
      if (id && tabs[index].active) focusedId = id;
    }
  }

  const draftId = draft ? linkId(draft.url) : "";
  let editPos = null;
  const update = {};
  let position = 0;

  for (let groupIndex = 0; groupIndex < list.urlStrs.length; groupIndex++) {
    const group = list.urlStrs[groupIndex];
    for (let linkIndex = 0; linkIndex < group.length; linkIndex++) {
      const id = linkId(group[linkIndex]);
      if (draftId && id === draftId) editPos = position;

      const actions = [];
      if (openIds[id]) actions.push("set window open");
      if (focusedId && id === focusedId) actions.push("set window focused");
      if (actions.length) update[position] = actions;
      position += 1;
    }
  }

  const set = {
    titleStrs: list.titleStrs,
    linkStrs: list.linkStrs,
    urlStrs: list.urlStrs,
    editPos,
  };
  if (Object.keys(update).length) return { set, update };
  else return { set };
}

function linkId(url) {
  if (url) return storedIdForUrl(url);
  else return "";
}
