import "../../features/link-list/link-records.js";

function createTimeSkips(detailsMap) {
  const record = Array.isArray(detailsMap) ? null : detailsMap;
  const element = document.createElement("div");
  element.className = "time-skips";
  element.setAttribute("aria-label", "Skip times");

  function show(next) {
    const list = Array.isArray(next) ? next : [];
    element.replaceChildren();
    element.classList.toggle("time-skips--empty", list.length === 0);

    if (list.length === 0) {
      const note = document.createElement("p");
      note.className = "time-skips__note";
      note.textContent = "Parts of the video to skip over will be added here";
      element.appendChild(note);
    } else {
      list.forEach((skip, index) => {
        const chip = document.createElement("button");
        chip.className = "time-skips__chip";
        chip.type = "button";
        chip.textContent = formatSkipChip(skip);
        chip.title = "Remove";
        chip.addEventListener("click", () => {
          const updated = list.slice();
          updated.splice(index, 1);
          show(updated);
          save(updated);
        });
        element.appendChild(chip);
      });
    }
  }

  function save(seeker) {
    if (!record) return;
    record.seeker = seeker;
    if (!window.LinkRecords || !record.url) return;
    LinkRecords.send({
      type: LinkRecords.SET_SEEKER,
      url: record.url,
      seeker,
    });
  }

  function load() {
    if (!record || !window.LinkRecords || !record.url) {
      show(record?.seeker);
      return;
    }

    LinkRecords.send({ type: LinkRecords.GET_FORM_BY_URL, url: record.url }).then((response) => {
      if (!element.isConnected) return;
      if (response) {
        record.seeker = Array.isArray(response.seeker) ? response.seeker : [];
      }
      show(record.seeker);
    });
  }

  show(record ? record.seeker : detailsMap);
  return { element, load };
}

function formatSkipChip(skip) {
  const start = skip?.[0]?.[1] || "";
  const end = skip?.[1]?.[1];
  if (!end) return `[${start}-__]`;
  return `[${start}-${end}]`;
}

const root = document.getElementById("time-skips-root");
if (root) root.appendChild(createTimeSkips([]).element);

export { createTimeSkips };
