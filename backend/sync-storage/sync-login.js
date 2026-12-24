// Login: a leftover logon time skips the settings pull, then syncUserData runs.
// Popup/unlock do not wait for syncAtLogin before showing UI.
//come back and review

async function pushSettingsToLocal() {
  const stored = await syncStore("get", [SETTINGS_KEY, WARNINGS_KEY]);
  const warning = Object.prototype.hasOwnProperty.call(stored, WARNINGS_KEY) ? stored[WARNINGS_KEY] : null;
  delete stored[WARNINGS_KEY];
  if (Object.keys(stored).length) await storage("set", stored);
  await takeSyncWarning(warning);
}

async function syncAtLogin() {
  const openLogon = Boolean(await storage("get", LOGON_TIME_KEY));
  // Only set the sync warning when sync is on.
  if (openLogon && await getSettings("syncStorage")) void warnOpenLogon();
  else await pushSettingsToLocal();
  await storage("set", LOGON_TIME_KEY, new Date().toISOString());
  void syncUserData(openLogon).then(() => remakeCache());
  return true;
}

async function syncUserData(keepLocal) {
  const meta = await syncStore("get", USER_DATA_META_KEY);
  if (!meta) return;

  const unpacked = await getSyncedData(meta, 2, 1);
  if (!unpacked) {
    void deleteSyncUserData();
    return false;
  }
  await applySyncedLinks(unpacked, keepLocal);
  //might need rebuild names and cats(will do caching at the end)
  //await rebuildIndexes(); //see what this does, doesnt even exist
  return true;
}

async function applySyncedLinks(links, keepLocal) {
  const toSet = {};
  for (const link of links) {
    toSet[link.id] = link;
  }

  if (keepLocal) {
    toSet[IDS_KEY] = await mergeSyncedIds(toSet);
  } 
  else {
    await clearAllLinks();
    toSet[IDS_KEY] = Object.keys(toSet);
  }

  await storage("set", toSet);
  return true;
}

async function mergeSyncedIds(toSet) {
  const ids = await getIds();
  for (const id of Object.keys(toSet)) {
    if (!ids.includes(id)) ids.push(id);
  }
  return ids;
}
