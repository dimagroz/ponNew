const EXPAND_MS = 180;
let scrollToken = 0;

class ExpandedView {
  constructor(element, options = {}) {
    if (!element) throw new Error("Element is required");
    this.element = element;
    this.expandAnimation = options.expandAnimation !== false;
    this.collapseAnimation = options.collapseAnimation !== false;
    this.scrollFit = options.scrollFit === true;
    this.scrollBack = options.scrollBack === true;
    this.scrollStart = null;
    element.classList.add("expanded-view");
  }

  expand(height) {
    const wasOpen = this.element.classList.contains("is-open");
    if (!wasOpen) {
      if (this.scrollBack) this.rememberScroll();
      this.scrollToHeight(height);
      this.setOpen(true, this.expandAnimation);
    } else {
      this.scrollToHeight(height);
    }
  }

  collapse(height) {
    const wasOpen = this.element.classList.contains("is-open");
    if (wasOpen) {
      this.setOpen(false, this.collapseAnimation);
      if (height > 0) this.scrollToHeight(height);
      else if (this.scrollBack) this.scrollToStart();
    }
  }

  setOpen(open, animated) {
    if (animated) {
      this.element.classList.toggle("is-open", open);
    } else {
      this.element.style.transition = "none";
      this.element.classList.toggle("is-open", open);
      void this.element.offsetHeight;
      this.element.style.transition = "";
    }
  }

  rememberScroll() {
    const scroller = document.scrollingElement || document.documentElement;
    this.scrollStart = scroller.scrollTop;
  }

  scrollToHeight(height) {
    if (this.scrollFit && height != null) {
      const scroller = document.scrollingElement || document.documentElement;
      const from = scroller.scrollTop;
      const style = getComputedStyle(this.element);
      const chrome = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      const bottom = this.element.getBoundingClientRect().top + chrome + height;
      if (bottom > window.innerHeight) this.animateScroll(scroller, from, from + bottom - window.innerHeight);
    }
  }

  animateScroll(scroller, from, to) {
    const token = ++scrollToken;
    const start = performance.now();
    const step = (now) => {
      if (token !== scrollToken) return;
      const t = Math.min(1, (now - start) / EXPAND_MS);
      scroller.scrollTop = from + (to - from) * ease(t);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  scrollToStart() {
    if (this.scrollStart != null) {
      const scroller = document.scrollingElement || document.documentElement;
      const target = this.scrollStart;
      this.scrollStart = null;
      this.animateScroll(scroller, scroller.scrollTop, target);
    }
  }
}

function ease(t) {
  return t * t * (3 - 2 * t);
}

export { ExpandedView };
