import { createSortMenu } from "../sort-menu/sort-menu.js";
import { StorageLink } from "../link-str/storage-link.js";
import { hideFormObj, removeFormObj } from "../../features/forms/form-data.js";
import "../../features/link-list/link-records.js";

const parsed = await fetch(new URL("./view-all.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => new DOMParser().parseFromString(html, "text/html"));

function createViewAll(element) {
  if (!element) throw new Error("View all element is required");
  const root = parsed.getElementById("view-all").content.firstElementChild.cloneNode(true);
  const list = root.querySelector("[data-part=list]");
  const empty = root.querySelector("[data-part=empty]");
  const totalText = root.querySelector("[data-part=total]");
  const sort = document.querySelector("[data-part=sort]");
  const deleteChecked = document.querySelector("[data-part=delete-checked]");
  if (!sort) throw new Error("Sort element is required");
  if (!deleteChecked) throw new Error("Delete checked is required");
  const deleteAll = root.querySelector("[data-part=delete-all]");
  const confirm = root.querySelector("[data-part=confirm]");
  let links = [];
  let checked = new Set();
  let openLink = null;

  element.append(root);
  deleteChecked.addEventListener("click", onDeleteChecked);
  deleteAll.addEventListener("click", (event) => {
    event.stopPropagation();
    if (links.length) confirm.hidden = false;
  });
  confirm.addEventListener("click", (event) => {
    event.stopPropagation();
    onDeleteAll();
  });
  document.addEventListener("click", (event) => {
    if (event.target !== deleteAll && event.target !== confirm) confirm.hidden = true;
  });

  return createSortMenu(sort, (mode) => {
    checked = new Set();
    return load(mode);
  }).then((mode) => load(mode));

  function load(mode) {
    return sendBackgroundMessage({ type: GET_STORAGE_FORMS, sortMode: mode }).then((forms) => {
      const kept = checked;
      closeOpen();
      list.replaceChildren();
      links = forms.map((form) => {
        const item = LinkRecords.toLinkItem(form);
        return new StorageLink(list, {
          url: form.url,
          text: item.text || form.url,
          hidden: form.hidden,
        }, {
          onCheck: updateCount,
          onText: onText,
          onHide: onHide,
        });
      });
      links.forEach((link) => {
        if (kept.has(link.url)) link.setChecked(true);
      });
      checked = new Set(links.filter((link) => link.checked).map((link) => link.url));
      empty.hidden = links.length > 0;
      totalText.textContent = links.length + " total";
      deleteAll.disabled = links.length === 0;
      confirm.hidden = true;
      updateCount();
    });
  }

  function updateCount() {
    checked = new Set(links.filter((link) => link.checked).map((link) => link.url));
    const total = checked.size;
    deleteChecked.textContent = "Delete checked (" + total + ")";
    deleteChecked.disabled = total === 0;
  }

  function onText(link) {
    if (openLink === link) {
      link.closeForm();
      openLink = null;
    } else {
      if (openLink) openLink.closeForm();
      openLink = link;
      link.openForm();
    }
  }

  function onHide(link) {
    const next = !link.hidden;
    hideFormObj(link.url, next).then((ok) => {
      if (ok === true) link.setHidden(next);
    });
  }

  function onDeleteChecked() {
    const urls = links.filter((link) => link.checked).map((link) => link.url);
    if (urls.length) {
      removeFormObj(urls).then((ok) => {
        if (ok !== null) {
          urls.forEach((url) => checked.delete(url));
          load();
        }
      });
    }
  }

  function onDeleteAll() {
    sendBackgroundMessage({ type: CLEAR_LINK_DATA }).then((cleared) => {
      if (cleared !== null) {
        return sendBackgroundMessage({ type: DISCARD_DRAFTS }).then(() => {
          checked = new Set();
          load();
        });
      }
    });
  }

  function closeOpen() {
    if (openLink) openLink.closeForm();
    openLink = null;
  }
}

export { createViewAll };
