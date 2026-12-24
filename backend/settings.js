// Lasting toggles. Log-off copies every bunch to sync.
//---------------------------need to review this entire file----------------------------

function defaultSettings() {
  return {
    syncStorage: false,
    sortMode: "rating",
    pageFilter: {
      pageFilter: false,
      video: false,
      videoInfo: false,
      comments: false,
      searchBar: false,
      recommended: false,
    },
    videoContent: {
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
      updateRedirect: false,
      hideRemoved: false,
      fullscreen: false,
      prefillDescription: false,
    },
  };
}

// Checks

function requireSetting(bunch, name) {
  const defaults = defaultSettings()[bunch];
  if (defaults === undefined) throw new Error("Settings bunch is required");
  if (name != null && isSettingsGroup(defaults) && !(name in defaults)) throw new Error("Setting key is required");
}

function isSettingsGroup(value) {
  return value !== null && typeof value === "object";
}

// Read

async function getSettings(bunch = null) {
  const stored = await storage("get", SETTINGS_KEY);
  let settings;
  if (stored !== null) settings = stored;
  else settings = await seedDefaultSettings();
  if (bunch === null) {
    return settings;
  } else {
    requireSetting(bunch);
    return settings[bunch];
  }
}

async function getSetting(key, bunch) {
  requireSetting(bunch, key);
  const settings = await getSettings(bunch);
  return settings[key];
}

// Write

async function setSettings(settings, bunch) {
  requireSetting(bunch);
  const defaults = defaultSettings()[bunch];
  if (isSettingsGroup(defaults)) {
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
      throw new Error("Settings object is required");
    }
    if (!Object.keys(settings).length) {
      throw new Error("Settings object is empty");
    }
  }
  const stored = await getSettings();
  stored[bunch] = settings;
  await storage("set", SETTINGS_KEY, stored);
}

async function setSetting(key, value, bunch) {
  //throw----------------
  if (value === undefined) throw new Error("Setting value is required");
  //--------------
  requireSetting(bunch, key);

  const defaults = defaultSettings()[bunch];
  if (isSettingsGroup(defaults)) {
    const current = await getSettings(bunch);
    const next = { ...current, [key]: value };
    await setSettings(next, bunch);
    return next;
  } else {
    await setSettings(value, bunch);
    return value;
  }
}

async function setSortMode(sortMode) {
  if (sortMode !== "newest" && sortMode !== "rating") {
    throw new Error("Sort mode must be newest or rating");
  }
  await setSettings(sortMode, "sortMode");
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

// The Settings page and the old Settings page still send SET_USER_SETTING.
function setUserSettingFromMessage(message) {
  if (message.key === "sortMode") {
    return setSortMode(message.value);
  } else {
    return setSetting(message.key, message.value, message.bunch);
  }
}

// The old Settings page still sends GET_USER_SETTINGS.
async function getUserSettingsFromMessage(message) {
  if (message.key) {
    return getSetting(message.key, message.bunch);
  } else {
    return getSettings(message.bunch);
  }
}