// TV page: owns the YouTube player and the between-songs cards.
// It is the only page with side effects (play videos, run the intro countdown).

import { actions, load, subscribe } from "./store.js";
import { applyStatic, t } from "./i18n.js";
import "./theme.js";
import { loadYouTubeApi, playerErrorKey } from "./youtube.js";

const $ = (id) => document.getElementById(id);

let YTApi = null;
let player = null;
let playerReady = false;
let unlocked = false; // true after the first click on this page (autoplay policy)
let loadedId = null; // id of the entry currently loaded in the player
let state = load();
let lastNoticeAt = 0;
let lowerTimer = null;
const NEXT_SHOWN_SECONDS = 30;
let toastTimer = null;
let cursorTimer = null;

function setHidden(el, hidden) {
  el.hidden = hidden;
}

function show(el, text) {
  el.textContent = text;
  el.hidden = text === "";
}

function render(s) {
  state = s;

  // Which screen?
  setHidden($("unlock"), unlocked);
  setHidden($("idle"), !(unlocked && s.phase === "idle"));
  setHidden($("intro"), !(unlocked && s.phase === "intro"));

  if (s.phase === "idle") {
    const sub = $("idle-sub");
    if (s.history.length > 0 && s.queue.length === 0) {
      $("idle-title").textContent = t("tv.lastSong");
      sub.textContent = t("tv.addAnother");
    } else {
      $("idle-title").textContent = t("tv.idleTitle");
      sub.textContent = "";
    }
  }

  if (s.phase === "intro" && s.now !== null) {
    $("intro-names").textContent = s.now.names;
    $("intro-song").textContent = s.now.title;
    show($("intro-artist"), s.now.artist);
    const next = s.queue[0];
    show($("intro-then"), next ? t("tv.then", { names: next.names, title: next.title }) : "");
  }

  // "Next up" text in the corner: filled in here, shown by tick() in the last seconds of the song.
  const upcoming = s.queue[0];
  if (upcoming !== undefined) {
    $("next-names").textContent = upcoming.names;
    $("next-song").textContent = upcoming.artist === "" ? upcoming.title : `${upcoming.title} – ${upcoming.artist}`;
  }

  showNotice(s.notice);
  syncPlayer();
  tick();
}

function syncPlayer() {
  if (!playerReady || !unlocked) return;
  if (state.phase === "playing" && state.now !== null) {
    if (loadedId !== state.now.id) {
      loadedId = state.now.id;
      player.loadVideoById({ videoId: state.now.videoId, startSeconds: state.now.start ?? 0 });
      showLowerThird(state.now);
    } else if (state.paused) {
      player.pauseVideo();
    } else if (player.getPlayerState() === YTApi.PlayerState.PAUSED) {
      player.playVideo();
    }
  } else if (loadedId !== null) {
    loadedId = null;
    player.stopVideo();
  }
}

function showLowerThird(entry) {
  $("lower-names").textContent = entry.names;
  $("lower-song").textContent = entry.artist === "" ? entry.title : `${entry.title} – ${entry.artist}`;
  $("lower").classList.add("show");
  clearTimeout(lowerTimer);
  lowerTimer = setTimeout(() => $("lower").classList.remove("show"), 7000);
}

function showNotice(notice) {
  if (notice === null || notice.at === lastNoticeAt) return;
  lastNoticeAt = notice.at;
  if (Date.now() - notice.at > 8000) return;
  const toast = $("toast");
  toast.textContent = notice.text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 6000);
}

// Runs a few times per second: updates the countdown text and starts the video at zero.
function tick() {
  updateNextCorner();
  if (state.phase !== "intro") return;
  const el = $("countdown");
  if (state.paused) {
    el.textContent = t("tv.onHold");
  } else if (state.introEndsAt === null) {
    el.textContent = t("tv.waiting");
  } else {
    const left = Math.max(0, Math.ceil((state.introEndsAt - Date.now()) / 1000));
    el.textContent = t("tv.starting", { n: left });
    if (unlocked && playerReady && Date.now() >= state.introEndsAt) actions.go();
  }
}

// Show who sings next only during the last NEXT_SHOWN_SECONDS of the video.
function updateNextCorner() {
  let visible = false;
  if (unlocked && playerReady && state.phase === "playing" && state.queue.length > 0) {
    try {
      const duration = player.getDuration();
      const left = duration - player.getCurrentTime();
      visible = duration > 0 && left <= NEXT_SHOWN_SECONDS;
    } catch {
      // The player is not ready to report a time yet.
    }
  }
  $("next-corner").classList.toggle("show", visible);
}

// Turn YouTube's own captions off, even if the account or browser has them on by default.
// (Lyrics burned into a karaoke video are part of the picture and can't be removed.)
function hideCaptions() {
  try {
    player.unloadModule("captions");
    player.unloadModule("cc");
  } catch {
    // The module may not be loaded for this video; nothing to turn off.
  }
}

function onPlayerStateChange(event) {
  if (event.data === YTApi.PlayerState.PLAYING) hideCaptions();
  if (event.data === YTApi.PlayerState.ENDED && state.now !== null && state.now.id === loadedId) {
    actions.ended(state.now.id);
  }
}

function onPlayerError(event) {
  const entry = state.now;
  if (entry === null) return;
  const key = playerErrorKey(event.data);
  const reason = key ? t(key) : t("err.other", { code: event.data });
  actions.notify(t("tv.cantPlay", { title: entry.title, reason }));
  actions.skip();
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  document.documentElement.requestFullscreen?.().catch(() => {});
  actions.restartCountdown();
  render(load());
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

document.addEventListener("click", unlock);
document.addEventListener("keydown", (e) => {
  if (e.key === "f" || e.key === "F") toggleFullscreen();
  else if (e.key === " ") {
    e.preventDefault();
    if (!unlocked) unlock();
    else if (state.phase === "intro") actions.go();
    else actions.togglePause();
  } else if (e.key === "n" || e.key === "N") actions.skip();
  else unlock();
});

// Hide the mouse cursor after a few idle seconds.
document.addEventListener("mousemove", () => {
  document.body.classList.remove("hide-cursor");
  clearTimeout(cursorTimer);
  cursorTimer = setTimeout(() => document.body.classList.add("hide-cursor"), 3000);
});

setInterval(tick, 250);

applyStatic();

// If this page was reloaded in the middle of a song, replay the intro.
actions.recover();
subscribe(render);

loadYouTubeApi()
  .then((YT) => {
    YTApi = YT;
    player = new YT.Player("player", {
      width: "100%",
      height: "100%",
      playerVars: {
        autoplay: 1,
        controls: 0,
        rel: 0,
        playsinline: 1,
        modestbranding: 1,
        iv_load_policy: 3,
        cc_load_policy: 0,
        disablekb: 1,
        fs: 0,
        origin: location.origin,
      },
      events: {
        onReady: () => {
          playerReady = true;
          render(load());
        },
        onStateChange: onPlayerStateChange,
        onError: onPlayerError,
      },
    });
  })
  .catch((err) => {
    $("unlock").querySelector("h1").textContent = err.message;
  });
