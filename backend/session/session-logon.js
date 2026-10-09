// Log on (session side only. Sync pull stays in sync-login.js.)
// Password check / popup stay in password.js.


// Get

async function isLoggedOn() {
  return await storage("get", LOGGED_ON_KEY);
}

// Start

async function startPopupSession() {
  if (await isLoggedOn()) {
    return true;
  } else if (await stagePasswordUnlock()) {
    return false;
  } else {
    await startSession();
    return true;
  }
}

async function unlockSession(password) {
  if (!(await tryUnlockWithPassword(password))) return false;
  await startSession();
  return true;
}

async function startSession() {
  await storage("set", LOGGED_ON_KEY, true);
  await setLocalfromSyncPassword();
  await removeLocalOnlyPassword();
  await syncAtLogin();
  await setActionPopupMain();
  
}