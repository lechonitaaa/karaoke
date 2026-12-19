# 🎤 Karaoke queue

A small static web app for a karaoke night. People sign up on the host computer, and a TV
connected to it plays their YouTube video when it's their turn. Between songs the TV shows who
sings next. No build step, no backend, no dependencies.

```
 laptop screen                         TV screen
┌──────────────────────┐      ┌────────────────────────────┐
│ control.html         │      │ tv.html                    │
│ sign-ups, queue,     │ ───▶ │ intro card → YouTube video │
│ skip / pause / go    │      │ → next intro card → …      │
└──────────────────────┘      └────────────────────────────┘
        shared through localStorage (same browser profile)
```

## Requirements

- A computer with **Python 3** (only used to serve the files locally) and a modern browser
  (Chrome, Edge, Safari or Firefox).
- A second screen / TV connected to the computer.
- Internet access (YouTube).
- Optional but recommended: a browser profile signed in to **YouTube Premium** so the embedded
  player has no ads.
- Optional: a YouTube Data API key to search YouTube inside the app (see below).

## Run it

```sh
git clone https://github.com/lechonitaaa/karaoke.git
cd karaoke
./start.sh
```

`start.sh` serves the folder on `http://localhost:8000` and opens the control page in your default
browser. It must be served over `http://localhost`: opening the HTML files directly (`file://`)
breaks the YouTube player.

- `./start.sh --no-open` starts the server without opening the browser.
- If port 8000 is busy the script says so and stops. Use another port with `PORT=8080 ./start.sh`
  (then use that port in the URLs, and add it to the API key's allowed referrers).
- Stop the server with `Ctrl+C`.

## Set up the room (5 minutes, before the guests arrive)

1. Open **http://localhost:8000/control.html** in a browser window on the laptop screen.
2. Click **Open TV screen ↗**. A second window opens (`tv.html`).
3. Drag that window onto the TV and **click once inside it**. The browser only allows sound after
   a click; the click also switches that window to fullscreen. Press `F` to toggle fullscreen.
4. Test it: add one song, wait for the countdown, check that you hear the video on the TV, then
   press **Skip** and **Reset the whole night** in Settings.

Both windows must be in the **same browser profile** (they talk to each other through
`localStorage`). If you use a Premium account, sign in to YouTube in that profile first.

## Operate it during the night

The app also has an in-app guide (English and French): click **? Guide** in the header of the control page.

### Adding a song (control page, left)

1. Type **who is singing**, the **song title** and the **artist**.
2. Pick the video, either way:
   - **Search** — the query is pre-filled from title and artist, and "karaoke karafun" is added
     automatically (untick the box to turn that off). Click a result to select it (see "Playability check" below). Needs an API
     key (see below).
   - **Paste a link** — search on YouTube yourself, paste the URL, click **Use link**. The app
     checks that the video can be embedded and refuses it otherwise.
3. Optional: **Start at (seconds)** skips a long intro on the video.
4. Click **Add to the queue**.

If nothing is going on, the first person's intro appears on the TV right away. Everyone else
joins the queue in order of arrival.

### What the TV does

1. Shows an **intro card**: names, song title, artist, a countdown, and who sings after them.
2. Plays the video when the countdown reaches zero (or when you press **Go now** in manual mode).
3. Shows a short "now singing" banner at the start of the video, and keeps a small "Next" box in the
   top-right corner (who sings next and which song) while the video plays. It disappears when
   nobody is waiting. YouTube's own captions are always switched off; lyrics that are part of
   a karaoke video's picture can't be removed.
4. When the video ends, shows the next intro card. After the last person it shows
   "That was the last song – who's next?" and does nothing more.
5. If a video can't be played, it skips it, shows a message on both screens, and moves on.

### Playability check (when you pick a video)

When you click a search result or use a pasted link, the app first loads that video in a hidden
YouTube player, exactly like the TV would. This takes about a second.

- If it plays: it becomes the selected video.
- If YouTube refuses it (removed, embedding blocked, …): it is greyed out as "not playable" with
  the reason, the other results stay on screen, and you pick another one. You find out now, not
  when the singers are on stage.
- If YouTube gives no answer in 10 seconds (bad connection): the video is accepted with a
  warning.

### Host controls (control page, right)

| Control | What it does |
|---------|--------------|
| **Go now** | Ends the intro countdown and starts the video |
| **Pause / Hold** | While playing: pauses the video. During an intro: holds the countdown until you resume |
| **Skip** | Skips the current singer (intro or playing) and goes to the next one |
| Queue **▲ ▼** | Move someone earlier or later |
| Queue **⤒** | "Sing next": put them at the front |
| Queue **✕** | Remove them |
| **Played** | List of finished and skipped songs, with **Export to Excel (.xlsx)** to keep the night's playlist |

### Settings

Open them with the **⚙ Settings** button in the header of the control page; the dropdown closes
when you click elsewhere or press `Esc`. Changes apply immediately.

- **Start songs automatically after a countdown** — on by default (10 s). Switch it off for
  manual mode: each intro waits until you press **Go now**.
- **Countdown** — seconds between the intro card and the video (3–120).
- **YouTube Data API key** — enables in-app search.
- **Reset the whole night** — erases the queue, current song and played list.

### TV keyboard shortcuts (with the TV window focused)

| Key | Action |
|-----|--------|
| `Space` | During an intro: start now. While playing: pause / resume |
| `N` | Skip the current song |
| `F` | Toggle fullscreen |

## Search inside the app (optional)

Without a key everything still works: people paste links. For search inside the app:

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project and enable
   **YouTube Data API v3**.
2. Create an API key. Restrict it to that API and to the HTTP referrer `http://localhost:8000/*`.
3. Paste the key in **Settings → YouTube Data API key** and click **Save key**.

The key is stored only in this browser (`localStorage`), never in the repository. Each search
costs 100 quota units; the default limit of 10,000 per day is about 100 searches. Results are
limited to videos that allow embedding, so they play on the TV.

## How it works

- `tv.html` + `js/tv.js` own the YouTube IFrame Player. The player's `ENDED` event advances the
  queue. This page performs all side effects (playing, countdown).
- `control.html` + `js/control.js` only change shared state.
- `js/store.js` holds all state and transitions (`idle → intro → playing → next…`). State lives
  in `localStorage`, so it survives refreshes, and the `storage` event keeps both windows in sync.
- `js/youtube.js` has link parsing, the Data API search, the oEmbed check, and the IFrame API
  loader.

There is no server-side state: data stays in the browser of the host computer.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| TV stays on "Click anywhere to start the night" | Click once inside the TV window |
| TV shows a YouTube error / blank player | You're probably on `file://`. Use `./start.sh` and `http://localhost:8000` |
| "Can't be played here: embedding disabled by the owner" | The owner blocked embedding. Pick another version of the song |
| "YouTube refused to play on this page (error 153)" for **every** video | The browser isn't sending the page address to YouTube. Open the app at `http://localhost:8000` (not `127.0.0.1` or a LAN address), turn off referrer-blocking privacy extensions or Brave Shields for it, or use Chrome |
| Control and TV don't react to each other | Use the same browser profile and the same address (`localhost:8000`) on both |
| Ads before songs | The browser profile isn't signed in to YouTube Premium |
| Search says "API key not valid" or quota exceeded | Check the key and its referrer restriction, or fall back to pasting links |
| TV page was refreshed mid-song | The singer's intro replays, then the video restarts |
| Something is badly stuck | Settings → **Reset the whole night**, or clear `localhost:8000` site data |

## Ideas for later

- Let guests sign up from their phone (needs a small backend and a QR code).
- Fair rotation so one person can't queue five songs in a row.
- Show lyrics or a "next up" ticker while a song plays.

## Visit counter

Every page loads the [GoatCounter](https://www.goatcounter.com) script, which counts page views anonymously (no cookies, no personal data), on the shared `jessicarouillon` counter. Each view is recorded with the site's address in front of the path (for example `karaoke.jessicarouillon.com/guide`) so several apps can share one counter. It ignores `localhost`. Remove the `<script data-goatcounter=...>` line at the end of `index.html`, `control.html`, `guide.html` and `tv.html` to turn it off.
