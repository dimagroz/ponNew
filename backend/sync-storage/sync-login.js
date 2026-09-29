// Login: syncAtLogin still awaits pushSettingsToLocal then kicks syncUserData.
// Popup/unlock do not wait for syncAtLogin before showing UI.
//come back and review

async function pushSettingsToLocal() {
  const stored = await syncStore("get", settingsKeys());
  if (Object.keys(stored).length) await storage("set", stored);
}

async function syncAtLogin() {
  await pushSettingsToLocal();
  void syncUserData().then(() => remakeCache());
  return true;
}

async function syncUserData() {
  const meta = await syncStore("get", USER_DATA_META_KEY);
  if (!meta) return;

  const unpacked = await getSyncedData(meta, 2, 1);
  if (!unpacked) {
    void deleteSyncUserData();
    return false;
  }
  await applySyncedLinks(unpacked);
  //might need rebuild names and cats(will do caching at the end)
  //await rebuildIndexes(); //see what this does, doesnt even exist
  return true;
}

async function applySyncedLinks(links) {
  await clearAllLinks();
  const toSet = {};
  for (const link of links) {
    delete link.url;
    toSet[link.id] = link;
  }
  toSet[IDS_KEY] = Object.keys(toSet);
  await storage("set", toSet);
  return true;
}
