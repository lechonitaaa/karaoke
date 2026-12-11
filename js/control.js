// Control page: registration form, queue management, settings.
// It only changes shared state; the TV page does the playing.

import { actions, getApiKey, load, setApiKey, subscribe } from "./store.js";
import { fetchOEmbed, parseVideoId, searchVideos, thumbUrl, watchUrl } from "./youtube.js";

const $ = (id) => document.getElementById(id);

// Tiny DOM helper. Text goes through textContent / append, never innerHTML.
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") el.className = value;
    else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else if (value === true) el.setAttribute(key, "");
    else if (value !== false && value != null) el.setAttribute(key, value);
  }
  for (const kid of kids.flat()) {
    if (kid != null && kid !== false) el.append(kid);
  }
  return el;
}

let state = load();
let selected = null; // {videoId, videoTitle}
let queryTouched = false;
let toastTimer = null;
let lastNoticeAt = 0;

// ---------- form ----------

function setHint(el, text) {
  el.textContent = text;
  el.hidden = text === "";
}

function refreshAddButton() {
  const ok = $("f-names").value.trim() !== "" && $("f-title").value.trim() !== "" && selected !== null;
  $("add-btn").disabled = !ok;
}

function renderSelected() {
  const box = $("selected");
  box.replaceChildren();
  box.hidden = selected === null;
  if (selected === null) return;
  box.append(
    h("img", { src: thumbUrl(selected.videoId), alt: "" }),
    h(
      "div",
      { class: "grow" },
      h("strong", {}, selected.videoTitle),
      h("a", { href: watchUrl(selected.videoId), target: "_blank", rel: "noopener" }, "Preview on YouTube ↗"),
    ),
    h("button", { type: "button", class: "btn", onclick: () => selectVideo(null) }, "Change"),
  );
}

function selectVideo(video) {
  selected = video;
  renderSelected();
  if (video !== null) $("results").replaceChildren();
  refreshAddButton();
}

function suggestQuery() {
  if (queryTouched) return;
  $("f-query").value = `${$("f-title").value} ${$("f-artist").value}`.trim();
}

function buildQuery() {
  const base = $("f-query").value.trim();
  if (base === "") return "";
  return $("f-karaoke").checked && !/karaoke/i.test(base) ? `${base} karaoke` : base;
}

async function runSearch() {
  const query = buildQuery();
  const hint = $("search-hint");
  if (query === "") {
    setHint(hint, "Type a song title first.");
    return;
  }
  const key = getApiKey();
  if (key === "") {
    setHint(hint, "No API key set (see Settings). Use the button below to search on YouTube, then paste the link.");
    $("results").replaceChildren(
      h(
        "a",
        {
          class: "btn",
          target: "_blank",
          rel: "noopener",
          href: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
        },
        "Search on YouTube ↗",
      ),
    );
    return;
  }
  setHint(hint, "Searching…");
  $("search-btn").disabled = true;
  try {
    const videos = await searchVideos(query, key);
    setHint(hint, videos.length === 0 ? "No embeddable results – try other words." : "");
    $("results").replaceChildren(
      ...videos.map((v) =>
        h(
          "button",
          { type: "button", class: "result", onclick: () => selectVideo(v) },
          h("img", { src: thumbUrl(v.videoId), alt: "", loading: "lazy" }),
          h("span", { class: "result-title" }, v.videoTitle),
          h("span", { class: "muted" }, v.channel),
        ),
      ),
    );
  } catch (err) {
    setHint(hint, `Search failed: ${err.message}`);
  } finally {
    $("search-btn").disabled = false;
  }
}

async function useLink() {
  const msg = $("link-msg");
  const id = parseVideoId($("f-link").value);
  if (id === null) {
    setHint(msg, "That doesn't look like a YouTube link.");
    return;
  }
  setHint(msg, "Checking the video…");
  try {
    const info = await fetchOEmbed(id);
    selectVideo(info);
    setHint(msg, "");
    $("f-link").value = "";
  } catch (err) {
    if (err.code === "NOT_EMBEDDABLE" || err.code === "NOT_FOUND") {
      setHint(msg, `${err.message} Pick another one.`);
    } else {
      // Could not verify (offline / blocked): accept the link, but warn.
      selectVideo({ videoId: id, videoTitle: `YouTube video ${id}` });
      setHint(msg, "Could not verify this video – it may not play on the TV.");
    }
  }
}

function resetForm() {
  $("add-form").reset();
  $("f-karaoke").checked = state.settings.karaokeSuffix;
  queryTouched = false;
  $("results").replaceChildren();
  setHint($("search-hint"), "");
  setHint($("link-msg"), "");
  selectVideo(null);
  $("f-names").focus();
}

$("f-title").addEventListener("input", suggestQuery);
$("f-artist").addEventListener("input", suggestQuery);
$("f-query").addEventListener("input", () => (queryTouched = true));
$("f-query").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    runSearch();
  }
});
$("f-link").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    useLink();
  }
});
for (const id of ["f-names", "f-title"]) $(id).addEventListener("input", refreshAddButton);
$("f-karaoke").addEventListener("change", () => actions.setSettings({ karaokeSuffix: $("f-karaoke").checked }));
$("search-btn").addEventListener("click", runSearch);
$("link-btn").addEventListener("click", useLink);

$("add-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (selected === null) return;
  const start = Number.parseInt($("f-start").value, 10);
  const names = $("f-names").value.trim();
  actions.add({
    names,
    title: $("f-title").value.trim(),
    artist: $("f-artist").value.trim(),
    videoId: selected.videoId,
    videoTitle: selected.videoTitle,
    start: Number.isNaN(start) || start <= 0 ? null : start,
  });
  flash(`Added: ${names}`);
  resetForm();
});

// ---------- now / queue / history ----------

const PHASE_LABEL = { intro: "Next up on the TV", playing: "Singing now" };

function renderNow(s) {
  const box = $("now");
  if (s.now === null) {
    box.replaceChildren(h("p", { class: "hint" }, "Nobody on stage."));
  } else {
    let badge = PHASE_LABEL[s.phase];
    if (s.paused) badge = s.phase === "intro" ? "On hold" : "Paused";
    box.replaceChildren(
      h("span", { class: `badge ${s.phase}` }, badge),
      h("p", { class: "now-names" }, s.now.names),
      h("p", {}, s.now.artist === "" ? s.now.title : `${s.now.title} – ${s.now.artist}`),
    );
  }
  const has = s.now !== null;
  $("b-go").disabled = s.phase !== "intro";
  $("b-pause").disabled = !has;
  $("b-skip").disabled = !has;
  $("b-pause").textContent = s.paused ? "▶ Resume" : s.phase === "intro" ? "⏸ Hold" : "⏸ Pause";
}

function songLine(e) {
  return e.artist === "" ? e.title : `${e.title} – ${e.artist}`;
}

function renderQueue(s) {
  $("queue-count").textContent = s.queue.length > 0 ? `(${s.queue.length})` : "";
  $("queue-empty").hidden = s.queue.length > 0;
  $("queue").replaceChildren(
    ...s.queue.map((e, i) =>
      h(
        "li",
        { class: "queue-item" },
        h("img", { src: thumbUrl(e.videoId), alt: "" }),
        h("div", { class: "grow" }, h("strong", {}, e.names), h("div", { class: "muted" }, songLine(e))),
        h(
          "div",
          { class: "item-actions" },
          h("button", { type: "button", class: "icon", title: "Move up", disabled: i === 0, onclick: () => actions.move(e.id, -1) }, "▲"),
          h("button", { type: "button", class: "icon", title: "Move down", disabled: i === s.queue.length - 1, onclick: () => actions.move(e.id, 1) }, "▼"),
          h("button", { type: "button", class: "icon", title: "Sing next", disabled: i === 0, onclick: () => actions.playNext(e.id) }, "⤒"),
          h("button", { type: "button", class: "icon", title: "Remove", onclick: () => actions.remove(e.id) }, "✕"),
        ),
      ),
    ),
  );
}

function renderHistory(s) {
  $("history-count").textContent = s.history.length > 0 ? `(${s.history.length})` : "";
  $("history").replaceChildren(
    ...[...s.history].reverse().map((e) =>
      h(
        "li",
        { class: "queue-item" },
        h("div", { class: "grow" }, h("strong", {}, e.names), h("div", { class: "muted" }, songLine(e))),
        h("span", { class: "muted" }, e.status === "skipped" ? "skipped" : "✓"),
      ),
    ),
  );
}

function renderSettings(s) {
  $("s-auto").checked = s.settings.autoAdvance;
  if (document.activeElement !== $("s-countdown")) $("s-countdown").value = s.settings.countdown;
  $("s-countdown").disabled = !s.settings.autoAdvance;
}

function flash(text) {
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 5000);
}

function render(s) {
  state = s;
  renderNow(s);
  renderQueue(s);
  renderHistory(s);
  renderSettings(s);
  if (s.notice !== null && s.notice.at !== lastNoticeAt) {
    lastNoticeAt = s.notice.at;
    if (Date.now() - s.notice.at < 8000) flash(s.notice.text);
  }
}

// ---------- buttons ----------

$("b-go").addEventListener("click", () => actions.go());
$("b-pause").addEventListener("click", () => actions.togglePause());
$("b-skip").addEventListener("click", () => actions.skip());
$("open-tv").addEventListener("click", () => window.open("tv.html", "karaoke-tv"));

$("s-auto").addEventListener("change", () => actions.setSettings({ autoAdvance: $("s-auto").checked }));
$("s-countdown").addEventListener("change", () => {
  const value = Math.min(120, Math.max(3, Number.parseInt($("s-countdown").value, 10) || 10));
  $("s-countdown").value = value;
  actions.setSettings({ countdown: value });
});

function refreshKeyStatus() {
  $("key-status").textContent = getApiKey() === "" ? "No key: paste links only." : "Key saved: in-app search enabled.";
}
$("save-key-btn").addEventListener("click", () => {
  setApiKey($("s-key").value);
  $("s-key").value = "";
  refreshKeyStatus();
});

function csvCell(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

$("export-btn").addEventListener("click", () => {
  const rows = [["Singers", "Title", "Artist", "Video", "Status"]];
  for (const e of state.history) rows.push([e.names, e.title, e.artist, watchUrl(e.videoId), e.status]);
  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");
  const link = h("a", {
    href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })),
    download: `karaoke-${new Date().toISOString().slice(0, 10)}.csv`,
  });
  link.click();
  URL.revokeObjectURL(link.href);
});

$("clear-history-btn").addEventListener("click", () => {
  if (confirm("Clear the list of played songs?")) actions.clearHistory();
});

$("reset-btn").addEventListener("click", () => {
  if (confirm("Reset the whole night? The queue, the current song and the history will be erased.")) {
    actions.resetAll();
  }
});

// ---------- start ----------

$("f-karaoke").checked = state.settings.karaokeSuffix;
refreshKeyStatus();
subscribe(render);
