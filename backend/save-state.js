// Popup UI snapshot in session (open tab, which row is expanded).
// Scroll for pons, cats, choose, and show all lives in scrollPos.
// Editing / Add New drafts live in add-edit/drafts.js, not here.
// Lasting toggles (infoDismissed, sortMode, …) live in settings.js.


// open is the visible tab. Each tab keeps its own nested snapshot.
function defaultSaveState() {
  return {
    open: "home",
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
    Settings: {
      open: "settings",
      scroll: 0,
      storage: {
        scroll: 0,
      },
      addNew: {
        scroll: 0,
      },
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
