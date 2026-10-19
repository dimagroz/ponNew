function onBackgroundMessage(type, handle) {
  if (chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === type) handle(message);
    });
  }
}

function sendBackgroundMessage(message) {
  return new Promise((resolve) => {
    if (!chrome.runtime.sendMessage) {
      resolve(null);
      return;
    }

    chrome.runtime.sendMessage(message, (response) => {
      void chrome.runtime.lastError;
      resolve(response);
    });
  });
}

function getCurrentUrl() {
  return sendBackgroundMessage({ type: GET_CURRENT_URL }).then((url) => url || "");
}

async function idForUrl(url) {
  const response = await sendBackgroundMessage({ type: GET_URL_ID, url });
  return response || "";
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
