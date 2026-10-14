import { addLinkStr } from "../ui-components/link-str/add-link-str.js";

let rows = [];
let focusedPos = null;

onBackgroundMessage(UPDATE_LINKS, (message) => {
  displayLinks(message);
});

function loadLinks(kind, element) {
  if (!element) throw new Error("Element is required");
  return sendBackgroundMessage({ type: messageFor(kind) }).then((links) => {
    displayLinks(links, element);
  });
}

function messageFor(kind) {
  if (kind === "show all") return GET_ALL_FORMS;
  else if (kind === "choose") return GET_PICKED_FORMS;
  else throw new Error("Unknown list");
}

function displayLinks(links, element) {
  if (links == null) throw new Error("Links are required");

  if (links.set) {
    if (!element) throw new Error("Element is required");
    showRows(links.set, element, links.update);
  } else if (links.update) {
    showUpdate(links.update);
  } else {
    throw new Error("Links are required");
  }
}

function showRows(links, element, update) {
  element.replaceChildren();
  rows = [];
  focusedPos = null;
  let position = 0;

  for (let groupIndex = 0; groupIndex < links.linkStrs.length; groupIndex++) {
    const title = links.titleStrs[groupIndex];
    if (title) {
      const heading = document.createElement("p");
      heading.className = "display-links__title";
      heading.textContent = title;
      element.appendChild(heading);
    }

    const group = links.linkStrs[groupIndex];
    for (let linkIndex = 0; linkIndex < group.length; linkIndex++) {
      const row = addLinkStr(element, group[linkIndex], links.urlStrs[groupIndex][linkIndex], false);
      row.element.dataset.row = String(position);
      rows[position] = row;
      if (update && update[position]) applyActions(row, position, update[position]);
      if (position === links.editPos) row.setExpanded(true);
      position += 1;
    }
  }
}

function showUpdate(links) {
  const positions = Object.keys(links);
  for (let index = 0; index < positions.length; index++) {
    const key = positions[index];
    const position = Number(key);
    const row = rowAt(position);
    if (row) applyActions(row, position, links[key]);
  }
}

function applyActions(row, position, actions) {
  for (let index = 0; index < actions.length; index++) {
    const action = actions[index];
    const name = Array.isArray(action) ? action[0] : action;
    if (name === "update url") {
      if (Array.isArray(action)) row.setShortUrl(action[1]);
    } else if (name === "set window open") {
      row.setTabOpen(true);
    } else if (name === "set window focused") {
      if (focusedPos != null && focusedPos !== position) {
        const previous = rowAt(focusedPos);
        if (previous) previous.setSelected(false);
      }
      row.setSelected(true);
      focusedPos = position;
    } else {
      throw new Error("Unknown link update");
    }
  }
}

function rowAt(position) {
  const row = rows[position];
  if (row && row.element.dataset.row === String(position)) return row;
  else return null;
}

export { loadLinks };
