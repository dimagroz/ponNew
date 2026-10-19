// Lasting toggles. Four local bunches. Log-off copies all four to sync.
// Bunch omitted means main. Main holds every setting that is not in the other three.
//---------------------------need to review this entire file----------------------------

const SETTINGS_BUNCHES = {
  main: SETTINGS_KEY,
  pageFilter: SETTINGS_PAGE_FILTER_KEY,
  logoff: SETTINGS_LOGOFF_KEY,
  automatic: SETTINGS_AUTOMATIC_KEY,
};

function defaultSettings() {
  return {
    main: {
      skipParts: false,
      filterUsing: false,
      filterMode: "Hide",
      sortMode: "rating",
      syncStorage: false,
      infoDismissed: false,
      popupSize: "medium",
    },
    pageFilter: {
      searchBar: false,
      comments: false,
      videoDescription: false,
      recommended: false,
    },
    logoff: {
      closingBrowser: false,
      pressingX: false,
      holdingX: false,
      afterUse: false,
      afterUseMinutes: 0,
      afterIdle: false,
      afterIdleMinutes: 0,
      pcSleep: false,
    },
    automatic: {
      autoPrivate: false,
      closePrivate: false,
      hideRemoved: false,
      updateRedirect: false,
    },
  };
}

// Checks

function requireSetting(bunch, name) {
  const group = bunch || "main";
  const defaults = defaultSettings()[group];
  if (!defaults) throw new Error("Settings bunch is required");
  if (name != null && !(name in defaults)) throw new Error("Setting key is required");
  return group;
}

function settingsKey(bunch) {
  return SETTINGS_BUNCHES[requireSetting(bunch)];
}

function settingsKeys() {
  return Object.values(SETTINGS_BUNCHES);
}

//see how front end handles for current and partial
function normalizeSettings(partial, current) {
  //throw----------------
  if ("sortMode" in partial && partial.sortMode !== "newest" && partial.sortMode !== "rating") {
    throw new Error("Sort mode must be newest or rating");
  }
  if ("filterMode" in partial && partial.filterMode !== "Delete" && partial.filterMode !== "Hide") {
    throw new Error("Filter mode must be Delete or Hide");
  }
  if ("popupSize" in partial && !["small", "medium", "large"].includes(partial.popupSize)) {
    throw new Error("Popup size must be small, medium, or large");
  }
  //----------------

  return { ...current, ...partial };
}

// Read

async function getSettings(bunch) {
  bunch = requireSetting(bunch);
  const stored = await storage("get", settingsKey(bunch));
  if (!stored) return seedDefaultSettings(bunch);
  return stored;
}

async function getSetting(key, bunch) {
  bunch = requireSetting(bunch, key);
  const settings = await getSettings(bunch);
  return settings[key];
}

//will fix up this entire function
async function getUserSettingsFromMessage(message) {
  if (message.key) {
    return getSetting(message.key, message.bunch);
  } else {
    return getSettings(message.bunch);
  }
}

async function getInfoDismissed() {
  const local = await getSettings();
  if (local.infoDismissed) return true;

  const stored = await syncStore("get", SETTINGS_KEY);
  if (stored == null) return false;

  return Boolean(stored.infoDismissed);
}

function dismissInfo() {
  return setSetting("infoDismissed", true);
}

// Write

async function setSettings(settings, bunch) {
  requireSetting(bunch);
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    throw new Error("Settings object is required");
  }
  if (!Object.keys(settings).length) {
    throw new Error("Settings object is empty");
  }
  await storage("set", settingsKey(bunch), settings);
}

async function setSetting(key, value, bunch) {
  //throw----------------
  if (value === undefined) throw new Error("Setting value is required");
  //--------------
  bunch = requireSetting(bunch, key);

  const current = await getSettings(bunch);
  const next = bunch === "main"
    ? normalizeSettings({ [key]: value }, current)
    : { ...current, [key]: value };
  await setSettings(next, bunch);
  return next;
}

//and this one
function setUserSettingFromMessage(message) {
  //review and fix myself once I focus on front end skip parts
  if (message.key === "skipParts") {
    return setSkipPartsSetting(message.value);
  } else if (message.key === "sortMode") {
    return setSortMode(message.value);
  } else {
    return setSetting(message.key, message.value, message.bunch);
  }
}

async function setSortMode(sortMode) {
  await setSetting("sortMode", sortMode);
  await clearShowCaches();
}

async function seedDefaultSettings(bunch) {
  const name = requireSetting(bunch);
  const defaults = defaultSettings()[name];
  await setSettings(defaults, name);
  return defaults;
}

async function restoreDefaultSettings() {
  const defaults = defaultSettings();
  for (const bunch of Object.keys(defaults)) {
    await setSettings(defaults[bunch], bunch);
  }
  return defaults;
}

async function removeSettings() {
  await storage("remove", settingsKeys());
}