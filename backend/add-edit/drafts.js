// Local only — never session, never sync. Survives log-off.
// addNew and editing drafts are the same form shape.


// Add New

async function getAddNewDraft() {
  return getStoredDraft(ADD_NEW_DRAFT_KEY);
}

async function saveAddNewDraft(draft) {
  return saveStoredDraft(ADD_NEW_DRAFT_KEY, draft);
}

async function discardAddNewDraft() {
  return discardStoredDraft(ADD_NEW_DRAFT_KEY);
}

// Edit

async function getEditingDraft() {
  return getStoredDraft(EDITING_KEY);
}

async function saveEditingDraft(draft) {
  return saveStoredDraft(EDITING_KEY, draft);
}

async function discardEditingDraft() {
  return discardStoredDraft(EDITING_KEY);
}

async function discardDrafts() {
  await discardAddNewDraft();
  await discardEditingDraft();
}

// Helper Functions

async function getStoredDraft(key) {
  return (await storage("get", key));
}

async function saveStoredDraft(key, draft) {
  if (!draft) throw new Error("Draft is required");
  await storage("set", key, formatDraft(draft));
}

async function discardStoredDraft(key) {
  await storage("set", key, null);
}
