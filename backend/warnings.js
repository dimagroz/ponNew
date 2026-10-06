// Warnings live under the warnings key.
// Quota warnings stay one at a time. passwordRemove can sit with them.
// Login copies the list into the session and deletes the sync copy.
// Home shows every warning in one box.


const BLOCK_QUOTA_WARNING = "blockQ";
const STORE_QUOTA_WARNING = "storeQ";
const PASSWORD_REMOVE_WARNING = "passwordRemove";
const OPEN_LOGON_WARNING = "openLogon";

const WARNING_LINES = {
  [BLOCK_QUOTA_WARNING]: [
    "Sync is turned off.",
    "\tA sync block was too big to save.",
  ],
  [STORE_QUOTA_WARNING]: [
    "Sync is turned off.",
    "\tToo many sync blocks, or sync storage is full. Data was not saved to sync.",
  ],
  [PASSWORD_REMOVE_WARNING]: [
    "Password removed.",
    "\tNo password was found in sync.",
  ],
  [OPEN_LOGON_WARNING]: [
    "Log off did not finish.",
    "\tLocal links were kept when synced data was applied.",
  ],
};

async function warnOpenLogon() {
  const codes = warningCodes(await storage("get", WARNINGS_KEY));
  if (codes.includes(OPEN_LOGON_WARNING)) return;
  codes.push(OPEN_LOGON_WARNING);
  await storage("set", WARNINGS_KEY, codes);
}

async function warnPasswordRemoved() {
  await addWarning(PASSWORD_REMOVE_WARNING);
  await localStore("remove", PASSWORD_KEY);
}

async function setSyncWarning(code) {
  if (!WARNING_LINES[code]) throw new Error("Warning code is required");
  return addWarning(code);
}

async function takeSyncWarning(warning) {
  if (warning == null) return;
  const codes = warningCodes(warning);
  if (codes.length) await storage("set", WARNINGS_KEY, codes);
  await syncStore("remove", WARNINGS_KEY);
}

async function getErrors() {
  const groups = warningCodes(await storage("get", WARNINGS_KEY)).map((code) => WARNING_LINES[code]);
  if (!groups.length) return null;

  return { count: groups.length, lines: groups.flat() };
}

//unused
function numberWarningLines(groups) {
  const lines = [];
  groups.forEach((group, index) => {
    group.forEach((line, lineIndex) => {
      lines.push(lineIndex === 0 ? `${index + 1}. ${line}` : line);
    });
  });
  return lines;
}

async function addWarning(code) {
  const codes = warningCodes(await syncStore("get", WARNINGS_KEY)).filter((item) => {
    if (item === code) return false;
    return !(isQuotaWarning(code) && isQuotaWarning(item));
  });
  codes.push(code);
  return syncStore("set", WARNINGS_KEY, codes);
}

function warningCodes(value) {
  if (value == null) return [];
  const list = Array.isArray(value) ? value : [value];
  return list.filter((code) => typeof code === "string" && WARNING_LINES[code]);
}

function isQuotaWarning(code) {
  return code === BLOCK_QUOTA_WARNING || code === STORE_QUOTA_WARNING;
}

async function clearErrors() {
  await storage("remove", WARNINGS_KEY);
  return true;
}
