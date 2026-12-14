// YouTube helpers: link parsing, search (Data API v3), oEmbed lookup, IFrame API loader.

import { t } from "./i18n.js";

const ID_RE = /^[\w-]{11}$/;

/** Extract the 11-character video id from a YouTube URL (or a bare id). Returns null if none. */
export function parseVideoId(input) {
  const text = input.trim();
  if (ID_RE.test(text)) return text;
  let url;
  try {
    url = new URL(text.includes("://") ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  let id = null;
  if (host === "youtu.be") {
    id = url.pathname.slice(1).split("/")[0];
  } else if (host === "youtube.com" || host === "music.youtube.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/);
      id = m?.[1] ?? null;
    }
  }
  return id !== null && ID_RE.test(id) ? id : null;
}

export function thumbUrl(videoId) {
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
}

export function watchUrl(videoId) {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

function decodeEntities(text) {
  const el = document.createElement("textarea");
  el.innerHTML = text;
  return el.value;
}

/**
 * Look a video up through oEmbed (no API key needed).
 * Throws an Error whose `code` is NOT_FOUND or NOT_EMBEDDABLE when the video can't be used.
 */
export async function fetchOEmbed(videoId) {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(videoId))}`;
  const res = await fetch(url);
  if (res.status === 401 || res.status === 403) {
    throw Object.assign(new Error(t("yt.notEmbeddable")), { code: "NOT_EMBEDDABLE" });
  }
  if (res.status === 404 || res.status === 400) {
    throw Object.assign(new Error(t("yt.notFound")), { code: "NOT_FOUND" });
  }
  if (!res.ok) throw new Error(t("yt.oembedFailed", { status: res.status }));
  const data = await res.json();
  return { videoId, videoTitle: data.title, channel: data.author_name };
}

/** Search embeddable videos with the YouTube Data API v3 (costs 100 quota units per call). */
export async function searchVideos(query, apiKey) {
  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    videoEmbeddable: "true",
    videoSyndicated: "true",
    maxResults: "8",
    q: query,
    key: apiKey,
  });
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message ?? t("yt.searchFailed", { status: res.status }));
  }
  return data.items.map((item) => ({
    videoId: item.id.videoId,
    videoTitle: decodeEntities(item.snippet.title),
    channel: decodeEntities(item.snippet.channelTitle),
  }));
}

let apiPromise = null;

/** Load the YouTube IFrame Player API once; resolves with the global `YT`. */
export function loadYouTubeApi() {
  if (apiPromise !== null) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    if (window.YT?.Player !== undefined) {
      resolve(window.YT);
      return;
    }
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      apiPromise = null; // allow a retry once the network is back
      script.remove();
      reject(new Error(t("yt.loadFailed")));
    };
    document.head.append(script);
  });
  return apiPromise;
}

/** i18n key describing a YouTube player error code, or null if unknown. */
export function playerErrorKey(code) {
  const keys = { 2: "err.2", 5: "err.5", 100: "err.100", 101: "err.embed", 150: "err.embed", 153: "err.referrer" };
  return keys[code] ?? null;
}

// ---------- playability check ----------
// Cues the video in a hidden player (no sound, no playback). The player fires the same errors it
// would fire on the TV (video removed, embedding blocked, referrer rejected), so we can tell the
// host right when the song is picked instead of when the singers are on stage.

let checkerPromise = null;
let pendingCheck = null; // {videoId, settle}
let checkChain = Promise.resolve();

function ensureChecker() {
  if (checkerPromise !== null) return checkerPromise;
  checkerPromise = loadYouTubeApi().then(
    (YT) =>
      new Promise((resolve) => {
        const host = document.createElement("div");
        host.className = "yt-checker";
        host.setAttribute("aria-hidden", "true");
        const slot = document.createElement("div");
        host.append(slot);
        document.body.append(host);

        // A late CUED event from a previous (timed-out) check must not validate the current one,
        // so a success has to match the current video id. After a failed cue the player may still
        // report the previous id, so errors are accepted for whatever check is pending.
        const player = new YT.Player(slot, {
          width: "200",
          height: "113",
          playerVars: { controls: 0, playsinline: 1, origin: location.origin },
          events: {
            onReady: () => resolve(player),
            onStateChange: (e) => {
              if (e.data !== YT.PlayerState.CUED || pendingCheck === null) return;
              const id = player.getVideoData?.().video_id;
              if (!id || id === pendingCheck.videoId) pendingCheck.settle({ ok: true });
            },
            onError: (e) => {
              if (pendingCheck !== null) pendingCheck.settle({ ok: false, code: e.data });
            },
          },
        });
      }),
  );
  checkerPromise.catch(() => {
    checkerPromise = null;
  });
  return checkerPromise;
}

/**
 * Check that the YouTube player accepts this video on this page.
 * Resolves with {ok: true}, {ok: false, code} (YouTube player error code), or {ok: null} if the
 * check could not be completed (timeout / player not loadable). Never rejects.
 */
export function checkPlayable(videoId, timeoutMs = 10000) {
  const run = async () => {
    let player;
    try {
      // Don't wait forever if the player can't load (offline, blocked network).
      const giveUp = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), timeoutMs));
      player = await Promise.race([ensureChecker(), giveUp]);
    } catch {
      return { ok: null };
    }
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        pendingCheck = null;
        resolve({ ok: null });
      }, timeoutMs);
      pendingCheck = {
        videoId,
        settle: (result) => {
          clearTimeout(timer);
          pendingCheck = null;
          resolve(result);
        },
      };
      player.cueVideoById(videoId);
    });
  };
  const result = checkChain.then(run);
  checkChain = result.then(
    () => {},
    () => {},
  );
  return result;
}
