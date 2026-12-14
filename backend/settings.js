// Lasting toggles. Log-off copies every bunch to sync.
//---------------------------need to review this entire file----------------------------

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
  const stored = await storedSettings();
  return stored[bunch];
}

async function storedSettings() {
  const stored = await storage("get", SETTINGS_KEY);
  
  
  if (stored !== null && hasBunches(stored)) return stored;
  else return seedDefaultSettings();
}


//look at this function and replace it
function hasBunches(stored) {
  const bunches = Object.keys(defaultSettings());
  let ready = true;
  for (let index = 0; index < bunches.length; index++) {
    if (stored[bunches[index]] == null) ready = false;
  }
  return ready;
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
  return storedSettings();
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
  const stored = await storedSettings();
  stored[bunch] = settings;
  await storage("set", SETTINGS_KEY, stored);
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

async function seedDefaultSettings() {
  const defaults = defaultSettings();
  await storage("set", SETTINGS_KEY, defaults);
  return defaults;
}

async function restoreDefaultSettings() {
  return seedDefaultSettings();
}

async function removeSettings() {
  await storage("remove", SETTINGS_KEY);
}