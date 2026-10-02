// Log-off: syncAtLogoff is the sync snapshot only. Session clear is onLogOff.

async function syncAtLogoff() {
  const result = await syncSnapshot();
  // await writeTestSyncPassword();
  // await writeTestSyncWarning();
  return result;
}

// Testing. Removes only the sync password.
// async function writeTestSyncPassword() {
//   await syncStore("remove", PASSWORD_KEY);
// }

// Testing. Stores a blockQ warning.
// async function writeTestSyncWarning() {
//   await setSyncWarning(BLOCK_QUOTA_WARNING);
// }

async function syncSnapshot() {
  const settingsResult = await pushSettingsToSync();
  await stopIfQuota(settingsResult);

  const settings = await getSettings();
  if (settings.syncStorage) {
    const packed = await packUserData();
    if (packed.ok === false) {
      await stopIfQuota(packed);
      return { ok: true, settings: settingsResult, userData: packed };
    }
    const userDataResult = await writePackedUserData(packed);
    await stopIfQuota(userDataResult);
    return { ok: true, settings: settingsResult, userData: userDataResult };
  }

  //if sync storage off
  const meta = await syncStore("get", USER_DATA_META_KEY);
  if (!meta) {
    return { ok: true, settings: settingsResult, userData: { ok: true } }; //meta always goes to sync store
  }

  //clears sync data if it is there and sync is off.
  const cleared = await deleteSyncUserData();
  await stopIfQuota(cleared);
  return { ok: true, settings: settingsResult, userData: cleared };
}

async function stopIfQuota(result) {
  const code = quotaWarning(result);
  if (!code) return;
  await setSetting("syncStorage", false);
  await setSyncWarning(code);
}

function quotaWarning(result) {
  if (!result || result.ok !== false) return null;
  if (result.reason === "block") return BLOCK_QUOTA_WARNING;
  if (result.reason === "store") return STORE_QUOTA_WARNING;
  return null;
}

async function pushSettingsToSync() {
  const stored = await storage("get", settingsKeys());
  if (Object.keys(stored).length) return syncStore("set", stored);
  return { ok: true };
}