// SYNC push — settings first, then packed link objects.
// Stringify links → hash that string only (not settings) → split into data_0, data_1, …
// at SYNC_BLOCK_BUDGET (" and \\ count as 2). Meta, live blocks, and leftover blocks (null) go in one set.


// Pack

async function packUserData() {
  const fullString = await serializeUserData();
  const checksum = hash64(fullString);
  const blocks = splitIntoBlocks(fullString);
  const blockCount = Object.keys(blocks).length;
  if (blockCount > SYNC_MAX_BLOCKS) {
    return { ok: false, reason: "store", blockCount, limit: SYNC_MAX_BLOCKS };
  }
  return {
    
    blocks,
    checksum,
    blockCount
    //ok: true,
    //characterCount: fullString.length,
  };
}

// Write

async function writePackedUserData(packed) {
  const written = await syncStore("set", {
    [USER_DATA_META_KEY]: {
      checksum: packed.checksum,
      //characterCount: packed.characterCount,
      blockCount: packed.blockCount,
    },
    ...packed.blocks,
    ...nullBlocks(packed.blockCount),
  });
  if (!written.ok) return written;
  return { ok: true };
}

async function deleteSyncUserData() {
  return syncStore("set", {
    [USER_DATA_META_KEY]: null,
    ...nullBlocks(0),
  });
}

// Helper functions

async function serializeUserData() {
  const ids = await getIds();
  const links = await readLinks(ids);
  return JSON.stringify(
    links.map((row) => {
      const next = { ...row };
      delete next.url;
      delete next.link;
      return next;
    })
  );
}

function splitIntoBlocks(fullString) {
  //throw-------
  if (typeof fullString !== "string") {
    throw new Error("Full string is required");
  }
  //--------------

  const blocks = {};
  let blockIndex = 0;
  let blockStart = 0;
  let blockSize = 0;

  for (let i = 0; i < fullString.length; i++) {
    const char = fullString[i];
    const charSize = char === '"' || char === "\\" ? 2 : 1;

    if (blockSize + charSize > SYNC_BLOCK_BUDGET && i > blockStart) {
      blocks[DATA_KEY_PREFIX + blockIndex] = fullString.slice(blockStart, i);

      blockIndex++;
      blockStart = i;
      blockSize = 0;
    }

    blockSize += charSize;
  }

  if (blockStart < fullString.length || blockIndex === 0) {
    blocks[DATA_KEY_PREFIX + blockIndex] = fullString.slice(blockStart);
  }

  return blocks
}

function nullBlocks(blockCount) {
  const map = {};
  for (const key of leftoverDataKeys(blockCount)) map[key] = null;
  return map;
}

function leftoverDataKeys(blockCount) {
  //not every effiecent but works
  return makeDataKeys(SYNC_MAX_BLOCKS).slice(blockCount);
}
