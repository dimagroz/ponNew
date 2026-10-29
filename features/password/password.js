const parsed = await fetch(new URL("./password.html", import.meta.url))
  .then((response) => response.text())
  .then((html) => new DOMParser().parseFromString(html, "text/html"));

function createPassword(element) {
  if (!element) throw new Error("Password element is required");

  const root = parsed.getElementById("password-form").content.firstElementChild.cloneNode(true);
  const add = root.querySelector("[data-part=add]");
  const change = root.querySelector("[data-part=change]");
  const form = root.querySelector("[data-part=form]");
  const first = root.querySelector("[data-part=first]");
  const second = root.querySelector("[data-part=second]");
  const status = root.querySelector("[data-part=status]");
  let hasPassword = false;
  let mode = "";

  element.append(root);
  add.addEventListener("click", onAdd);
  change.addEventListener("click", onChange);
  root.querySelector("[data-part=set]").addEventListener("click", onSet);
  first.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      second.focus();
    }
  });
  second.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onSet();
    }
  });

  return restore();

  function showButtons() {
    mode = "";
    form.hidden = true;
    first.value = "";
    second.value = "";
    setStatus("");
    change.hidden = !hasPassword;
    change.textContent = "Change Password";
    if (hasPassword) add.textContent = "Remove Password";
    else add.textContent = "Add Password";
  }

  function showForm(next) {
    mode = next;
    form.hidden = false;
    first.value = "";
    second.value = "";
    setStatus("");
    first.focus();
  }

  async function onAdd() {
    if (hasPassword) {
      await remove();
    } else if (mode === "add") {
      showButtons();
    } else {
      showForm("add");
      add.textContent = "Cancel";
    }
  }

  function onChange() {
    if (mode === "change") {
      showButtons();
    } else {
      showForm("change");
      change.textContent = "Cancel";
      add.textContent = "Remove Password";
    }
  }

  async function remove() {
    const response = await sendBackgroundMessage({ type: REMOVE_PASSWORD });
    if (response) {
      hasPassword = false;
      showButtons();
    }
  }

  async function onSet() {
    if (!first.value || !second.value) {
      setStatus("fill both inputs with the same password");
    } else if (first.value !== second.value) {
      setStatus("Passwords don't match");
    } else {
      const response = await sendBackgroundMessage({ type: SET_PASSWORD, password: first.value });
      if (response) {
        hasPassword = true;
        showButtons();
      } else {
        setStatus("Failed to Add Password");
      }
    }
  }

  function setStatus(message) {
    status.hidden = !message;
    status.textContent = message;
  }

  async function restore() {
    const response = await sendBackgroundMessage({ type: HAS_PASSWORD });
    if (response) hasPassword = response.hasPassword;
    else hasPassword = false;
    showButtons();
  }
}

export { createPassword };
