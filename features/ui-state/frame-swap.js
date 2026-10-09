//will review this file later. it does swapping of tabs

const PAGE_READY = "ponnew-page-ready";

function swapIframeSrc(iframe, src, hooks = {}) {
  if (!iframe?.parentNode) {
    return iframe;
  }

  if (!iframe.getAttribute("src")) {
    if (typeof hooks.onLoad === "function") {
      iframe.addEventListener(
        "load",
        () => {
          hooks.onLoad(iframe);
        },
        { once: true }
      );
    }

    iframe.src = src;
    return iframe;
  }

  const incoming = document.createElement("iframe");
  incoming.className = `${iframe.className} is-incoming`;//.trim();
  incoming.title = iframe.title || "";
  incoming.src = src;
  iframe.classList.remove("is-ready");

  let settled = false;
  //let fallbackTimer = 0;

  const cleanup = () => {
    window.removeEventListener("message", onMessage);
    //window.clearTimeout(fallbackTimer);
  };

  const finish = () => {
    if (settled || !incoming.isConnected) {
      cleanup();
      return incoming;
    }

    settled = true;
    cleanup();
    incoming.classList.remove("is-incoming");
    incoming.classList.add("is-ready");
    incoming.id = iframe.id;
    iframe.replaceWith(incoming);
    hooks.onSwapped?.(incoming);
    return incoming;
  };

  const onMessage = (event) => {
    if (event.source !== incoming.contentWindow) {
      return;
    }

    if (event.data?.type !== PAGE_READY) {
      return;
    }

    finish();
  };

  incoming.abortSwap = () => {
    settled = true;
    cleanup();
    incoming.remove();
  };

  window.addEventListener("message", onMessage);
  incoming.addEventListener("load", () => {
    if (!incoming.isConnected) {
      return;
    }

    hooks.onLoad?.(incoming);
    //fallbackTimer = window.setTimeout(finish, 4000);
  });

  iframe.parentNode.appendChild(incoming);
  return incoming;
}

globalThis.PAGE_READY = PAGE_READY;
globalThis.swapIframeSrc = swapIframeSrc;
