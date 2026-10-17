function initSelectMultiple(button, openButton, selected = null) {
  if (!button) throw new Error("Button is required");
  if (!openButton) throw new Error("Open button is required");

  const thumb = button.querySelector(".select-multiple__thumb");
  if (!thumb) throw new Error("Switch is required");

  let on = selected === true;
  if (on) {
    button.classList.add("is-on");
    button.setAttribute("aria-pressed", "true");
    openButton.hidden = false;
  } else {
    sendBackgroundMessage({ type: CLEAR_SELECTED_URLS, source: "show all" });
  }

  Object.defineProperty(window, "selectMultiple", {
    get() {
      return on;
    },
  });

  button.addEventListener("click", () => {
    on = !on;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", String(on));
    const show = on;
    if (on) {
      thumb.addEventListener("transitionend", () => {
        if (on === show) openButton.hidden = false;
      }, { once: true });
    } else {
      openButton.hidden = true;
      setOpenCount(openButton, 0);
      sendBackgroundMessage({ type: CLEAR_SELECTED_URLS, source: "show all" });
    }
  });

  openButton.addEventListener("click", () => {
    sendBackgroundMessage({ type: OPEN_SELECTED_URLS, source: "show all" });
  });

  onBackgroundMessage(SELECTED_URL_COUNT, (message) => {
    setOpenCount(openButton, message.count);
  });
}

function setOpenCount(openButton, count) {
  const word = count === 1 ? "link" : "links";
  openButton.textContent = "Open " + count + " " + word;
  openButton.disabled = count === 0;
}

export { initSelectMultiple };
