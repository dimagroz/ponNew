// Two side-by-side menus. The shorter one stays on screen while the taller one scrolls.
// It sticks under the bar: bottom of the window while scrolling down, top of the bar while scrolling up.

class StickyMenus {
  constructor(left, right, bar) {
    if (!left) throw new Error("Menu is required");
    if (!right) throw new Error("Menu is required");
    if (!bar) throw new Error("Bar is required");

    this.menus = [left, right];
    this.bar = bar;
    this.stickTop = new WeakMap();
    this.pinnedToBar = new WeakMap();
    this.lastScroll = 0;

    this.menus.forEach((menu) => menu.classList.add("sticky-menus"));
    window.addEventListener("scroll", () => this.onScroll(), { passive: true });
    const watcher = new ResizeObserver(() => this.stick(0));
    watcher.observe(bar);
    this.menus.forEach((menu) => watcher.observe(menu));
    this.stick(0);
  }

  sync() {
    this.lastScroll = document.scrollingElement?.scrollTop ?? 0;
    this.stick(0);
  }

  onScroll() {
    const y = document.scrollingElement?.scrollTop ?? 0;
    const delta = y - this.lastScroll;
    this.lastScroll = y;
    this.stick(delta);
  }

  stick(delta) {
    const barHeight = this.bar.offsetHeight;
    const view = window.innerHeight;
    this.menus.forEach((menu) => {
      const height = menu.offsetHeight;
      if (height === 0) {
        this.stickTop.delete(menu);
        this.pinnedToBar.delete(menu);
        menu.style.top = "";
      } else if (height <= view - barHeight) {
        this.stickTop.set(menu, barHeight);
        this.pinnedToBar.set(menu, true);
        menu.style.top = barHeight + "px";
      } else {
        let top = this.stickTop.get(menu);
        if (top == null) top = view - height;
        else if (this.pinnedToBar.get(menu)) top = barHeight;
        top -= delta;
        const minTop = view - height;
        if (top < minTop) top = minTop;
        if (top > barHeight) top = barHeight;
        this.stickTop.set(menu, top);
        this.pinnedToBar.set(menu, top === barHeight);
        menu.style.top = top + "px";
      }
    });
  }
}

export { StickyMenus };
