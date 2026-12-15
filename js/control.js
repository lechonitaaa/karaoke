// Control page: registration form, queue management, settings.
// It only changes shared state; the TV page does the playing.

import { actions, getApiKey, load, setApiKey, subscribe } from "./store.js";
import { applyStatic, mountLangPicker, t } from "./i18n.js";
import { mountThemePicker } from "./theme.js";
import { XLSX_MIME, buildXlsx } from "./xlsx.js";
import { checkPlayable, fetchOEmbed, parseVideoId, playerErrorKey, searchVideos, thumbUrl, watchUrl } from "./youtube.js";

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
      h("a", { href: watchUrl(selected.videoId), target: "_blank", rel: "noopener" }, t("add.preview")),
    ),
    h("button", { type: "button", class: "btn", onclick: () => selectVideo(null) }, t("add.change")),
  );
}

function selectVideo(video) {
  selected = video;
  renderSelected();
  if (video !== null) $("results").replaceChildren();
  refreshAddButton();
}

// Videos the YouTube player refused during this session (shown greyed out in search results).
const badIds = new Set();
let checkToken = 0;

function reasonText(code) {
  const key = playerErrorKey(code);
  return key === null ? t("err.other", { code }) : t(key);
}

function resultCards() {
  return $("results").querySelectorAll(".result");
}

function markBad(videoId) {
  badIds.add(videoId);
  for (const card of resultCards()) {
    if (card.dataset.id !== videoId) continue;
    card.classList.add("bad");
    card.disabled = true;
    if (card.querySelector(".bad-label") === null) {
      card.append(h("span", { class: "bad-label" }, t("check.bad")));
    }
  }
}

/**
 * Pick a video, but only after the YouTube player has confirmed it plays on this page.
 * On failure the video is greyed out and the search results stay so another one can be picked.
 */
async function chooseVideo(video, statusEl) {
  const token = ++checkToken;
  setHint(statusEl, t("check.checking"));
  for (const card of resultCards()) card.classList.toggle("checking", card.dataset.id === video.videoId);
  const result = await checkPlayable(video.videoId);
  if (token !== checkToken) return false; // the user picked something else meanwhile
  for (const card of resultCards()) card.classList.remove("checking");
  if (result.ok === false) {
    markBad(video.videoId);
    setHint(statusEl, t("check.failed", { reason: reasonText(result.code) }));
    return false;
  }
  selectVideo(video);
  setHint(statusEl, result.ok === null ? t("check.unverified") : "");
  return true;
}

function suggestQuery() {
  if (queryTouched) return;
  $("f-query").value = `${$("f-title").value} ${$("f-artist").value}`.trim();
}

function buildQuery() {
  const base = $("f-query").value.trim();
  if (base === "") return "";
  if (!$("f-karaoke").checked || /karafun/i.test(base)) return base;
  // Add only the words the user has not typed already.
  return /karaoke/i.test(base) ? `${base} karafun` : `${base} karaoke karafun`;
}

async function runSearch() {
  const query = buildQuery();
  const hint = $("search-hint");
  if (query === "") {
    setHint(hint, t("search.needTitle"));
    return;
  }
  const key = getApiKey();
  if (key === "") {
    setHint(hint, t("search.noKey"));
    $("results").replaceChildren(
      h(
        "a",
        {
          class: "btn",
          target: "_blank",
          rel: "noopener",
          href: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
        },
        t("search.onYoutube"),
      ),
    );
    return;
  }
  setHint(hint, t("search.searching"));
  $("search-btn").disabled = true;
  try {
    const videos = await searchVideos(query, key);
    setHint(hint, videos.length === 0 ? t("search.none") : "");
    $("results").replaceChildren(
      ...videos.map((v) => {
        const bad = badIds.has(v.videoId);
        return h(
          "button",
          {
            type: "button",
            class: bad ? "result bad" : "result",
            "data-id": v.videoId,
            disabled: bad,
            onclick: () => chooseVideo(v, hint),
          },
          h("img", { src: thumbUrl(v.videoId), alt: "", loading: "lazy" }),
          h("span", { class: "result-title" }, v.videoTitle),
          h("span", { class: "muted" }, v.channel),
          bad ? h("span", { class: "bad-label" }, t("check.bad")) : null,
        );
      }),
    );
  } catch (err) {
    setHint(hint, t("search.failed", { msg: err.message }));
  } finally {
    $("search-btn").disabled = false;
  }
}

async function useLink() {
  const msg = $("link-msg");
  const id = parseVideoId($("f-link").value);
  if (id === null) {
    setHint(msg, t("link.invalid"));
    return;
  }
  setHint(msg, t("link.checking"));
  let video;
  try {
    video = await fetchOEmbed(id);
  } catch (err) {
    if (err.code === "NOT_EMBEDDABLE" || err.code === "NOT_FOUND") {
      setHint(msg, t("link.pickAnother", { msg: err.message }));
      return;
    }
    // oEmbed unreachable: fall back to the player check alone.
    video = { videoId: id, videoTitle: t("link.fallbackTitle", { id }) };
  }
  if (await chooseVideo(video, msg)) $("f-link").value = "";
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
  flash(t("add.added", { names }));
  resetForm();
});

// ---------- now / queue / history ----------

function renderNow(s) {
  const box = $("now");
  if (s.now === null) {
    box.replaceChildren(h("p", { class: "hint" }, t("now.nobody")));
  } else {
    let badge = t(s.phase === "intro" ? "now.intro" : "now.playing");
    if (s.paused) badge = t(s.phase === "intro" ? "now.hold" : "now.paused");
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
  $("b-pause").textContent = t(s.paused ? "btn.resume" : s.phase === "intro" ? "btn.hold" : "btn.pause");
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
          h("button", { type: "button", class: "icon", title: t("queue.up"), disabled: i === 0, onclick: () => actions.move(e.id, -1) }, "▲"),
          h("button", { type: "button", class: "icon", title: t("queue.down"), disabled: i === s.queue.length - 1, onclick: () => actions.move(e.id, 1) }, "▼"),
          h("button", { type: "button", class: "icon", title: t("queue.next"), disabled: i === 0, onclick: () => actions.playNext(e.id) }, "⤒"),
          h("button", { type: "button", class: "icon", title: t("queue.remove"), onclick: () => actions.remove(e.id) }, "✕"),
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
        h("span", { class: "muted" }, e.status === "skipped" ? t("history.skipped") : "✓"),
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

// Settings dropdown in the header: opens on click, closes on outside click or Escape.
function setSettingsOpen(open) {
  $("settings-panel").hidden = !open;
  $("settings-btn").setAttribute("aria-expanded", String(open));
}
$("settings-btn").addEventListener("click", () => setSettingsOpen($("settings-panel").hidden));
document.addEventListener("click", (e) => {
  if (!$("settings-panel").hidden && e.target.closest(".settings-menu") === null) setSettingsOpen(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("settings-panel").hidden) {
    setSettingsOpen(false);
    $("settings-btn").focus();
  }
});

$("s-auto").addEventListener("change", () => actions.setSettings({ autoAdvance: $("s-auto").checked }));
$("s-countdown").addEventListener("change", () => {
  const value = Math.min(120, Math.max(3, Number.parseInt($("s-countdown").value, 10) || 10));
  $("s-countdown").value = value;
  actions.setSettings({ countdown: value });
});

$("key-help-btn").addEventListener("click", () => {
  const open = $("key-help").hidden;
  $("key-help").hidden = !open;
  $("key-help-btn").setAttribute("aria-expanded", String(open));
});

function refreshKeyStatus() {
  $("key-status").textContent = t(getApiKey() === "" ? "settings.noKey" : "settings.hasKey");
}
$("save-key-btn").addEventListener("click", () => {
  setApiKey($("s-key").value);
  $("s-key").value = "";
  refreshKeyStatus();
});

$("export-btn").addEventListener("click", () => {
  const rows = [["csv.singers", "csv.title", "csv.artist", "csv.video", "csv.status"].map((k) => t(k))];
  for (const e of state.history) rows.push([e.names, e.title, e.artist, watchUrl(e.videoId), t(`status.${e.status}`)]);
  const bytes = buildXlsx(rows, { sheet: t("history.title"), widths: [28, 36, 28, 46, 12] });
  const link = h("a", {
    href: URL.createObjectURL(new Blob([bytes], { type: XLSX_MIME })),
    download: `karaoke-${new Date().toISOString().slice(0, 10)}.xlsx`,
  });
  link.click();
  URL.revokeObjectURL(link.href);
});

$("clear-history-btn").addEventListener("click", () => {
  if (confirm(t("history.confirmClear"))) actions.clearHistory();
});

$("reset-btn").addEventListener("click", () => {
  if (confirm(t("settings.confirmReset"))) {
    actions.resetAll();
  }
});

// ---------- start ----------

applyStatic();
mountLangPicker($("lang-picker"));
mountThemePicker($("theme-picker"));
$("f-karaoke").checked = state.settings.karaokeSuffix;
refreshKeyStatus();
subscribe(render);
