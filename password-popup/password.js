const passwordInput = document.getElementById("password-input");

initPasswordPage();

async function initPasswordPage() {
  const session = await sendBackgroundMessage({ type: SESSION_START });
  if (session) {
    window.location.replace("../main-popup/main.html");
  } else {
    passwordInput.focus();
    passwordInput.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") {
        return;
      }
      tryUnlock();
    });

    if (chrome.windows?.onCreated) {
      chrome.windows.onCreated.addListener(() => {
        window.close();
      });
    }

    chrome.runtime.connect({ name: "password-popup" });

    onBackgroundMessage(CLOSE_POPUPS, () => {
      window.close();
    });
  }
}

async function tryUnlock() {
  const password = passwordInput.value;
  if (password) {
    const response = await sendBackgroundMessage({ type: CHECK_PASSWORD, password });
    if (response) {
      window.location.replace("../main-popup/main.html");
    }
  }
}

