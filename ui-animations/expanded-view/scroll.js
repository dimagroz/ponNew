const FRAME_MS = 1000 / 60;

let scrollToken = 0;
let scrollLock = "nothing";

function watchBottom(item) {
  watchEdge(item, "bottom");
}

function watchTop(item) {
  watchEdge(item, "top");
}

function watchEdge(item, edge) {
  scrollLock = "nothing";
  const timer = setInterval(() => {
    if (scrollLock !== "nothing") {
      clearInterval(timer);
    } else {
      const box = item.getBoundingClientRect();
      const hidden = edge === "bottom" ? box.bottom - window.innerHeight : -box.top;
      if (hidden > 0) {
        scrollLock = edge;
        clearInterval(timer);
        const scroller = document.scrollingElement || document.documentElement;
        scroller.scrollTop += edge === "bottom" ? hidden : -hidden;
      }
    }
  }, FRAME_MS);
}

function scrollToHeight(view, height, ms) {
  if (view.scrollFit) {
    const scroller = document.scrollingElement || document.documentElement;
    const from = scroller.scrollTop;
    const style = getComputedStyle(view.element);
    const chrome = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    const bottom = view.element.getBoundingClientRect().top + chrome + height;
    const distance = bottom - window.innerHeight;
    if (distance > 0) {
      animateScroll(scroller, from, from + distance, ms);
      return distance;
    }
  }
  return 0;
}

function undoOpenScroll(view, ms) {
  if (view.scrollMoved) {
    const scroller = document.scrollingElement || document.documentElement;
    const moved = view.scrollMoved;
    view.scrollMoved = 0;
    animateScroll(scroller, scroller.scrollTop, scroller.scrollTop - moved, ms);
  }
}

function animateScroll(scroller, from, to, ms) {
  const token = ++scrollToken;
  const start = performance.now();
  const step = (now) => {
    if (token !== scrollToken) return;
    const t = Math.min(1, (now - start) / ms);
    scroller.scrollTop = from + (to - from) * ease(t);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function ease(t) {
  return t * t * (3 - 2 * t);
}

export { scrollToHeight, undoOpenScroll, animateScroll, watchBottom, watchTop };
