// Stored id for a URL, and compares that use it. The id comes from the backend.

async function idForUrl(url) {
  const response = await sendBackgroundMessage({ type: GET_URL_ID, url });
  return response?.ok ? response.data : "";
}

async function compareURLtoID(url, id) {
  const made = await idForUrl(url);
  return Boolean(made) && made === id;
}

async function compareURLtoURL(left, right) {
  const a = await idForUrl(left);
  const b = await idForUrl(right);
  return Boolean(a) && a === b;
}
