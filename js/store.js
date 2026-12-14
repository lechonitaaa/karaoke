// Shared state for the karaoke app.
//
// The control page and the TV page both live on the same origin, so they share
// state through localStorage. Every change goes through `update()`, which does a
// synchronous read-modify-write, saves, and notifies the current page. The
// browser's `storage` event notifies the *other* page.
//
// Only the TV page performs side effects (playing videos, running the countdown).
// The control page only changes state.

const KEY = "karaoke.v1";
const API_KEY = "karaoke.apiKey";

function defaults() {
  return {
    queue: [], // entries waiting to sing, in order of arrival
    now: null, // entry currently shown / playing
    phase: "idle", // idle | intro | playing
    paused: false, // intro: countdown on hold; playing: video paused
    introEndsAt: null, // epoch ms when the intro countdown ends (null = waiting for "Go")
    history: [], // finished / skipped entries
    notice: null, // {text, at} short message shown on both screens
    settings: { autoAdvance: true, countdown: 10, karaokeSuffix: true },
  };
}

/**
 * Capitalise the first letter of each word when it is lowercase ("dancing queen" -> "Dancing Queen").
 * Other letters are left alone, so "ABBA" and "McFly" stay as typed.
 */
export function capitalizeWords(text) {
  return text.replace(/(^|[\s(\[\-/"“«])(\p{Ll})/gu, (_, before, letter) => before + letter.toUpperCase());
}

function tidy(entry) {
  if (entry === null || entry === undefined) return entry;
  return { ...entry, title: capitalizeWords(entry.title ?? ""), artist: capitalizeWords(entry.artist ?? "") };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return defaults();
    const saved = JSON.parse(raw);
    const base = defaults();
    const state = { ...base, ...saved, settings: { ...base.settings, ...saved.settings } };
    // Also fix entries saved before this rule existed.
    state.queue = state.queue.map(tidy);
    state.history = state.history.map(tidy);
    state.now = tidy(state.now);
    return state;
  } catch {
    return defaults();
  }
}

const listeners = new Set();

function emit(state) {
  for (const cb of listeners) cb(state);
}

window.addEventListener("storage", (e) => {
  if (e.key === KEY || e.key === null) emit(load());
});

/** Subscribe to state changes (own changes and the other page's). Fires once immediately. */
export function subscribe(cb) {
  listeners.add(cb);
  cb(load());
  return () => listeners.delete(cb);
}

// fn mutates the state; returning false means "nothing changed, don't save".
function update(fn) {
  const state = load();
  if (fn(state) === false) return;
  localStorage.setItem(KEY, JSON.stringify(state));
  emit(state);
}

function countdownEnd(s) {
  return s.settings.autoAdvance ? Date.now() + s.settings.countdown * 1000 : null;
}

// Move on to the next person in the queue (or to idle if there is nobody left).
function advance(s, status) {
  if (s.now !== null) {
    s.history.push({ ...s.now, status, endedAt: Date.now() });
  }
  s.now = s.queue.shift() ?? null;
  s.paused = false;
  if (s.now === null) {
    s.phase = "idle";
    s.introEndsAt = null;
  } else {
    s.phase = "intro";
    s.introEndsAt = countdownEnd(s);
  }
}

export const actions = {
  /** Register someone. If nothing is going on, their intro starts right away. */
  add(entry) {
    update((s) => {
      s.queue.push({ ...tidy(entry), id: crypto.randomUUID(), addedAt: Date.now() });
      if (s.phase === "idle") advance(s, null);
    });
  },

  /** End of the intro: start the video. */
  go() {
    update((s) => {
      if (s.phase !== "intro") return false;
      s.phase = "playing";
      s.paused = false;
      s.introEndsAt = null;
    });
  },

  /** The video finished (called by the TV). `id` guards against stale events. */
  ended(id) {
    update((s) => {
      if (s.phase !== "playing" || s.now?.id !== id) return false;
      advance(s, "played");
    });
  },

  /** Skip the current song (during the intro or while playing). */
  skip() {
    update((s) => {
      if (s.now === null) return false;
      advance(s, "skipped");
    });
  },

  /** Intro: hold / resume the countdown. Playing: pause / resume the video. */
  togglePause() {
    update((s) => {
      if (s.now === null) return false;
      s.paused = !s.paused;
      if (s.phase === "intro") s.introEndsAt = s.paused ? null : countdownEnd(s);
    });
  },

  /** Restart the intro countdown (used when the TV is unlocked by a click). */
  restartCountdown() {
    update((s) => {
      if (s.phase !== "intro" || s.paused) return false;
      s.introEndsAt = countdownEnd(s);
    });
  },

  /** The TV page was reloaded mid-song: replay the intro instead of resuming blindly. */
  recover() {
    update((s) => {
      if (s.phase !== "playing") return false;
      s.phase = "intro";
      s.paused = false;
      s.introEndsAt = s.settings.autoAdvance ? Date.now() + 3000 : null;
    });
  },

  remove(id) {
    update((s) => {
      s.queue = s.queue.filter((e) => e.id !== id);
    });
  },

  move(id, delta) {
    update((s) => {
      const i = s.queue.findIndex((e) => e.id === id);
      const j = i + delta;
      if (i === -1 || j < 0 || j >= s.queue.length) return false;
      [s.queue[i], s.queue[j]] = [s.queue[j], s.queue[i]];
    });
  },

  /** Put an entry at the front of the queue. */
  playNext(id) {
    update((s) => {
      const i = s.queue.findIndex((e) => e.id === id);
      if (i <= 0) return false;
      s.queue.unshift(...s.queue.splice(i, 1));
    });
  },

  setSettings(patch) {
    update((s) => {
      s.settings = { ...s.settings, ...patch };
      if (s.phase === "intro" && !s.paused) s.introEndsAt = countdownEnd(s);
    });
  },

  notify(text) {
    update((s) => {
      s.notice = { text, at: Date.now() };
    });
  },

  clearHistory() {
    update((s) => {
      s.history = [];
    });
  },

  /** Wipe everything (queue, current song, history). Settings are kept. */
  resetAll() {
    update((s) => {
      const settings = s.settings;
      Object.assign(s, defaults(), { settings });
    });
  },
};

// The API key is kept apart from the shared state.
export function getApiKey() {
  return localStorage.getItem(API_KEY) ?? "";
}

export function setApiKey(key) {
  const trimmed = key.trim();
  if (trimmed === "") localStorage.removeItem(API_KEY);
  else localStorage.setItem(API_KEY, trimmed);
}
