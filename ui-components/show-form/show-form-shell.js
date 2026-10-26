import { ExpandedView } from "../../ui-animations/expanded-view/expanded-view.js";

const OPEN_MARGIN = 6;
const EDITOR_BOTTOM = 12;

class ShowFormShell {
  constructor(element, options = {}) {
    if (!element) throw new Error("Element is required");
    this.element = element;
    this.view = new ExpandedView(element, {
      expandAnimation: options.fullOpen !== false,
      collapseAnimation: options.fullClose !== false,
      scrollFit: options.autoScroll !== false,
      scrollBack: options.autoScroll !== false,
    });
    this.editScroll = 0;
  }

  fullOpen() {
    return this.view.expand(this.settledHeight([]));
  }

  fullClose() {
    return this.view.collapse(0);
  }

  expand(changes = []) {
    this.editScroll = this.view.scrollToHeight(this.settledHeight(changes));
    return Promise.resolve();
  }

  collapse() {
    if (this.editScroll) {
      const scroller = document.scrollingElement || document.documentElement;
      const moved = this.editScroll;
      this.editScroll = 0;
      this.view.animateScroll(scroller, scroller.scrollTop, scroller.scrollTop - moved);
    }
    return Promise.resolve();
  }

  settledHeight(changes) {
    const openByElement = new Map(changes.map((change) => [change.part.element, change.open]));
    const clip = this.element.querySelector("[data-part=shell-clip]");
    const style = getComputedStyle(clip);
    const frame = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);

    return frame + [...clip.children].reduce((total, child) => {
      const open = openByElement.has(child) ? openByElement.get(child) : !child.classList.contains("expanded-view") || child.classList.contains("is-open");
      if (open && !child.hidden) {
        const content = child.classList.contains("expanded-view") ? child.firstElementChild : child;
        const gap = child.matches(".show-form__edit, .show-form__skips, .show-form__hide") ? OPEN_MARGIN : 0;
        const editorPad = child.matches(".show-form__edit") && !child.classList.contains("is-open") ? EDITOR_BOTTOM : 0;
        const padStyle = child.classList.contains("show-form__pad") ? getComputedStyle(child) : null;
        const line = padStyle ? parseFloat(padStyle.borderTopWidth) + parseFloat(padStyle.borderBottomWidth) : 0;
        return total + content.scrollHeight + line + gap + editorPad;
      } else {
        return total;
      }
    }, 0);
  }
}

export { ShowFormShell };
