//this file will deal with everything with back end password.
//fine for now
//finish up password when add in the message to front end that password removed
//makes sure to then set local to what ever sync is

const PASSWORD_KEY = "password";

//can avoid these with better structure
let localPasswordOnly = false;
let isSyncPassword = false;
//-------------------------------

async function hasPassword() {
  if (await localStore("get", PASSWORD_KEY)) return true;
  return Boolean(await syncStore("get", PASSWORD_KEY));
}

async function setPassword(password) {
  requirePassword(password);
  const hash = hashPassword(password);
  await localStore("set", PASSWORD_KEY, hash);
  await syncStore("set", PASSWORD_KEY, hash);
  return true;
}

async function removePassword() {
  await localStore("remove", PASSWORD_KEY);
  await syncStore("remove", PASSWORD_KEY);
  return true;
}

async function stagePasswordUnlock() {
  const hash = await getPasswordSyncFirst();
  if (!hash) return false;
  await setActionPopupPassword();
  await setUnlockHash(hash);
  return true;
}

async function tryUnlockWithPassword(password) {
  requirePassword(password);
  let hash = await getUnlockHash();
  if (!hash) hash = await getPasswordSyncFirst();
  if (!hash || !comparePassword(password, hash)) return false;
  await setUnlockHash(hash);
  //await clearUnlockHash();
  return true;
}

async function setActionPopupFromPassword() {
  if (await hasPassword()) await setActionPopupPassword();
  else await setActionPopupMain();
}

async function setActionPopupMain() { 
  const { popup } = await chrome.action.getPopup({}); 
  if (popup !== "main-popup/main.html") { 
    await chrome.action.setPopup({ popup: "main-popup/main.html" }); 
  } 
}

async function setActionPopupPassword() { 
  const { popup } = await chrome.action.getPopup({}); 
  if (popup !== "password-popup/password.html") { 
    await chrome.action.setPopup({ popup: "password-popup/password.html"}); 
  } 
}

async function clearUnlockHash() {
  await storage("remove", UNLOCK_HASH_KEY);
}

// Helper functions

async function getPasswordSyncFirst() {
  const fromSync = await syncStore("get", PASSWORD_KEY);
  if (fromSync) {
    isSyncPassword = true; //safety
    localPasswordOnly = false; //just safty if something else changes
    return fromSync;
  }

  isSyncPassword = false; //safety
  const fromLocal = await localStore("get", PASSWORD_KEY);
  localPasswordOnly = Boolean(fromLocal);
  return fromLocal;
}

async function removeLocalOnlyPassword() {
  //if (!localPasswordOnly) {
  //  const fromSync = await syncStore("get", PASSWORD_KEY);
  //  const fromLocal = fromSync ? null : await localStore("get", PASSWORD_KEY);
  //  localPasswordOnly = Boolean(fromLocal);
  //}
  if (!localPasswordOnly) return;
  localPasswordOnly = false;
  await warnPasswordRemoved();
}

async function setLocalfromSyncPassword() {
  if (!isSyncPassword) return;
  isSyncPassword = false; //safty
  const hash = await getUnlockHash();
  if (!hash) return; //safty
  await localStore("set", PASSWORD_KEY, hash);
}

async function getUnlockHash() {
  return storage("get", UNLOCK_HASH_KEY);
}

async function setUnlockHash(hash) {
  await storage("set", UNLOCK_HASH_KEY, hash);
}

function requirePassword(password) {
  if (typeof password !== "string" || !password) {
    throw new Error("Password is required");
  }
}

function hashPassword(password) {
  requirePassword(password);
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    hash = (hash << 5) - hash + password.charCodeAt(i);
    hash = hash & hash;
  }
  return String(hash);
}

function comparePassword(password, storedHash) {
  requirePassword(password);
  return hashPassword(password) === storedHash;
}
