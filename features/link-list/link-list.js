import "../link-details/link-details.js";
import "./link-records.js";
import "../ui-state/ui-state.js";

const LinkListFeature = {
  render,
  onRemoveClick,
  setMultiSelectMode,
  setSelectionChangeHandler,
  openSelectedLinks,
  clearSelection,
  expandByUrl,
  getExpandedUrl,
  collapseLinkItem,
  normalizeUrl,
  syncOpenTabState: null,
  normalizeLinkForCompare: null,
};

window.LinkListFeature = LinkListFeature;

let expandedLinkItem = null;
let activeRemoveHandler = onRemoveClick;
let activeDetailsProvider = getDefaultLinkDetails;
let multiSelectMode = false;
let selectionChangeHandler = null;

function render(container, items, options = {}) {
  activeRemoveHandler = options.onRemoveClick || onRemoveClick;
  activeDetailsProvider = options.getLinkDetails || getDefaultLinkDetails;
  container.replaceChildren();
  expandedLinkItem = null;
  notifySelectionChange();

  if (!Array.isArray(items)) {
    return;
  }

  if (options.groupLabels) {
    renderGroupedItems(container, items);
  } else {
    items.forEach((item, index) => {
      container.appendChild(createLinkItem(item, index));
    });
  }

  bindLinkListClick(container);
  container.classList.toggle("is-multi-select", multiSelectMode);
  scheduleOpenTabSync();
}

function scheduleOpenTabSync() {
  if (typeof LinkListFeature.syncOpenTabState === "function") {
    LinkListFeature.syncOpenTabState();
  }
}

function setMultiSelectMode(enabled) {
  multiSelectMode = Boolean(enabled);
  document.querySelectorAll(".link-list").forEach((list) => {
    list.classList.toggle("is-multi-select", multiSelectMode);
  });

  if (!multiSelectMode) {
    clearSelection();
    return;
  }

  notifySelectionChange();
}

function setSelectionChangeHandler(handler) {
  selectionChangeHandler = typeof handler === "function" ? handler : null;
  notifySelectionChange();
}

function clearSelection() {
  document.querySelectorAll(".link-item.is-selected").forEach((linkItem) => {
    linkItem.classList.remove("is-selected");
  });
  notifySelectionChange();
}

function openSelectedLinks() {
  const urls = getSelectedUrls();
  openUrls(urls).then(() => {
    clearSelection();
    scheduleOpenTabSync();
  });
}

function getSelectedUrls() {
  return Array.from(document.querySelectorAll(".link-item.is-selected")).map(
    (linkItem) => linkItem.linkItemData.url
  );
}

function notifySelectionChange() {
  if (!selectionChangeHandler) {
    return;
  }

  const urls = multiSelectMode ? getSelectedUrls() : [];
  selectionChangeHandler(urls.length, urls);
}

LinkListFeature.notifySelectionChange = notifySelectionChange;

function openLink(url) {
  openUrls([url]);
}

async function openUrls(urls) {
  const list = (urls ?? []).map(normalizeUrl).filter(Boolean);
  const onTabOpened = () => {
    scheduleOpenTabSync();
    window.setTimeout(scheduleOpenTabSync, 300);
  };

  if (!list.length) {
    return;
  }

  if (window.LinkRecords) {
    const windowId = await LinkRecords.getCurrentWindowId();
    await LinkRecords.send({ type: LinkRecords.OPEN_URLS, urls: list, windowId });
    onTabOpened();
    return;
  }

  if (typeof chrome !== "undefined" && chrome.tabs && chrome.tabs.create) {
    list.forEach((openUrl) => chrome.tabs.create({ url: openUrl }, onTabOpened));
    return;
  }

  list.forEach((openUrl) => window.open(openUrl, "_blank", "noopener,noreferrer"));
  onTabOpened();
}

function normalizeUrl(url) {
  if (typeof makeURLfromID === "function") {
    return makeURLfromID(url);
  }
  return url;
}

function renderGroupedItems(container, items) {
  let linkIndex = 0;

  items.forEach((item, groupIndex) => {
    const group = normalizeGroup(item, groupIndex);
    if (!group) {
      return;
    }

    container.appendChild(createLinkGroup(group, groupIndex, () => linkIndex++));
  });
}

function bindLinkListClick(container) {
  if (!container.dataset.linkListReady) {
    container.addEventListener("click", handleLinkListClick);
    container.dataset.linkListReady = "true";
  }
}

function onRemoveClick(itemData) {}

function handleLinkListClick(event) {
  const toggleButton = event.target.closest(".link-row__toggle");
  if (toggleButton) {
    const linkItem = toggleButton.closest(".link-item");
    toggleLinkItem(linkItem, toggleButton);
    return;
  }

  const removeButton = event.target.closest(".link-row__remove");
  if (removeButton) {
    const linkItem = removeButton.closest(".link-item");
    const openTabIds = linkItem.linkItemData.openTabIds ?? [];

    if (openTabIds.length > 0 && window.LinkTabSync) {
      LinkTabSync.closeOpenTabs(openTabIds);
      return;
    }

    activeRemoveHandler(linkItem.linkItemData);
    const linkText = linkItem.querySelector(".link-row__text");
    if (linkText) {
      linkText.textContent = "deleted";
      linkText.style.color = "#b91c1c";
    }
    const toggleButton = linkItem.querySelector(".link-row__toggle");
    if (toggleButton) {
      toggleButton.style.display = "none";
    }
    collapseLinkItem(linkItem, { save: false });
    return;
  }

  const linkText = event.target.closest(".link-row__text");
  if (linkText) {
    event.preventDefault();
    const linkItem = linkText.closest(".link-item");
    if (!linkItem) {
      return;
    }

    if (multiSelectMode) {
      if (linkItem.classList.contains("is-open")) {
        return;
      }

      linkItem.classList.toggle("is-selected");
      notifySelectionChange();
      return;
    }

    if (linkItem.classList.contains("is-open") && window.LinkTabSync) {
      LinkTabSync.focusOpenTabs(linkItem.linkItemData.openTabs);
      return;
    }

    openLink(linkItem.linkItemData.url);
  }
}

function normalizeGroup(item, groupIndex) {
  if (item && typeof item === "object" && !Array.isArray(item) && item.label) {
    const urls = Array.isArray(item.urls) ? item.urls : [item.url].filter(Boolean);
    if (urls.length === 0) {
      return null;
    }

    return {
      groupIndex,
      label: String(item.label),
      urls,
      raw: item,
    };
  }

  if (Array.isArray(item) && item.length >= 2) {
    const label = String(item[0]);
    const urls = Array.isArray(item[1]) ? item[1] : [item[1]];

    return {
      groupIndex,
      label,
      urls: urls.map(String),
      raw: item,
    };
  }

  return null;
}

function createLinkGroup(group, groupIndex, getNextLinkIndex) {
  const groupItem = document.createElement("li");
  groupItem.className = "link-group";

  const nestedList = document.createElement("ul");
  nestedList.className = "link-list link-list--nested";

  group.urls.forEach((url) => {
    nestedList.appendChild(
      createLinkItem(url, getNextLinkIndex(), {
        groupLabel: group.label,
        groupIndex,
      })
    );
  });

  const groupLabel = document.createElement("span");
  groupLabel.className = "link-group__label";
  groupLabel.textContent = group.label;

  groupItem.appendChild(groupLabel);
  groupItem.appendChild(nestedList);
  return groupItem;
}

function createLinkItem(item, index, groupContext = null) {
  const itemData = normalizeItem(item, index, groupContext);
  const linkItem = document.createElement("li");
  linkItem.className = "link-item";
  linkItem.linkItemData = itemData;
  itemData.openTabs = [];
  itemData.openTabIds = [];

  const linkRow = document.createElement("div");
  linkRow.className = "link-row";

  const toggleButton = document.createElement("button");
  toggleButton.className = "link-row__toggle";
  toggleButton.type = "button";
  toggleButton.textContent = "+";
  toggleButton.setAttribute("aria-label", "Expand link details");

  const content = document.createElement("div");
  content.className = "link-row__content";

  if (itemData.label) {
    const label = document.createElement("span");
    label.className = "link-row__label";
    label.textContent = itemData.label;
    content.appendChild(label);
  }

  const linkText = document.createElement("span");
  linkText.className = "link-row__text";
  linkText.textContent = itemData.text || itemData.url;
  linkText.title = itemData.title || itemData.url;
  linkText.setAttribute("role", "link");
  linkText.tabIndex = 0;
  content.appendChild(linkText);

  const removeButton = document.createElement("button");
  removeButton.className = "link-row__remove";
  removeButton.type = "button";
  removeButton.textContent = "x";
  removeButton.setAttribute("aria-label", "Close open tab");

  const linkDetails = createLinkDetails(itemData);

  linkRow.appendChild(toggleButton);
  linkRow.appendChild(content);
  linkRow.appendChild(removeButton);
  linkItem.appendChild(linkRow);
  linkItem.appendChild(linkDetails);

  return linkItem;
}

function getDefaultLinkDetails(itemData) {
  if (window.LinkDetailsFeature) {
    return {
      ...LinkDetailsFeature.getDummyDetails(),
      url: itemData.url,
    };
  }

  return {};
}

function createLinkDetails(itemData) {
  const linkDetails = document.createElement("div");
  linkDetails.className = "link-details";

  if (window.LinkDetailsFeature) {
    LinkDetailsFeature.render(linkDetails, activeDetailsProvider(itemData), {
      hideSkipToggle: true,
    });
  }

  return linkDetails;
}

function normalizeItem(item, index, groupContext = null) {
  const shared = {
    index,
    groupLabel: groupContext?.groupLabel ?? null,
    groupIndex: groupContext?.groupIndex ?? null,
    raw: item,
  };

  if (Array.isArray(item)) {
    return { ...shared, label: String(item[0]), url: String(item[1]) };
  }

  // A saved record comes through as an object so the row can show the line
  // built from its rating and labels instead of the bare URL.
  if (item && typeof item === "object") {
    return {
      ...shared,
      label: null,
      url: String(item.url ?? ""),
      text: item.text ?? null,
      title: item.title ?? null,
    };
  }

  return { ...shared, label: null, url: String(item) };
}

function toggleLinkItem(linkItem, toggleButton) {
  const isOpen = linkItem.classList.contains("is-expanded");

  if (expandedLinkItem && expandedLinkItem !== linkItem) {
    collapseLinkItem(expandedLinkItem, { persist: false });
  }

  if (isOpen) {
    collapseLinkItem(linkItem);
    return;
  }

  expandLinkItem(linkItem, toggleButton, { reveal: true });
}

function expandByUrl(url) {
  if (!url) {
    return null;
  }

  const match = Array.from(document.querySelectorAll(".link-item")).find((linkItem) =>
    urlsEqual(linkItem.linkItemData?.url, url)
  );

  if (!match) {
    return null;
  }

  if (!match.classList.contains("is-expanded")) {
    expandLinkItem(match, match.querySelector(".link-row__toggle"));
  }

  return match;
}

function getExpandedUrl() {
  return expandedLinkItem?.linkItemData?.url ?? "";
}

function urlsEqual(left, right) {
  if (!left || !right) {
    return false;
  }

  if (left === right) {
    return true;
  }

  if (typeof compareURLtoURL === "function") {
    return compareURLtoURL(left, right);
  }

  if (typeof LinkListFeature.normalizeLinkForCompare === "function") {
    return LinkListFeature.normalizeLinkForCompare(left) === LinkListFeature.normalizeLinkForCompare(right);
  }

  return false;
}

function expandLinkItem(linkItem, toggleButton, options = {}) {
  linkItem.classList.add("is-expanded");
  toggleButton.classList.add("is-open");
  toggleButton.textContent = "-";
  expandedLinkItem = linkItem;
  persistExpandedState(linkItem.linkItemData?.url ?? "");

  if (options.reveal) {
    revealExpandedItem(linkItem);
  }

  void window.LinkDetailsFeature?.openEditForDraft?.(linkItem);
}

function revealExpandedItem(linkItem) {
  requestAnimationFrame(() => {
    const panel = linkItem.querySelector(".link-details-panel") || linkItem;
    const bottom = panel.getBoundingClientRect().bottom;

    if (bottom <= window.innerHeight) {
      return;
    }

    panel.scrollIntoView({ behavior: "smooth", block: "end" });
  });
}

function collapseLinkItem(linkItem, options = {}) {
  if (options.save !== false && window.LinkDetailsFeature) {
    LinkDetailsFeature.saveOpenEdit(linkItem);
  }

  if (expandedLinkItem === linkItem) {
    expandedLinkItem = null;
  }

  const toggleButton = linkItem.querySelector(".link-row__toggle");
  linkItem.classList.remove("is-expanded");
  toggleButton.classList.remove("is-open");
  toggleButton.textContent = "+";

  if (options.persist !== false) {
    persistExpandedState("");
  }
}

function persistExpandedState(_url) {}
