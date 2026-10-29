import { menuPart, bindMinimize } from "./menu-shell.js";

function createToggleMenu(element, storageKey, menuType, heading, lines, open = true) {
  if (!element) throw new Error("Menu element is required");
  if (!storageKey) throw new Error("Settings key is required");
  if (menuType !== "plain" && menuType !== "lock") throw new Error("Menu type is required");
  if (!heading) throw new Error("Heading is required");
  if (!lines) throw new Error("Lines are required");
  if (menuType === "lock" && heading.setting == null) throw new Error("Heading setting is required");

  const panel = menuPart("toggle-menu");
  const body = panel.querySelector("[data-part=body]");
  const headingRow = menuPart("toggle-row");
  headingRow.classList.add("menu__line--heading");
  panel.querySelector("[data-part=heading]").append(headingRow);
  bindMinimize(panel, panel.querySelector("[data-part=minimize]"), open);

  const onHeading = menuType === "lock" ? (on) => setRowsLocked(panel, body, !on) : null;
  fillLine(headingRow, heading, storageKey, onHeading);
  lines.forEach((line) => {
    const row = menuPart("toggle-row");
    fillLine(row, line, storageKey, null);
    panel.querySelector("[data-part=toggles]").append(row);
  });
  if (menuType === "lock") setRowsLocked(panel, body, !heading.on);

  element.append(panel);
}

function fillLine(row, line, storageKey, onChange) {
  if (line.titleType !== "string" && line.titleType !== "element") throw new Error("Title type is required");
  if (line.title == null) throw new Error("Title is required");

  const slot = row.querySelector("[data-part=title-slot]");
  if (line.titleType === "string") slot.textContent = line.title;
  else slot.append(line.title);

  if (line.setting != null) {
    const toggle = row.querySelector("[data-part=toggle]");
    toggle.hidden = false;
    const slotLock = line.titleType === "element" ? slot : null;
    wireToggle(toggle, storageKey, line.setting, line.on, slotLock, onChange);
  }
}

function wireToggle(toggle, storageKey, setting, on, slot, onChange) {
  const input = toggle.querySelector("[data-part=input]");
  input.checked = on;
  toggle.classList.toggle("is-on", on);
  if (slot) setSlotLocked(slot, !on);
  input.addEventListener("change", () => {
    const next = input.checked;
    toggle.classList.toggle("is-on", next);
    if (slot) setSlotLocked(slot, !next);
    saveSetting(storageKey, setting, next);
    if (onChange) onChange(next);
  });
}

function setSlotLocked(slot, locked) {
  slot.inert = locked;
  slot.classList.toggle("is-locked", locked);
}

function setRowsLocked(panel, body, locked) {
  panel.classList.toggle("is-locked", locked);
  body.querySelectorAll("[data-part=input]").forEach((input) => {
    input.disabled = locked;
  });
}

function saveSetting(storageKey, setting, on) {
  return sendBackgroundMessage({
    type: SET_USER_SETTING,
    bunch: storageKey,
    key: setting,
    value: on,
  });
}

export { createToggleMenu };
