const EXPAND_MS = 180;
const FINISH_EARLY_MS = 40;
let scrollToken = 0;

class ExpandedView {
  constructor(element, options = {}) {
    if (!element) throw new Error("Element is required");
    this.element = element;
    this.expandAnimation = options.expandAnimation !== false;
    this.collapseAnimation = options.collapseAnimation !== false;
    this.scrollFit = options.scrollFit === true;
    this.scrollBack = options.scrollBack === true;
    this.scrollMoved = 0;
    if (!options.slide) element.classList.add("expanded-view");
  }

  expand(height, onFinish) {
    const wasOpen = this.element.classList.contains("is-open");
    if (!wasOpen) {
      this.setOpen(true, this.expandAnimation);
      const moved = this.scrollToHeight(height);
      if (this.scrollBack) this.scrollMoved = moved;
      this.runAfter(this.expandAnimation, onFinish);
    } else {
      this.scrollToHeight(height);
      if (onFinish) onFinish();
    }
  }

  collapse(height, onFinish) {
    const wasOpen = this.element.classList.contains("is-open");
    if (wasOpen) {
      this.setOpen(false, this.collapseAnimation);
      if (height > 0) this.scrollToHeight(height);
      else if (this.scrollBack) this.undoOpenScroll();
      this.runAfter(this.collapseAnimation, onFinish);
    }
  }

  runAfter(animated, onFinish) {
    this.finishToken = (this.finishToken || 0) + 1;
    const token = this.finishToken;
    if (onFinish && animated) {
      let ran = false;
      const finish = () => {
        if (!ran && token === this.finishToken) {
          ran = true;
          this.element.removeEventListener("transitionend", done);
          onFinish();
        }
      };
      const done = (event) => {
        if (event.target === this.element && event.propertyName === "grid-template-rows") finish();
      };
      this.element.addEventListener("transitionend", done);
      setTimeout(finish, EXPAND_MS - FINISH_EARLY_MS);
    } else if (onFinish) {
      onFinish();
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

  scrollToHeight(height) {
    if (this.scrollFit) {
      const scroller = document.scrollingElement || document.documentElement;
      const from = scroller.scrollTop;
      const style = getComputedStyle(this.element);
      const chrome = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      const bottom = this.element.getBoundingClientRect().top + chrome + height;
      const distance = bottom - window.innerHeight;
      if (distance > 0) {
        this.animateScroll(scroller, from, from + distance);
        return distance;
      }
    }
    return 0;
  }

  undoOpenScroll() {
    if (this.scrollMoved) {
      const scroller = document.scrollingElement || document.documentElement;
      const moved = this.scrollMoved;
      this.scrollMoved = 0;
      this.animateScroll(scroller, scroller.scrollTop, scroller.scrollTop - moved);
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

  slideUp(distance, animated = true) {
    this.moveSlide(-distance, animated);
  }

  slideDown(distance, animated = true) {
    const from = this.currentTranslate();
    const to = from + distance;
    this.moveSlide(to > 0 ? 0 : to, animated);
  }

  moveSlide(to, animated) {
    const from = this.currentTranslate();
    if (Math.abs(from - to) > 0.5) {
      if (animated) {
        this.element.style.transition = `transform ${EXPAND_MS}ms ease`;
      } else {
        this.element.style.transition = "none";
      }
      this.element.style.transform = `translateY(${to}px)`;
    }
  }

  currentTranslate() {
    const transform = getComputedStyle(this.element).transform;
    if (transform === "none") {
      return 0;
    } else {
      return new DOMMatrix(transform).m42;
    }
  }

}

function ease(t) {
  return t * t * (3 - 2 * t);
}

export { ExpandedView };
