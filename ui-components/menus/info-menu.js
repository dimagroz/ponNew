import { menuPart, bindClose, bindMinimize } from "./menu-shell.js";

function createInfoMenu(title, text, close) {
  if (!title) throw new Error("Title is required");
  if (text == null) throw new Error("Text is required");
  if (close !== "x" && close !== "minimize") throw new Error("Close choice is required");

  const panel = menuPart("info-menu");
  panel.querySelector("[data-part=title]").textContent = title;
  panel.querySelector("[data-part=text]").textContent = text;

  if (close === "x") {
    const button = panel.querySelector("[data-part=close]");
    button.hidden = false;
    bindClose(panel, button);
  } else {
    const button = panel.querySelector("[data-part=minimize]");
    button.hidden = false;
    bindMinimize(panel, button);
  }

  return { element: panel };
}

export { createInfoMenu };
