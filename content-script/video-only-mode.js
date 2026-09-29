const SITES_JSON_PATH = "content-script/sites.json";
const POLL_MS = 100;
const REATTACH_MS = 1000;
const DOUBLE_PRESS_MS = 400;
const DRAG_PX = 6;
const MIN_RANGE_SEC = 0.5;

let siteConfig = null;
let seekConfig = null;
let listedForSeek = false;
let targetVideo = null;
let segmentOverlay = null;
let timesArr = [];
let draftStart = null;
let draftEnd = null;
let draggingRange = false;
let didDragRange = false;
let dragFromCHold = false;
let dragOriginX = 0;
let lastBarPressAt = 0;
let cHeld = false;
let skipPartsOn = false;
let editSkipsOn = false;
let pageSaved = false;
let skipLoopRunning = false;
let waitingForElements = false;
let overlayWatching = false;
let reattachTimer = null;
let videoDrawBound = false;

bootSkipOverlay();

async function bootSkipOverlay() {
  if (!(await isSessionLoggedOn())) {
    return;
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === SKIP_STATE_CHANGED) {
      refreshSkipState();
    }
  });

  listedForSeek = await pageIsListedForSeek();
  if (!listedForSeek) {
    return;
  }

  await refreshSkipState();
}

async function pageIsListedForSeek() {
  const sites = await loadSites();
  siteConfig = matchSite(sites);
  seekConfig = siteConfig?.parts?.seek;
  return Boolean(seekConfig?.seekBar);
}

async function isSessionLoggedOn() {
  const response = await sendExtensionMessage({ type: IS_LOGGED_ON });
  return Boolean(response?.ok && response.data);
}

async function loadSites() {
  const response = await fetch(chrome.runtime.getURL(SITES_JSON_PATH));
  if (!response.ok) {
    return [];
  }

  const data = await response.json();
  return Array.isArray(data) ? data : data.sites;
}

function matchSite(sites) {
  if (!Array.isArray(sites)) {
    return null;
  }

  const hostname = location.hostname.toLowerCase();
  const stripped = stripPageUrl(location.href).toLowerCase();
  const href = location.href;

  for (const site of sites) {
    if (!hostMatches(hostname, site.host) && !hostMatches(stripped, site.host)) {
      continue;
    }

    if (site.path && !href.includes(site.path) && !stripped.includes(String(site.path).toLowerCase())) {
      continue;
    }

    return site;
  }

  return null;
}

function hostMatches(haystack, host) {
  if (!host) {
    return false;
  }

  const hosts = Array.isArray(host) ? host : [host];
  return hosts.some((item) => haystack.includes(String(item).toLowerCase()));
}

function stripPageUrl(url) {
  let next = String(url ?? "").trim();
  if (!next) {
    return "";
  }

  if (next.substring(0, 8) === "https://") {
    next = next.substring(8);
  }
  if (next.substring(0, 4) === "www.") {
    next = next.substring(4);
  }
  if (next.includes("#")) {
    next = next.substring(0, next.indexOf("#"));
  }
  if (next.includes("&")) {
    next = next.substring(0, next.indexOf("&"));
  }

  return next;
}

function canEditSkips() {
  return skipPartsOn && editSkipsOn && pageSaved;
}

function sendExtensionMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      void chrome.runtime.lastError;
      resolve(response ?? null);
    });
  });
}

async function refreshSkipState() {
  const response = await sendExtensionMessage({ type: GET_SKIP_STATE, url: location.href });
  const state = response?.ok ? response.data : null;

  skipPartsOn = Boolean(state?.skipParts);
  editSkipsOn = Boolean(state?.editSkips);
  pageSaved = Boolean(state?.saved);

  if (!draggingRange) {
    timesArr = Array.isArray(state?.seeker) ? state.seeker : [];
  }

  if (!skipPartsOn) {
    stopSkipWatching();
    return;
  }

  startSegmentMarking();
  drawRange();
  ensureSkipLoop();
}

function stopSkipWatching() {
  waitingForElements = false;
  overlayWatching = false;

  if (reattachTimer !== null) {
    clearInterval(reattachTimer);
    reattachTimer = null;
  }

  if (segmentOverlay) {
    segmentOverlay.replaceChildren();
  }
}

function persistSeeker() {
  if (!pageSaved) {
    return;
  }

  chrome.runtime.sendMessage({ type: SET_SEEKER, url: location.href, seeker: timesArr }, () => {
    void chrome.runtime.lastError;
  });
}

function ensureSkipLoop() {
  if (!listedForSeek || skipLoopRunning || !skipPartsOn) {
    return;
  }

  skipLoopRunning = true;
  runSkipLoop();
}

async function runSkipLoop() {
  let firstLoad = true;

  while (skipPartsOn) {
    applyPlaybackSkips(firstLoad);
    firstLoad = false;
    await sleep(POLL_MS);
  }

  skipLoopRunning = false;
}

function applyPlaybackSkips(forceWhilePaused) {
  if (!targetVideo || !(targetVideo.duration > 0)) {
    return;
  }

  if (targetVideo.paused && !forceWhilePaused) {
    return;
  }

  const currentTime = targetVideo.currentTime;
  for (const skip of timesArr) {
    const start = skip?.[0]?.[0];
    const end = skip?.[1]?.[0];
    if (!(start >= 0) || !(end > start)) {
      continue;
    }

    const inRange = currentTime >= start - 0.1 && currentTime < end;
    const atStart = currentTime > start - 0.1 && currentTime < start + 0.1;
    if (editSkipsOn ? atStart : inRange) {
      targetVideo.currentTime = end;
      break;
    }
  }
}

async function startSegmentMarking() {
  if (!listedForSeek || !skipPartsOn || overlayWatching) {
    return;
  }

  overlayWatching = true;
  waitingForElements = true;

  const video = await waitFor(findTargetVideo);
  if (!waitingForElements || !skipPartsOn || !video) {
    overlayWatching = false;
    return;
  }

  targetVideo = video;
  const progressBar = await waitFor(findProgressBar);
  if (!waitingForElements || !skipPartsOn || !progressBar) {
    overlayWatching = false;
    return;
  }

  attachOverlay(progressBar);
  bindRangeDrawing();
  bindVideoDrawEvents();
  drawRange();

  if (reattachTimer === null) {
    reattachTimer = setInterval(keepOverlayAttached, REATTACH_MS);
  }

  ensureSkipLoop();
}

function bindVideoDrawEvents() {
  if (videoDrawBound || !targetVideo) {
    return;
  }

  targetVideo.addEventListener("loadedmetadata", drawRange);
  targetVideo.addEventListener("durationchange", drawRange);
  videoDrawBound = true;
}

function findTargetVideo() {
  const found = seekConfig.video ? document.querySelector(seekConfig.video) : null;

  if (found instanceof HTMLVideoElement) {
    return found;
  }

  return found?.querySelector("video") || document.querySelector("video");
}

function findProgressBar() {
  return document.querySelector(seekConfig.seekBar);
}

function findProgressContainer() {
  if (seekConfig.seekContainer) {
    return document.querySelector(seekConfig.seekContainer) || findProgressBar();
  }

  return findProgressBar();
}

function attachOverlay(progressBar) {
  if (getComputedStyle(progressBar).position === "static") {
    progressBar.style.position = "relative";
  }

  if (!segmentOverlay) {
    segmentOverlay = document.createElement("div");
    segmentOverlay.className = "ponnew-segments";
  }

  progressBar.appendChild(segmentOverlay);
}

function bindRangeDrawing() {
  if (document.documentElement.dataset.ponnewRangeReady) {
    return;
  }

  document.documentElement.dataset.ponnewRangeReady = "true";
  document.addEventListener("pointerdown", onDocumentPointerDown, true);
  document.addEventListener("pointermove", onDocumentPointerMove, true);
  document.addEventListener("pointerup", onDocumentPointerUp, true);
  document.addEventListener("keydown", onDocumentKey, true);
  document.addEventListener("keyup", onDocumentKey, true);
  window.addEventListener("blur", () => {
    cHeld = false;
  });
}

function isTypingTarget(el) {
  if (!el || !(el instanceof Element)) {
    return false;
  }

  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }

  return el.isContentEditable;
}

function onDocumentKey(event) {
  if (event.key !== "c" && event.key !== "C") {
    return;
  }

  if (isTypingTarget(event.target) || isTypingTarget(document.activeElement)) {
    cHeld = false;
    return;
  }

  cHeld = event.type === "keydown";
}

function isOnSeekBar(event) {
  const container = findProgressContainer();
  return Boolean(container && (event.target === container || container.contains(event.target)));
}

function onDocumentPointerDown(event) {
  if (!canEditSkips() || event.button !== 0 || !isOnSeekBar(event)) {
    return;
  }

  const now = Date.now();
  const isDoublePress = now - lastBarPressAt <= DOUBLE_PRESS_MS;
  lastBarPressAt = now;
  const fromCHold = cHeld && !isTypingTarget(document.activeElement);

  if (!fromCHold && !isDoublePress) {
    return;
  }

  const time = timeFromPointer(event);
  if (time === null) {
    return;
  }

  lastBarPressAt = 0;
  draggingRange = true;
  didDragRange = false;
  dragFromCHold = fromCHold;
  dragOriginX = event.clientX;
  draftStart = time;
  draftEnd = time;
}

function onDocumentPointerMove(event) {
  if (!draggingRange || event.buttons === 0) {
    return;
  }

  if (!didDragRange && Math.abs(event.clientX - dragOriginX) >= DRAG_PX) {
    didDragRange = true;
  }

  if (!didDragRange) {
    return;
  }

  const time = timeFromPointer(event);
  if (time === null) {
    return;
  }

  draftEnd = time;
  drawRange();
}

function onDocumentPointerUp(event) {
  if (!draggingRange) {
    return;
  }

  draggingRange = false;
  const time = timeFromPointer(event);

  if (!canEditSkips()) {
    clearDraft();
    drawRange();
    return;
  }

  if (!didDragRange) {
    if (!dragFromCHold && time !== null) {
      removeSkipAt(time);
    }

    clearDraft();
    drawRange();
    return;
  }

  if (time !== null) {
    draftEnd = time;
  }

  commitDraft();
  drawRange();
}

function commitDraft() {
  const range = orderedRange(draftStart, draftEnd);
  clearDraft();

  if (!range || range.end - range.start <= MIN_RANGE_SEC) {
    return;
  }

  timesArr = insertNew(timesArr, skipPair(range.start, range.end));
  persistSeeker();
}

function removeSkipAt(time) {
  const index = timesArr.findIndex((skip) => time >= skip[0][0] && time <= skip[1][0]);
  if (index < 0) {
    return;
  }

  timesArr.splice(index, 1);
  persistSeeker();
}

function clearDraft() {
  draftStart = null;
  draftEnd = null;
  didDragRange = false;
  dragFromCHold = false;
}

function orderedRange(start, end) {
  if (start === null || end === null) {
    return null;
  }

  return {
    start: Math.min(start, end),
    end: Math.max(start, end),
  };
}

function skipPair(start, end) {
  return [
    [roundHundredths(start), strTime(start.toFixed(0))],
    [roundHundredths(end), strTime(end.toFixed(0))],
  ];
}

function roundHundredths(value) {
  return Math.round(value * 1e2) / 1e2;
}

function timeFromPointer(event) {
  const progressBar = findProgressBar();
  const duration = targetVideo?.duration;

  if (!progressBar || !(duration > 0)) {
    return null;
  }

  const rect = progressBar.getBoundingClientRect();
  if (rect.width <= 0) {
    return null;
  }

  const ratio = (event.clientX - rect.left) / rect.width;
  return Math.max(0, Math.min(1, ratio)) * duration;
}

function drawRange() {
  if (!segmentOverlay) {
    return;
  }

  segmentOverlay.replaceChildren();

  if (!skipPartsOn) {
    return;
  }

  const duration = targetVideo?.duration;
  if (!(duration > 0)) {
    return;
  }

  const color = seekConfig.color || "#f97316";
  const opacity = seekConfig.opacity ?? 0.8;

  for (const skip of timesArr) {
    addRangeBar(skip[0][0], skip[1][0], duration, color, opacity);
  }

  if (!didDragRange) {
    return;
  }

  const draft = orderedRange(draftStart, draftEnd);
  if (!draft) {
    return;
  }

  addRangeBar(draft.start, draft.end, duration, color, opacity);
}

function addRangeBar(start, end, duration, color, opacity) {
  const from = Math.max(start, 0);
  const to = Math.min(end, duration);

  if (to <= from) {
    return;
  }

  const bar = document.createElement("div");
  bar.className = "ponnew-segments__item";
  bar.style.left = `${(from / duration) * 100}%`;
  bar.style.width = `${((to - from) / duration) * 100}%`;
  bar.style.backgroundColor = color;
  if (opacity !== undefined) {
    bar.style.opacity = String(opacity);
  }
  segmentOverlay.appendChild(bar);
}

function keepOverlayAttached() {
  if (!skipPartsOn) {
    return;
  }

  const progressBar = findProgressBar();

  if (!progressBar) {
    return;
  }

  if (!progressBar.contains(segmentOverlay)) {
    attachOverlay(progressBar);
    bindRangeDrawing();
    drawRange();
  }
}

async function waitFor(getValue) {
  while (waitingForElements && skipPartsOn) {
    const value = getValue();

    if (value) {
      return value;
    }

    await sleep(POLL_MS);
  }

  return null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function strTime(sec_num) {
  var hours = Math.floor(sec_num / 3600);
  var minutes = Math.floor((sec_num - hours * 3600) / 60);
  var seconds = sec_num - hours * 3600 - minutes * 60;

  if (minutes < 10) {
    minutes = "0" + minutes;
  }
  if (seconds < 10) {
    seconds = "0" + seconds;
  }

  if (!hours) {
    return minutes + ":" + seconds;
  }
  return hours + ":" + minutes + ":" + seconds;
}

function insertNew(arr, val) {
  const next = [...arr, structuredClone(val)].sort((a, b) => a[0][0] - b[0][0]);
  const merged = [];

  for (const skip of next) {
    const last = merged[merged.length - 1];
    if (!last || skip[0][0] > last[1][0]) {
      merged.push(structuredClone(skip));
      continue;
    }

    if (skip[1][0] > last[1][0]) {
      last[1] = skip[1];
    }
  }

  return merged;
}
