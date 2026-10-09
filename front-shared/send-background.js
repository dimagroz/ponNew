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
