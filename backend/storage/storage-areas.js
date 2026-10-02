// chrome.storage.local, session, and sync.
// storage() is the keyed front door. Keys live in storage-keys.js.
// Login/log-off snapshot packing still uses syncStore directly.
//
// toDo: "get" | "set" | "remove"
// get: string → that value; array → chrome's result object
// set: storage("set", key, val) or storage("set", { key: val, ... })


// Front door

async function storage(toDo, key, val) {
  if (toDo === "get") {
    requireStorageKey(key);
    if (Array.isArray(key)) return getByArea(key);
    return storeFor(areaForKey(key))("get", key);
  }
  if (toDo === "set") {
    return setByArea(asSetMap(key, val));
  }
  if (toDo === "remove") {
    requireStorageKey(key);
    const keys = Array.isArray(key) ? key : [key];
    return removeByArea(keys);
  }
  throw new Error("Storage action must be get, set, or remove");
}

// Get

async function getByArea(keys) {
  const grouped = groupKeys(keys);
  const result = {};
  for (const area of Object.keys(grouped)) {
    if (grouped[area].length < 1) continue;
    Object.assign(result, await storeFor(area)("get", grouped[area]));
  }
  return result;
}

// Set

async function setByArea(map) {
  const grouped = groupKeys(Object.keys(map));
  let syncResult = null;
  for (const area of Object.keys(grouped)) {
    if (grouped[area].length < 1) continue;
    const part = {};
    for (const key of grouped[area]) part[key] = map[key];
    const written = await storeFor(area)("set", part);
    if (area === "sync") syncResult = written;
  }
  return syncResult || true;
}

// Remove

async function removeByArea(keys) {
  const grouped = groupKeys(keys);
  let syncResult = null;
  for (const area of Object.keys(grouped)) {
    if (grouped[area].length < 1) continue;
    const removed = await storeFor(area)("remove", grouped[area]);
    if (area === "sync") syncResult = removed;
  }
  return syncResult || true;
}

// Local

async function localStore(toDo, key, val) {
  try {
    if (toDo === "get") {
      requireStorageKey(key);
      const result = await chrome.storage.local.get(key);
      appendDebugSession("local", storeDebugMessage(toDo, key, true));
      return unwrapGet(result, key);
    }
    if (toDo === "set") {
      await chrome.storage.local.set(asSetMap(key, val));
      appendDebugSession("local", storeDebugMessage(toDo, key, true));
      return true;
    }
    if (toDo === "remove") {
      requireStorageKey(key);
      await chrome.storage.local.remove(key);
      appendDebugSession("local", storeDebugMessage(toDo, key, true));
      return true;
    }
    throw new Error("Local storage action must be get, set, or remove");
  } catch (error) {
    appendDebugSession("local", `${toDo} ${describeStoreKeys(key)} error: ${error?.message || error}`);
    throw error;
  }
}

// Session

async function sessionStore(toDo, key, val) {
  try {
    if (toDo === "get") {
      requireStorageKey(key);
      const result = await chrome.storage.session.get(key);
      appendDebugSession("session", storeDebugMessage(toDo, key, true));
      return unwrapGet(result, key);
    }
    if (toDo === "set") {
      await chrome.storage.session.set(asSetMap(key, val));
      appendDebugSession("session", storeDebugMessage(toDo, key, true));
      return true;
    }
    if (toDo === "remove") {
      requireStorageKey(key);
      await chrome.storage.session.remove(key);
      appendDebugSession("session", storeDebugMessage(toDo, key, true));
      return true;
    }
    if (toDo === "clear") {
      await chrome.storage.session.clear();
      appendDebugSession("session", "clear");
      return true;
    }
    throw new Error("Session storage action must be get, set, remove, or clear");
  } catch (error) {
    appendDebugSession("session", `${toDo} ${describeStoreKeys(key)} error: ${error?.message || error}`);
    throw error;
  }
}

// Sync

async function syncStore(toDo, key, val) {
  if (toDo !== "get" && toDo !== "set" && toDo !== "remove") {
    throw new Error("Sync storage action must be get, set, or remove");
  }
  if (toDo === "get" || toDo === "remove") requireStorageKey(key);
  const payload = toDo === "set" ? asSetMap(key, val) : null;

  try {
    if (toDo === "get") {
      const result = await chrome.storage.sync.get(key);
      appendDebugSession("sync", storeDebugMessage(toDo, key, true));
      return unwrapGet(result, key);
    }
    if (toDo === "set") {
      await chrome.storage.sync.set(payload);
      appendDebugSession("sync", storeDebugMessage(toDo, key, true));
      return { ok: true };
    }
    await chrome.storage.sync.remove(key);
    appendDebugSession("sync", storeDebugMessage(toDo, key, true));
    return { ok: true };
  } catch (error) {
    const message = String(error?.message || error);
    const fail = {
      ok: false,
      reason: syncFailReason(message),
      error: message,
    };
    appendDebugSession("sync", storeDebugMessage(toDo, key, fail));
    if (toDo === "get") return Array.isArray(key) ? {} : null;
    return fail;
  }
}

// Helper functions

function syncFailReason(message) {
  if (message.includes("QUOTA_BYTES_PER_ITEM")) return "block";
  if (message.includes("MAX_ITEMS") || message.includes("QUOTA_BYTES")) return "store";
  return "sync-error";
}

function storeFor(area) {
  if (area === "local") return localStore;
  if (area === "session") return sessionStore;
  if (area === "sync") return syncStore;
  return;
}

function asSetMap(key, val) {
  if (val === undefined && key && typeof key === "object" && !Array.isArray(key)) {
    if (!Object.keys(key).length) throw new Error("Storage set map is empty");
    return key;
  }
  if (key == null || key === "") throw new Error("Storage key is required");
  if (typeof key === "object") throw new Error("Storage key must be a string");
  return { [key]: val };
}

function unwrapGet(result, key) {
  if (Array.isArray(key)) return result;
  const value = result[key];
  return value === undefined ? null : value;
}

function requireStorageKey(key) {
  if (key == null || key === "") throw new Error("Storage key is required");
  if (Array.isArray(key) && key.length < 1) throw new Error("Storage keys are required");
}
