// Skip UI on the page. Seeker ranges live on the link.

//will work on this once I work on content scripts
async function getSkipPageState(url) {
  const settings = await getSettings();
  const skipParts = settings.skipParts; //why cast as booleans
  const link = await getLinkByUrl(url);

  return {
    skipParts,
    editSkips: false,
    saved: Boolean(link),
    seeker: Array.isArray(link?.seeker) ? link.seeker : [],
  };
}

// Set

async function saveSeekerAndNotify(url, seeker) {
  await updateSeeker(url, seeker);
  broadcastSkipState();
}

async function updateSeeker(url, seeker) {
  //throw--------------
  if (url == null || url === "") throw new Error("Url is required");
  if (!Array.isArray(seeker)) throw new Error("Seeker is required");
  //--------------
  const id = makeIDfromURL(url);
  if (!id) return;

  const form = await storage("get", id);
  if (!form) return;
  form.seeker = seeker;
  if (form.seeker.length === 0) delete form.seeker; //deleting seeker for now
  dropEmptySeeker(form);
  await storage("set", id, form);
}

async function setSeekerFromMessage(message, sender) {
  return saveSeekerAndNotify(message.url || pageUrlFromSender(sender), message.seeker);
}

async function setSkipPartsSetting(value) {
  await setSetting("skipParts", value);
  broadcastSkipState();
}

async function setEditSkips() {
  broadcastSkipState();
}

function broadcastSkipState() {
  notifyContentScripts({ type: SKIP_STATE_CHANGED });
}

// Helper functions

function pageUrlFromSender(sender) {
  return sender?.url || sender?.tab?.url || "";
}
