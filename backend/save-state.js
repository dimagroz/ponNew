// Popup UI snapshot in session (open tab, which row is expanded).
// Scroll for choose and show all lives in scrollPos.
// Editing drafts live in add-edit/drafts.js. The add-new draft lives on addNew.
// Lasting toggles live in settings.js. Sort mode has its own settings key.


// open is the visible tab. Each tab keeps its own nested snapshot.
function defaultSaveState() {
  return {
    open: "home",
    settingsOpen: "settings",
    home: {
      scroll: 0,
    },
    show: {
      open: "showAll",
      expandedUrl: "",
      selectMultiple: false,
      showAll: {
        scroll: 0,
      },
      choose: {
        scroll: 0,
        showchecked: false,
        names: [],
        categories: [],
      },
    },
    settings: {
      scroll: 0,
      menus: {
        "close-extension": false,
        "on-close": false,
        "page-filter": false,
        "video-edits": false,
        automatically: false,
        welcome: false,
        "how-to": false,
      },
    },
    addNew: {
      scroll: 0,
      draft: null,
    },
  };
}

async function getSaveState() {
  const stored = await storage("get", SAVE_STATE_KEY);
  if (stored) return stored;
  return defaultSaveState();
}

async function clearSaveState() {
  await storage("remove", SAVE_STATE_KEY);
}

async function setSaveState(state) {
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    throw new Error("Save state is required");
  }
  await storage("set", SAVE_STATE_KEY, state);
}
