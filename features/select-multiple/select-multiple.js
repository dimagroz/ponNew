function initSelectMultiple(button, openButton) {
  if (!button) throw new Error("Button is required");
  if (!openButton) throw new Error("Open button is required");

  const thumb = button.querySelector(".select-multiple__thumb");
  if (!thumb) throw new Error("Switch is required");

  let on = false;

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
    thumb.addEventListener("transitionend", () => {
      if (on === show) openButton.hidden = !show;
    }, { once: true });
  });
}

export { initSelectMultiple };
