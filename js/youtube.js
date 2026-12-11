// YouTube helpers: link parsing, search (Data API v3), oEmbed lookup, IFrame API loader.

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
    throw Object.assign(new Error("This video can't be embedded in other sites."), { code: "NOT_EMBEDDABLE" });
  }
  if (res.status === 404 || res.status === 400) {
    throw Object.assign(new Error("Video not found."), { code: "NOT_FOUND" });
  }
  if (!res.ok) throw new Error(`oEmbed failed (${res.status})`);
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
    throw new Error(data.error?.message ?? `YouTube search failed (${res.status})`);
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
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => reject(new Error("Could not load the YouTube player (offline?)."));
    document.head.append(script);
  });
  return apiPromise;
}
