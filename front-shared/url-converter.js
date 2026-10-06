// Front-end URL helpers. The stored id for a URL comes from the backend.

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
