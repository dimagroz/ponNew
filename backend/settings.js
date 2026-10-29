// Lasting toggles. Log-off copies every bunch to sync.
//---------------------------need to review this entire file----------------------------

const SETTINGS_BUNCHES = {
  syncStorage: SETTINGS_SYNC_STORAGE_KEY,
  sortMode: SETTINGS_SORT_MODE_KEY,
  pageFilter: SETTINGS_PAGE_FILTER_KEY,
  videoContent: SETTINGS_VIDEO_CONTENT_KEY,
  logoff: SETTINGS_LOGOFF_KEY,
  automatic: SETTINGS_AUTOMATIC_KEY,
};

function defaultSettings() {
  return {
    syncStorage: {
      syncStorage: false,
    },
    sortMode: {
      sortMode: "rating",
    },
    pageFilter: {
      pageFilter: false,
      video: false,
      videoInfo: false,
      comments: false,
      searchBar: false,
      recommended: false,
    },
    videoContent: {
      prefillDescription: false,
      timeSkips: false,
    },
    logoff: {
      closingWindow: false,
      closeOnX: false,
      pressing: false,
      browserSleep: false,
      closePrivate: false,
      oneWindow: true,
      saveOpenTabs: false,
    },
    automatic: {
      autoPrivate: false,
      hideRemoved: false,
      updateRedirect: false,
      fullscreen: false,
    },
  };
}

// Checks

function requireSetting(bunch, name) {
  const group = bunch;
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
  if ("sortMode" in partial && partial.sortMode !== "newest" && partial.sortMode !== "rating") {
    throw new Error("Sort mode must be newest or rating");
  }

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

async function getAllSettings() {
  const all = {};
  for (const bunch of Object.keys(defaultSettings())) {
    all[bunch] = await getSettings(bunch);
  }
  return all;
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
  const next = bunch === "sortMode"
    ? normalizeSettings({ [key]: value }, current)
    : { ...current, [key]: value };
  await setSettings(next, bunch);
  return next;
}

//and this one
function setUserSettingFromMessage(message) {
  if (message.key === "sortMode") {
    return setSortMode(message.value);
  } else {
    return setSetting(message.key, message.value, message.bunch);
  }
}

async function setSortMode(sortMode) {
  await setSetting("sortMode", sortMode, "sortMode");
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