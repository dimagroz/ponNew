// A draft keeps unfinished chip text. A stored form folds that text into the lists.


function formatDraft(raw = {}) {
  const draft = {
    url: CleanInputs.cleanText(raw?.url),
    names: CleanInputs.cleanLabels(raw?.names),
    namesTyped: CleanInputs.cleanText(raw?.namesTyped),
    categories: CleanInputs.cleanLabels(raw?.categories),
    categoriesTyped: CleanInputs.cleanText(raw?.categoriesTyped),
    rating: CleanInputs.cleanText(raw?.rating),
    description: CleanInputs.cleanText(raw?.description),
    hidden: Boolean(raw?.hidden),
  };

  if (Array.isArray(raw?.seeker) && raw.seeker.length > 0) {
    draft.seeker = raw.seeker.slice();
  }
  return draft;
}

function formatForm(draft) {
  const cleaned = formatDraft(draft);
  const form = {
    names: addLabels(cleaned.names, cleaned.namesTyped),
    categories: addLabels(cleaned.categories, cleaned.categoriesTyped),
    rating: cleaned.rating,
    description: cleaned.description,
    hidden: cleaned.hidden,
  };

  if (cleaned.url) form.url = cleaned.url;

  const id = CleanInputs.cleanText(draft?.id);
  if (id) form.id = id;

  if (cleaned.seeker) form.seeker = cleaned.seeker;
  return form;
}

// helpers------------------------------------------------------------

  //this might not need to be here
  function addLabels(labels, value, characters) {
    for (const label of CleanInputs.cleanLabels(value, characters)) {
      if (!labels.includes(label)) labels.push(label);
    }
    return labels;
  }