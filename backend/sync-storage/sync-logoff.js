// Log-off: syncAtLogoff is the sync snapshot only. Session clear is onLogOff.

async function syncAtLogoff() {
  // await writeTestSyncPassword();
  // await writeTestSyncWarning();
  if (await lastSyncAfterLogon()) return false;

  
  const settings = await getSettings(); //gets limited settings
  pushSettingsToSync();
  if (settings.syncStorage) {
    const packed = await packUserData();
    if (await stopIfQuota(packed)) return false;
    const userDataFailed = await stopIfQuota(await writePackedUserData(packed));
    if (!userDataFailed) await finishSyncTimes(settings);
    return !userDataFailed;
  }

  //if sync storage off
  const meta = await syncStore("get", USER_DATA_META_KEY);
  if (!meta) {
    await finishSyncTimes(settings);
    return true;
  }

  //clears sync data if it is there and sync is off.
  await deleteSyncUserData();
  await finishSyncTimes(settings);
  return true;
}

async function lastSyncAfterLogon() {
  const logonTime = await storage("get", LOGON_TIME_KEY);
  const lastSync = await storage("get", LAST_SYNC_TIME_KEY);
  return Boolean(logonTime) && isTimeAfter(lastSync, logonTime);
}

// Testing. Removes only the sync password.
// async function writeTestSyncPassword() {
//   await syncStore("remove", PASSWORD_KEY);
// }

// Testing. Stores a blockQ warning.
// async function writeTestSyncWarning() {
//   await setSyncWarning(BLOCK_QUOTA_WARNING);
// }

async function finishSyncTimes(settings) {
  //const settings = await getSettings();
  const logonTime = await storage("get", LOGON_TIME_KEY);
  const lastSync = await storage("get", LAST_SYNC_TIME_KEY);
  let written = true;

  if (!settings.syncStorage) {
    if (lastSync != null && isTimeAfter(logonTime, lastSync)) {
      written = await storage("set", LAST_SYNC_TIME_KEY, null);
    }
  } else if (await hasSyncUserData()) {
    written = await storage("set", LAST_SYNC_TIME_KEY, new Date().toISOString());
  } else {
    written = await storage("set", LAST_SYNC_TIME_KEY, null);
  }

  if (written && written.reason) return;
  await storage("set", LOGON_TIME_KEY, null);
}

async function hasSyncUserData() {
  const meta = await syncStore("get", USER_DATA_META_KEY);
  return Boolean(meta && meta.blockCount);
}

function isTimeAfter(later, earlier) {
  if (later == null || earlier == null) return false;
  return String(later) > String(earlier);
}

async function stopIfQuota(result) {
  const code = quotaWarning(result);
  if (!code) return false;
  await setSetting("syncStorage", false);//stops sync from being on
  await setSyncWarning(code);
  return true;
}

function quotaWarning(result) {
  const reason = result.reason;
  if (reason === "block") return BLOCK_QUOTA_WARNING;
  if (reason === "store") return STORE_QUOTA_WARNING;
  return null;
}

async function pushSettingsToSync(settingsKeys) {
  const stored = await storage("get", settingsKeys());
  if (Object.keys(stored).length) await syncStore("set", stored); //review
  return true
}