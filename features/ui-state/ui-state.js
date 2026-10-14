const UiState = {
  CLEAR: CLEAR_UI_STATE,
  clear,
  restoreScroll,
  reveal,
  requestChildSave,
  onSaveClose,
};

window.UiState = UiState;

export { UiState };

if (history.scrollRestoration) history.scrollRestoration = "manual";

installBootStyle();

// Later X-out / logout can call this so the next login opens Home with a clean
// session. Lasting settings are not stored here.
function clear() {
  return sendBackgroundMessage({ type: CLEAR_UI_STATE });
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

function restoreScroll(scroll) {
  if (typeof scroll !== "number") throw new Error("Scroll is required");

  const scroller = document.scrollingElement || document.documentElement;
  scroller.style.overflowAnchor = "none";
  window.scrollTo(0, scroll);
  scroller.scrollTop = scroll;
  document.documentElement.scrollTop = scroll;
  document.body.scrollTop = scroll;
}

//makes sure everything loads at once
function installBootStyle() {
  document.documentElement.classList.add("ponnew-boot");

  if (!document.querySelector("style[data-ponnew-boot]")) {
    const style = document.createElement("style");
    style.setAttribute("data-ponnew-boot", "");
    style.textContent = "html.ponnew-boot,html.ponnew-boot *{transition:none!important}";
    document.head.appendChild(style);
  }
}

const SAVE_CLOSE = "ponnew-save-close";
const SAVE_ACK = "ponnew-save-ack";
const SAVE_BUILT = "ponnew-save-built";
const ACK_WAIT_MS = 50;

function requestChildSave(frameWindow) {
  if (frameWindow) {
    return new Promise((resolve) => {
      let connected = false;
      const timer = window.setTimeout(() => {
        if (!connected) finish(null);
      }, ACK_WAIT_MS);

      function finish(state) {
        window.clearTimeout(timer);
        window.removeEventListener("message", onMessage);
        resolve(state);
      }

      function onMessage(event) {
        if (event.source === frameWindow && event.data?.type === SAVE_ACK) {
          connected = true;
          window.clearTimeout(timer);
        } else if (event.source === frameWindow && event.data?.type === SAVE_BUILT && connected) {
          finish(event.data.state);
        }
      }

      window.addEventListener("message", onMessage);
      frameWindow.postMessage({ type: SAVE_CLOSE }, "*");
    });
  } else {
    return Promise.resolve(null);
  }
}

function onSaveClose(buildState) {
  window.addEventListener("message", async (event) => {
    if (event.source === window.parent && event.data?.type === SAVE_CLOSE) {
      window.parent.postMessage({ type: SAVE_ACK }, "*");
      const state = await buildState();
      window.parent.postMessage({ type: SAVE_BUILT, state }, "*");
    }
  });
}