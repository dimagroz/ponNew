import "./storage-file.js";
import { saveFormObj } from "../forms/form-data.js";

const parsed = await fetch(new URL("./file-actions.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => new DOMParser().parseFromString(html, "text/html"));

function createSaveFile(element) {
  if (!element) throw new Error("Save file element is required");
  const button = part("save-file");
  element.append(button);
  button.addEventListener("click", onSave);
}

function createAddFile(element) {
  if (!element) throw new Error("Add file element is required");
  const root = part("add-file");
  const input = root.querySelector("[data-part=input]");
  const status = root.querySelector("[data-part=status]");
  element.append(root);
  root.querySelector("[data-part=add]").addEventListener("click", () => input.click());
  input.addEventListener("change", (event) => onAdd(event, status));
}

async function onSave() {
  const forms = await sendBackgroundMessage({ type: GET_STORAGE_FORMS });
  StorageFile.download(StorageFile.encode(forms));
}

async function onAdd(event, status) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (file) {
    const parsedFile = await StorageFile.readFile(file);
    if (parsedFile.error) setStatus(status, parsedFile.error, true);
    else if (!parsedFile.forms.length) setStatus(status, "No links in file", true);
    else await addForms(status, parsedFile.forms);
  }
}

async function addForms(status, forms) {
  let added = 0;
  const rejected = [];
  for (const raw of forms) {
    const response = await saveFormObj(raw);
    if (response) added += 1;
    else rejected.push(raw.url);
  }
  if (added === 0 && rejected.length === 0) setStatus(status, "No links added", true);
  else if (rejected.length > 0) setStatus(status, `rejected links\n${rejected.join("\n")}`, true);
  else setStatus(status, "All links added", false);
}

function setStatus(status, message, isError) {
  status.hidden = !message;
  status.textContent = message;
  status.classList.toggle("is-error", isError);
}

function part(id) {
  return parsed.getElementById(id).content.firstElementChild.cloneNode(true);
}

export { createSaveFile, createAddFile };
