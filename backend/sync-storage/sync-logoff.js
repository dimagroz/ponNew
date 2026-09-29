// Log-off: syncAtLogoff is the sync snapshot only. Session clear is onLogOff.

async function syncAtLogoff() {
  const settingsResult = await pushSettingsToSync();

  const settings = await getSettings();
  if (settings.syncStorage) {
    const packed = await packUserData();
    //if (!packed.ok) {
    //  return { ok: true, settings: settingsResult, userData: packed }; //look at this return stmt
    //}
    const userDataResult = await writePackedUserData(packed); //rename function
    return { ok: true, settings: settingsResult, userData: userDataResult };
  }

  //if sync storage off
  const meta = await syncStore("get", USER_DATA_META_KEY);
  if (!meta) {
    return { ok: true, settings: settingsResult, userData: { ok: true } }; //meta always goes to sync store
  }

  //clears sync data if it is there and sync is off.
  const cleared = await deleteSyncUserData(); //delets user data if there is user data
  return { ok: true, settings: settingsResult, userData: cleared };
}

async function pushSettingsToSync() {
  const stored = await storage("get", settingsKeys());
  if (Object.keys(stored).length) return syncStore("set", stored);
  return { ok: true };
}