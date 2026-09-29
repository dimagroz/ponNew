// Stored link objects and the ids order list.


async function getIds() {
  return (await storage("get", IDS_KEY)) || [];
}

async function readLinks(ids) {
  //throw---------
  if (ids == null) throw new Error("Link ids are required");
  //----------
  if (ids.length < 1) return [];
  const stored = await storage("get", ids);
  return ids.map((id) => stored[id]).filter((value) => value != null);
}

async function getLinkByUrl(url) {
  //throw---------
  if (url == null || url === "") throw new Error("Url is required");
  //-------
  const id = makeIDfromURL(url);
  if (!id) return null;
  const links = await readLinks([id]);
  return links[0] || null;
}

async function isUrlAdded(url) {
  return Boolean(await getLinkByUrl(url));
}
