// Debug log of storage get/set/remove. Not used for real reads or writes.


// Append

function appendDebugSession(area, message) {
  /**
  const entry = { local: "", session: "", sync: "" };
  entry[area] = message || "";
  debugSessionsWrite = debugSessionsWrite.then(() => persistDebugSession(entry), () => persistDebugSession(entry));
  **/
}

// Read

async function readDebugSessions() {
  /**
  await debugSessionsWrite;
  const stored = await chrome.storage.local.get(DEBUG_SESSIONS_KEY);
  return Array.isArray(stored[DEBUG_SESSIONS_KEY]) ? stored[DEBUG_SESSIONS_KEY] : [];
  **/
}

// Clear

async function clearDebugSessions() {
  /**
  await debugSessionsWrite;
  await chrome.storage.local.remove(DEBUG_SESSIONS_KEY);
  **/
}

// Helper functions

//const DEBUG_SESSIONS_KEY = "debugSessions";
//const DEBUG_SESSIONS_MAX = 2000;

//let debugSessionsWrite = Promise.resolve();

function describeStoreKeys(key) {
/**
  if (key == null) return "*";
  if (Array.isArray(key)) return key.join(",") || "*";
  if (typeof key === "object") return Object.keys(key).join(",") || "*";
  return String(key);
**/
}

function storeDebugMessage(toDo, key, result) {
  /**
  const keys = describeStoreKeys(key);
  if (result && typeof result === "object" && result.ok === false) {
    const extra = [result.reason, result.error].filter(Boolean).join(" ");
    return `${toDo} ${keys} error: ${extra}`.trim();
  }
  return `${toDo} ${keys}`;
  **/
}

async function persistDebugSession(entry) {
  /**
  const stored = await chrome.storage.local.get(DEBUG_SESSIONS_KEY);
  const list = Array.isArray(stored[DEBUG_SESSIONS_KEY]) ? stored[DEBUG_SESSIONS_KEY] : [];
  list.push(entry);
  if (list.length > DEBUG_SESSIONS_MAX) list.splice(0, list.length - DEBUG_SESSIONS_MAX);
  await chrome.storage.local.set({ [DEBUG_SESSIONS_KEY]: list });
  **/
}
