// Which chrome.storage area each key uses.
// Link objects (packed URL keys) are not listed; they go to local.
//
// chrome.storage.local    lasting on this machine
//   → also pushed to sync on log-off:  link objects, ids, settings
//   → this machine only, never sync:   editing, addNewDraft, window ids, logonTime
// chrome.storage.session  logged-on temp; gone on log-off / disable / Chrome restart
//   names, categories, showAll, chooseLinks, cacheHit, scrollPos, saveState, loggedOn, unlockHash, warnings
//   warnings is a list of warning codes until login copies it here and deletes the sync copy
// chrome.storage.sync     snapshot on login / log-off
//   password is read/written with localStore / syncStore, not storage()
//   lastSyncTime is the datetime of the last link snapshot while sync is on


// Local keys

const IDS_KEY = "ids";
const SETTINGS_SYNC_STORAGE_KEY = "settingsSyncStorage";
const SETTINGS_SORT_MODE_KEY = "settingsSortMode";
const SETTINGS_PAGE_FILTER_KEY = "settingsPageFilter";
const SETTINGS_VIDEO_CONTENT_KEY = "settingsVideoContent";
const SETTINGS_LOGOFF_KEY = "settingsLogoff";
const SETTINGS_AUTOMATIC_KEY = "settingsAutomatic";
const ADD_NEW_DRAFT_KEY = "addNewDraft";
const EDITING_KEY = "editing";
const PRIVATE_WINDOW_KEY = "privateWindowId";
const LOGON_TIME_KEY = "logonTime";

const LOCAL_KEYS = [
  IDS_KEY,
  SETTINGS_SYNC_STORAGE_KEY,
  SETTINGS_SORT_MODE_KEY,
  SETTINGS_PAGE_FILTER_KEY,
  SETTINGS_VIDEO_CONTENT_KEY,
  SETTINGS_LOGOFF_KEY,
  SETTINGS_AUTOMATIC_KEY,
  ADD_NEW_DRAFT_KEY,
  EDITING_KEY,
  PRIVATE_WINDOW_KEY,
  LOGON_TIME_KEY,
];

// Session keys

const NAMES_KEY = "names";
const CATEGORIES_KEY = "categories";
const SHOW_ALL_KEY = "showAll";
const CHOOSE_LINKS_KEY = "chooseLinks";
const CACHE_HIT_KEY = "cacheHit";
const SCROLL_POS_KEY = "scrollPos";
const SAVE_STATE_KEY = "saveState";
const LOGGED_ON_KEY = "loggedOn";
const UNLOCK_HASH_KEY = "unlockHash";
const WARNINGS_KEY = "warnings";

const SESSION_KEYS = [
  NAMES_KEY,
  CATEGORIES_KEY,
  SHOW_ALL_KEY,
  CHOOSE_LINKS_KEY,
  CACHE_HIT_KEY,
  SCROLL_POS_KEY,
  SAVE_STATE_KEY,
  LOGGED_ON_KEY,
  UNLOCK_HASH_KEY,
  WARNINGS_KEY,
];

// Sync keys

const LAST_SYNC_TIME_KEY = "lastSyncTime";

const SYNC_KEYS = [
  LAST_SYNC_TIME_KEY,
];

const AREA_BY_KEY = {
  ...Object.fromEntries(LOCAL_KEYS.map((key) => [key, "local"])),
  ...Object.fromEntries(SESSION_KEYS.map((key) => [key, "session"])),
  ...Object.fromEntries(SYNC_KEYS.map((key) => [key, "sync"])),
};

// Helper functions

function areaForKey(key) {
  return AREA_BY_KEY[key] || "local";
}

function groupKeys(keys) {
  const grouped = { local: [], session: [], sync: [] };
  for (const key of keys) grouped[areaForKey(key)].push(key);
  return grouped;
}
