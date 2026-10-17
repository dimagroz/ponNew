import { AddLinkStr } from "../ui-components/link-str/add-link-str.js";

let rows = [];
let expandedPos = null;

onBackgroundMessage(UPDATE_LINKS, (message) => {
  displayLinks(message);
});

function loadLinks(kind, element, sortMode) {
  if (!element) throw new Error("Element is required");
  const message = { type: messageFor(kind) };
  if (sortMode) message.sortMode = sortMode;
  return sendBackgroundMessage(message).then((links) => displayLinks(links, element));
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
    return showRows(links.set, element, links.update);
  } else if (links.update) {
    showUpdate(links.update);
  } else {
    throw new Error("Links are required");
  }
}

function showRows(links, element, update) {
  element.replaceChildren();
  rows = [];
  expandedPos = null;
  const pending = [];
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
      const row = new AddLinkStr(element, group[linkIndex], links.urlStrs[groupIndex][linkIndex], false);
      row.element.dataset.row = String(position);
      rows[position] = row;
      if (update && update[position]) pending.push(...applyActions(row, update[position]));
      position += 1;
    }
  }

  return Promise.all(pending);
}

function showUpdate(links) {
  const positions = Object.keys(links);
  for (let index = 0; index < positions.length; index++) {
    const key = positions[index];
    const position = Number(key);
    const row = rowAt(position);
    if (row) applyActions(row, links[key]);
  }
}

function applyActions(row, actions) {
  const pending = [];
  for (let index = 0; index < actions.length; index++) {
    const result = row.applyUpdate(actions[index]);
    if (result) pending.push(result);
  }
  return pending;
}

function expandLink(position) {
  if (expandedPos !== null && expandedPos !== position) {
    const previous = rowAt(expandedPos);
    if (previous) previous.requestClose();
  }
  expandedPos = position;
}

function clearExpanded(position) {
  if (expandedPos === position) expandedPos = null;
}

function rowAt(position) {
  const row = rows[position];
  if (row && row.element.dataset.row === String(position)) return row;
  else return null;
}

export { loadLinks, expandLink, clearExpanded };
