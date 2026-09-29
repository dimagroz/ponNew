// Turn a URL into a stored id, and a stored id back into a URL.
// Site table is URL_SITES from url-sites.js.
// will look over if problems


const HTTPS_PREFIX = "https://";
const HTTP_PREFIX = "http://";
const PACKED_PREFIX = "_";
const NO_HTTP_MARK = "~";

function stripUrl(url) {
  url = String(url ?? "").trim();
  if (!url) return "";
  if (url.slice(0, HTTPS_PREFIX.length).toLowerCase() === HTTPS_PREFIX) url = url.slice(HTTPS_PREFIX.length);
  else if (url.slice(0, 7).toLowerCase() === "http://") url = url.slice(7);
  if (url.slice(0, 4).toLowerCase() === "www.") url = url.slice(4);
  if (url.includes("#")) url = url.substring(0, url.indexOf("#"));
  if (url.includes("&")) url = url.substring(0, url.indexOf("&"));
  return url;
}

function makeIDfromURL(url) {
  url = String(url ?? "").trim();
  if (!url) return "";
  if (isPackedId(url)) return url;

  let noHttp = url.charAt(0) === NO_HTTP_MARK;
  if (noHttp) url = url.slice(1);
  else noHttp = hasOtherScheme(url);

  const path = stripUrl(url);
  if (!path) return "";
  return idFromPath(path, noHttp);
}

function makeURLfromID(id) {
  id = String(id ?? "").trim();
  if (!id) return "";
  const packed = makeIDfromURL(id);
  const path = pathFromId(packed);
  if (!path) return "";
  if (hasNoHttpMark(packed)) return path;
  return HTTPS_PREFIX + path;
}

function compareURLtoID(url, id) {
  const made = makeIDfromURL(url);
  return Boolean(made) && made === id;
}

function compareURLtoURL(left, right) {
  const a = makeIDfromURL(left);
  const b = makeIDfromURL(right);
  return Boolean(a) && a === b;
}

function isPackedId(url) {
  const space = url.indexOf(" ");
  if (space < 2 || url.charAt(0) !== PACKED_PREFIX) return false;
  return Boolean(URL_SITES[siteKeyFromId(url)]?.name);
}

function siteKeyFromId(id) {
  const space = id.indexOf(" ");
  let key = id.slice(1, space);
  if (key.charAt(0) === NO_HTTP_MARK) key = key.slice(1);
  return key;
}

// Helpers-----------------------------

function idFromPath(path, noHttp) {
  const mark = noHttp ? NO_HTTP_MARK : "";
  const site = matchUrlSite(path);
  if (!site) return mark + path;
  const rest = cutAt(path.slice(site.name.length), site.stopAt) + (site.suffix || "");
  return PACKED_PREFIX + mark + site.key + " " + rest;
}

function pathFromId(id) {
  if (isPackedId(id)) {
    const site = URL_SITES[siteKeyFromId(id)];
    return site.name + id.slice(id.indexOf(" ") + 1);
  }
  if (id.charAt(0) === NO_HTTP_MARK) return id.slice(1);
  return stripUrl(id);
}

function hasNoHttpMark(id) {
  if (id.charAt(0) === NO_HTTP_MARK) return true;
  return id.charAt(0) === PACKED_PREFIX && id.charAt(1) === NO_HTTP_MARK;
}

function hasOtherScheme(url) {
  const text = url.toLowerCase();
  if (!/^[a-z][a-z0-9+.-]*:\/\//.test(text)) return false;
  return text.slice(0, HTTPS_PREFIX.length) !== HTTPS_PREFIX && text.slice(0, 7) !== HTTP_PREFIX;
}

function matchUrlSite(path) {
  let found = null;
  for (const key in URL_SITES) {
    const site = URL_SITES[key];
    if (!site?.name || !path.startsWith(site.name)) continue;
    if (!found || site.name.length > found.name.length) found = { key, ...site };
  }
  return found;
}

function cutAt(rest, stopAt) {
  let cut = rest.length;
  for (const ch of stopAt || []) {
    const i = rest.indexOf(ch);
    if (i >= 0 && i < cut) cut = i;
  }
  return rest.slice(0, cut);
}
