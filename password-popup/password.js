const passwordInput = document.getElementById("password-input");

initPasswordPage();

async function initPasswordPage() {
  const session = await sendBackgroundMessage({ type: SESSION_START });
  if (!(session?.data?.hasPassword && !session.data.loggedOn)) {
    window.location.replace("../main-popup/main.html");
    return;
  }

  passwordInput.focus();
  passwordInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") {
      return;
    }

    event.preventDefault();
    tryUnlock();
  });

  if (chrome?.windows?.onCreated) {
    chrome.windows.onCreated.addListener(() => {
      window.close();
    });
  }

  chrome.runtime.connect({ name: "password-popup" });

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === CLOSE_POPUPS) {
      window.close();
    }
  });
}

function tryUnlock() {
  const password = passwordInput.value;
  if (!password) {
    return;
  }

  chrome.runtime.sendMessage({ type: CHECK_PASSWORD, password }, (response) => {
    void chrome.runtime.lastError;

    if (response?.ok && response.data) {
      window.location.replace("../main-popup/main.html");
    }
  });
}

