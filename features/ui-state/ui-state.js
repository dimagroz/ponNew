const UiState = {
  CLEAR: CLEAR_UI_STATE,
  clear,
  restoreScroll,
  reveal,
  holdReveal,
  requestChildSave,
  onSaveClose,
};

window.UiState = UiState;

export { UiState };

installBootStyle();

// Later X-out / logout can call this so the next login opens Home with a clean
// session. Lasting settings are not stored here.
function clear() {
  return send({ type: CLEAR_UI_STATE });
}

function restoreScroll(state) {
  if (state?.scroll == null) return;
  applyScrollTop(state.scroll);
}

function reveal() {
  document.documentElement.style.opacity = "1";
  document.documentElement.style.visibility = "visible";
  document.documentElement.classList.remove("ponnew-wait-scroll");

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      document.documentElement.classList.remove("ponnew-boot");
    });
  });

  if (window.parent !== window) {
    window.parent.postMessage({ type: "ponnew-page-ready" }, "*");
  }
}

function applyScrollTop(top) {
  if (typeof top !== "number") {
    return;
  }

  const scroller = document.scrollingElement || document.documentElement;
  scroller.style.overflowAnchor = "none";
  window.scrollTo(0, top);
  scroller.scrollTop = top;
  document.documentElement.scrollTop = top;
  document.body.scrollTop = top;
}

function installBootStyle() {
  document.documentElement.classList.add("ponnew-boot");

  if (document.querySelector("style[data-ponnew-boot]")) {
    return;
  }

  const style = document.createElement("style");
  style.setAttribute("data-ponnew-boot", "");
  style.textContent = "html.ponnew-boot,html.ponnew-boot *{transition:none!important}";
  (document.head || document.documentElement).appendChild(style);
}

function send(message) {
  return new Promise((resolve) => {
    if (!chrome?.runtime?.sendMessage) {
      resolve(null);
      return;
    }

    chrome.runtime.sendMessage(message, (response) => {
      void chrome.runtime.lastError;
      resolve(response ?? null);
    });
  });
}

const SAVE_CLOSE = "ponnew-save-close";
const SAVE_BUILT = "ponnew-save-built";

function requestChildSave(frameWindow) {
  if (!frameWindow) return Promise.resolve(null);

  return new Promise((resolve) => {
    const timer = window.setTimeout(finish, 300);

    function finish(state) {
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      resolve(state ?? null);
    }

    function onMessage(event) {
      if (event.source !== frameWindow) return;
      if (event.data?.type !== SAVE_BUILT) return;
      finish(event.data.state);
    }

    window.addEventListener("message", onMessage);
    frameWindow.postMessage({ type: SAVE_CLOSE }, "*");
  });
}

function onSaveClose(buildState) {
  window.addEventListener("message", async (event) => {
    if (event.source !== window.parent) return;
    if (event.data?.type !== SAVE_CLOSE) return;
    const state = await buildState();
    window.parent.postMessage({ type: SAVE_BUILT, state }, "*");
  });
}

let revealTimer = window.setTimeout(reveal, 2500);

function holdReveal() {
  window.clearTimeout(revealTimer);
}
