// SYNC pull
// getSyncedData → getSyncUserData → checksum; invalid data → deleteSyncUserData in the background
// (sets meta and leftover data_* to null in one write)


// Pull

async function getSyncedData(meta, tries, seconds) {
  //throw--------------
  if (meta == null) throw new Error("User data meta is required");
  if (!Number.isInteger(tries) || tries < 1) {
    throw new Error("Tries must be a positive integer");
  }
  if (typeof seconds !== "number" || seconds < 0) {
    throw new Error("Retry delay must be a non-negative number");
  }
  //--------------
  for (let attempt = 0; attempt < tries; attempt++) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    }

    const userData = await getSyncUserData(meta);
    if (!userData) {
      continue;
    }

    if (hash64(userData) === meta.checksum) return JSON.parse(userData);
  }

  return null;
}

async function getSyncUserData(meta) {
  //throw--------------
  if (meta == null || typeof meta !== "object" || Array.isArray(meta)) {
    throw new Error("User data meta must be an object");
  }
  if (!Number.isInteger(meta.blockCount) || meta.blockCount < 0) {
    throw new Error("Block count must be a non-negative integer");
  }
  //--------------
  if (!meta.blockCount) return null;

  const stored = await syncStore("get", makeDataKeys(meta.blockCount));
  return joinBlocks(stored, meta.blockCount);
}

// Helper functions

function joinBlocks(stored, blockCount) {
  //throw--------------
  if (typeof stored !== "object" || Array.isArray(stored) || stored == null) {
    throw new Error("Sync blocks must be an object");
  }
  if (!Number.isInteger(blockCount) || blockCount < 0) {
    throw new Error("Block count must be a non-negative integer");
  }
  //--------------

  let fullString = "";
  for (let index = 0; index < blockCount; index++) {
    const chunk = stored[DATA_KEY_PREFIX + index];
    if (chunk == null) return null;
    fullString += chunk;
  }
  return fullString;
}
