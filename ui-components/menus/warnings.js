import { menuPart, bindClose } from "./menu-shell.js";

function createWarningsMenu(warnings, onClose = null) {
  if (!warnings) throw new Error("Warnings are required");

  const panel = menuPart("warnings-menu");
  const title = panel.querySelector("[data-part=title]");
  const list = panel.querySelector("[data-part=list]");
  const count = warnings.length;
  if (count === 1) title.textContent = "1 warning";
  else title.textContent = count + " warnings";

  warnings.forEach((warning) => {
    const item = menuPart("warnings-item");
    item.textContent = warning;
    list.appendChild(item);
  });

  bindClose(panel, panel.querySelector("[data-part=close]"), onClose);
  return { element: panel };
}

export { createWarningsMenu };
