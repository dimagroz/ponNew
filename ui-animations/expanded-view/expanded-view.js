function createExpandedView({ open = false, renderAfter = false } = {}) {
  const element = document.createElement("div");
  element.className = "expanded-view";
  if (renderAfter) element.classList.add("is-render-after");
  if (open) element.classList.add("is-open", "is-settled");

  const clip = document.createElement("div");
  clip.className = "expanded-view__clip";
  element.appendChild(clip);

  return {
    element,
    clip,
    setOpen(nextOpen, options) {
      setExpanded(element, nextOpen, options);
    },
  };
}

const EXPAND_MS = 180;
// Scrollbar: where the page was before this view opened, and which scroll is current.
const scrollOrigin = new WeakMap();
const scrollFit = new WeakMap();
let scrollToken = 0;

function expandOptions(onSettled) {
  if (typeof onSettled === "function") return { onSettled, slide: true };
  if (onSettled && typeof onSettled === "object") {
    return { onSettled: onSettled.onSettled, slide: onSettled.slide !== false };
  }
  return { onSettled: null, slide: true };
}

// Scrollbar: extra element below the view that must also fit on screen, such as the cancel line.
function setScrollFit(element, fitElement) {
  if (!element) return;
  if (fitElement) scrollFit.set(element, fitElement);
  else scrollFit.delete(element);
}

// Opening and closing. Removes is-open to close and adds it to open. slide: false skips the height slide.
function setExpanded(element, open, onSettled) {
  if (!element) return;

  const options = expandOptions(onSettled);
  const wasOpen = element.classList.contains("is-open");
  element.classList.remove("is-settled");
  if (!open) {
    // Close.
    const instant = wasOpen && options.slide === false;
    if (instant) element.style.transition = "none";
    element.classList.remove("is-open");
    if (instant) {
      void element.offsetHeight;
      element.style.transition = "";
    }
    if (wasOpen) scrollExpanded(element, false);
    return;
  }

  // Open.
  if (!wasOpen) scrollExpanded(element, true);
  const instant = options.slide === false;
  if (instant) element.style.transition = "none";
  element.classList.add("is-open");
  if (instant) {
    void element.offsetHeight;
    element.style.transition = "";
    element.classList.add("is-settled");
    options.onSettled?.();
    return;
  }

  settleExpanded(element, () => {
    if (!element.classList.contains("is-open")) return;
    element.classList.add("is-settled");
    options.onSettled?.();
  });
}

// Scrollbar. On open, scroll down until the view fits. On close, scroll back to where it started.
function scrollExpanded(element, open) {
  const scroller = document.scrollingElement || document.documentElement;
  if (!scroller) return;

  if (open) {
    const from = scroller.scrollTop;
    scrollOrigin.set(element, from);
    const overflow = measureOverflow(element);
    if (overflow) animateScroll(scroller, from, from + overflow);
    return;
  }

  if (!scrollOrigin.has(element)) return;
  const target = scrollOrigin.get(element);
  scrollOrigin.delete(element);
  animateScroll(scroller, scroller.scrollTop, target);
}

// Scrollbar: how far the open view hangs past the bottom of the popup.
function measureOverflow(element) {
  element.style.transition = "none";
  element.classList.add("is-open");
  const overflow = fitBottom(element) - window.innerHeight;
  element.classList.remove("is-open");
  void element.offsetHeight;
  element.style.transition = "";
  return Math.max(0, overflow);
}

// Scrollbar: bottom edge used to decide how far to scroll.
// The edit form fits the details window around it. Other views fit themselves, plus any extra line.
function fitBottom(element) {
  const detailsWindow = element.classList.contains("link-details-panel__edit-form")
    ? element.closest(".link-details")
    : null;
  const own = (detailsWindow || element).getBoundingClientRect().bottom;
  const fit = scrollFit.get(element);
  if (!fit?.isConnected) return own;
  return Math.max(own, fit.getBoundingClientRect().bottom);
}

// Scrollbar: move the page scrollbar between two positions.
function animateScroll(scroller, from, to) {
  const token = ++scrollToken;
  const start = performance.now();

  function step(now) {
    if (token !== scrollToken) return;
    const t = Math.min(1, (now - start) / EXPAND_MS);
    scroller.scrollTop = from + (to - from) * ease(t);
    if (t < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

// Scrollbar: smooth curve for the page scroll.
function ease(t) {
  return t * t * (3 - 2 * t);
}

// Opening: wait until the height slide finishes, then mark the view settled.
function settleExpanded(element, onOpen) {
  let settled = false;
  const finish = (event) => {
    if (event && event.target !== element) return;
    if (event?.propertyName && event.propertyName !== "grid-template-rows") return;
    if (settled) return;
    settled = true;
    element.removeEventListener("transitionend", finish);
    onOpen();
  };

  element.addEventListener("transitionend", finish);
  window.setTimeout(finish, 220);
}

const root = document.getElementById("expanded-view-root");
if (root) {
  const view = createExpandedView({ open: true });
  view.clip.textContent = "Expanded view";
  root.appendChild(view.element);

  const toggle = document.getElementById("expanded-view-toggle");
  let open = true;
  toggle?.addEventListener("click", () => {
    open = !open;
    view.setOpen(open);
  });
}

function setFormHidden(detailsMap, isHidden) {
  if (!detailsMap?.url) throw new Error("Url is required");
  if (!window.LinkRecords) throw new Error("Link records are required");

  detailsMap.hidden = isHidden;
  return window.LinkRecords.send({
    type: window.LinkRecords.HIDE_FORM,
    url: detailsMap.url,
    hidden: isHidden,
  });
}

export { createExpandedView, setExpanded, setScrollFit, setFormHidden };
