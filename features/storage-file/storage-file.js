const FILE_CODE = "v1_t5s9a1e6xm";
const FILE_NAME = "ponzta_file.txt";
const MAX_FILE_BYTES = 0.25e9;
const RECORD_SEPARATOR = "-----------------------------";

const StorageFile = {
  FILE_NAME,
  encode,
  parse,
  download,
  readFile,
};

window.StorageFile = StorageFile;

function encode(forms) {
  let fileText = `---${FILE_CODE}---\n\n`;

  for (const form of forms ?? []) {
    fileText += encodeForm(form);
    fileText += `${RECORD_SEPARATOR}\n`;
  }

  return fileText;
}

function encodeForm(form) {
  const lines = [];
  const url = stripUrl(typeof makeURLfromID === "function" ? makeURLfromID(form?.url ?? form?.link) : String(form?.url ?? form?.link ?? ""));

  if (url) {
    lines.push(`url: ${url}`);
  }

  const names = visibleList(form?.names ?? form?.pons);
  if (names) {
    lines.push(`names: ${names}`);
  }

  const categories = visibleList(form?.categories ?? form?.cats);
  if (categories) {
    lines.push(`cats: ${categories}`);
  }

  if (form?.rating) {
    lines.push(`rating: ${form.rating}`);
  }

  const description = form?.description ?? form?.comment;
  if (description) {
    lines.push(`descript: ${description}`);
  }

  const skips = encodeSkips(form?.seeker);
  if (skips) {
    lines.push(`skips: ${skips}`);
  }

  if (form?.hidden || form?.hideForm) {
    lines.push("hidden: yes");
  }

  return lines.length ? `${lines.join("\n")}\n` : "";
}

function visibleList(value) {
  if (Array.isArray(value)) {
    if (value.length === 1 && String(value[0]).toLowerCase() === "none") {
      return "";
    }

    return value.join(", ");
  }

  const text = String(value ?? "").trim();
  return text.toLowerCase() === "none" ? "" : text;
}

function encodeSkips(seeker) {
  if (!Array.isArray(seeker) || seeker.length === 0) {
    return "";
  }

  return seeker
    .map((skip) => `${skip[0][0]}-${skip[1][0]}`)
    .join(",");
}

function parse(fileText) {
  const lines = String(fileText ?? "").split("\n");

  if (!lines[0]?.includes(FILE_CODE)) {
    return { error: "incorrect or missing fileCode" };
  }

  const forms = [];
  let current = {};

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      continue;
    }

    if (line.substring(0, 5) === "-----") {
      pushParsedForm(forms, current);
      current = {};
      continue;
    }

    const colon = line.indexOf(":");
    if (colon === -1) {
      continue;
    }

    const field = line.substring(0, colon).trim();
    const value = line.substring(colon + 1).trim();
    applyParsedField(current, field, value);
  }

  pushParsedForm(forms, current);
  return { forms };
}

function applyParsedField(form, field, value) {
  ({
    url: () => {
      form.url = makeURLfromID(value);
    },
    names: () => {
      form.names = value;
    },
    cats: () => {
      form.categories = value;
    },
    rating: () => {
      form.rating = value;
    },
    descript: () => {
      form.description = value;
    },
    skips: () => {
      form.seeker = parseSkips(value);
    },
    hidden: () => {
      form.hidden = value === "yes";
    },
  })[field]?.();
}

function parseSkips(value) {
  const skips = [];

  for (const part of String(value).split(",")) {
    const range = part.split("-");
    const start = Number(range[0]?.trim());
    const end = Number(range[1]?.trim());

    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      continue;
    }

    skips.push([
      [start, formatSkipTime(start)],
      [end, formatSkipTime(end)],
    ]);
  }

  return skips;
}

function formatSkipTime(seconds) {
  const whole = Math.floor(Number(seconds) || 0);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole - hours * 3600) / 60);
  const rest = whole - hours * 3600 - minutes * 60;
  const minuteText = String(minutes).padStart(2, "0");
  const secondText = String(rest).padStart(2, "0");

  if (!hours) {
    return `${minuteText}:${secondText}`;
  }

  return `${hours}:${minuteText}:${secondText}`;
}

function pushParsedForm(forms, form) {
  if (!form?.url) {
    return;
  }

  forms.push({
    url: form.url,
    names: form.names ?? "",
    categories: form.categories ?? "",
    rating: form.rating ?? "",
    description: form.description ?? "",
    hidden: Boolean(form.hidden),
    seeker: form.seeker ?? [],
  });
}

function download(fileText) {
  const blob = new Blob([fileText], { type: "text/plain" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = FILE_NAME;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

async function readFile(file) {
  if (!file) {
    return { error: "No file selected" };
  }

  if (file.size > MAX_FILE_BYTES) {
    return { error: "File size too large" };
  }

  return parse(await file.text());
}
