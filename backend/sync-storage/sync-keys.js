// Sync snapshot keys, block size, and checksum.
// Present = a user-data snapshot is on sync. Missing = none.


const USER_DATA_META_KEY = "userDataMeta";
const DATA_KEY_PREFIX = "data_";
const SYNC_BLOCK_BUDGET =
  chrome.storage.sync.QUOTA_BYTES_PER_ITEM - (DATA_KEY_PREFIX + "00").length - 2; //8192 minus data_00 minus wrapping quotes
const SYNC_MAX_BLOCKS = Math.ceil(chrome.storage.sync.QUOTA_BYTES / SYNC_BLOCK_BUDGET); //102400


function hash64(str) {
  //throw--------------
  if (typeof str !== "string") throw new Error("Hash string is required");
  //--------------
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 16777619);
    h2 = Math.imul(h2 ^ (code + i), 2246822519);
  }
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
}

function makeDataKeys(blockCount) {
  //throw--------------
  if (!Number.isInteger(blockCount) || blockCount < 0) {
    throw new Error("Block count must be a non-negative integer");
  }
  //--------------
  const keys = [];
  for (let index = 0; index < blockCount; index++) {
    keys.push(DATA_KEY_PREFIX + index);
  }
  return keys;
}
