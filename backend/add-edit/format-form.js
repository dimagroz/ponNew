// A draft keeps unfinished chip text. A stored form folds that text into the lists.


function formatDraft(raw = {}) {
  const source = {
    url: "",
    names: "",
    namesTyped: "",
    categories: "",
    categoriesTyped: "",
    rating: "",
    description: "",
    hidden: false,
    ...raw,
  };

  const draft = {
    url: CleanInputs.cleanText(source.url),
    names: CleanInputs.cleanLabels(source.names),
    namesTyped: CleanInputs.cleanText(source.namesTyped),
    categories: CleanInputs.cleanLabels(source.categories),
    categoriesTyped: CleanInputs.cleanText(source.categoriesTyped),
    rating: CleanInputs.cleanText(source.rating),
    description: CleanInputs.cleanText(source.description),
    hidden: Boolean(source.hidden),
  };

  if (Array.isArray(source.seeker) && source.seeker.length > 0) {
    draft.seeker = source.seeker.slice();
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
