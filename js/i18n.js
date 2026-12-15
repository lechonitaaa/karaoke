// Tiny i18n: English (default) and French. The chosen language is stored in
// localStorage so the control page and the TV page always agree.

const LANG_KEY = "karaoke.lang";
export const LANGS = { en: "English", fr: "Français" };

const STRINGS = {
  en: {
    "home.control": "Control (laptop screen)",
    "home.tv": "TV screen",
    "app.title": "Karaoke night",
    "control.pageTitle": "Karaoke – Control",
    "tv.pageTitle": "Karaoke – TV",
    "lang.label": "Language",
    "openTv": "Open TV screen ↗",
    "add.title": "Add a song",
    "add.names": "Who is singing?",
    "add.namesPh": "Anna & Tom",
    "add.song": "Song title",
    "add.songPh": "Dancing Queen",
    "add.artist": "Artist",
    "add.artistPh": "ABBA",
    "add.pick": "Pick the YouTube video",
    "add.searchPh": "Search YouTube…",
    "add.searchAria": "Search YouTube",
    "add.search": "Search",
    "add.suffix": "Add “karaoke karafun” to the search",
    "add.linkPh": "…or paste a YouTube link",
    "add.linkAria": "YouTube link",
    "add.useLink": "Use link",
    "add.start": "Start at (seconds, optional)",
    "add.submit": "Add to the queue",
    "add.preview": "Preview on YouTube ↗",
    "add.change": "Change",
    "add.added": "Added: {names}",
    "search.needTitle": "Type a song title first.",
    "search.noKey": "No API key set (see Settings). Use the button below to search on YouTube, then paste the link.",
    "search.onYoutube": "Search on YouTube ↗",
    "search.searching": "Searching…",
    "search.none": "No embeddable results – try other words.",
    "search.failed": "Search failed: {msg}",
    "link.invalid": "That doesn't look like a YouTube link.",
    "link.checking": "Checking the video…",
    "link.pickAnother": "{msg} Pick another one.",
    "link.unverified": "Could not verify this video – it may not play on the TV.",
    "link.fallbackTitle": "YouTube video {id}",
    "now.title": "On stage",
    "now.nobody": "Nobody on stage.",
    "now.intro": "Next up on the TV",
    "now.playing": "Singing now",
    "now.hold": "On hold",
    "now.paused": "Paused",
    "btn.go": "▶ Go now",
    "btn.pause": "⏸ Pause",
    "btn.hold": "⏸ Hold",
    "btn.resume": "▶ Resume",
    "btn.skip": "⏭ Skip",
    "queue.title": "Queue",
    "queue.empty": "Nobody is waiting.",
    "queue.up": "Move up",
    "queue.down": "Move down",
    "queue.next": "Sing next",
    "queue.remove": "Remove",
    "history.title": "Played",
    "history.skipped": "skipped",
    "history.export": "Export to Excel (.xlsx)",
    "history.clear": "Clear",
    "history.confirmClear": "Clear the list of played songs?",
    "csv.singers": "Singers",
    "csv.title": "Title",
    "csv.artist": "Artist",
    "csv.video": "Video",
    "csv.status": "Status",
    "status.played": "played",
    "status.skipped": "skipped",
    "settings.title": "Settings",
    "settings.auto": "Start songs automatically after a countdown",
    "settings.countdown": "Countdown (seconds)",
    "settings.key": "YouTube Data API key (enables in-app search)",
    "theme.title": "Design",
    "theme.green": "Green & black",
    "theme.purple": "Purple & pink (original)",
    "theme.yellow": "Festive yellow",
    "theme.blue": "Electric blue",
    "theme.christmas": "Christmas",
    "theme.newyear": "Chinese New Year",
    "guide.link": "Guide",
    "guide.back": "← Control page",
    "guide.pageTitle": "Karaoke – Guide",
    "settings.getKey": "Open Google Cloud Console ↗",
    "settings.helpAria": "How to get an API key",
    "help.title": "How to get a key (free, about 5 minutes)",
    "help.s1": "Open the Google Cloud console and create a project (or pick one).",
    "help.s2": "Go to APIs & Services → Library, search “YouTube Data API v3” and click Enable.",
    "help.s3": "Go to APIs & Services → Credentials → Create credentials → API key.",
    "help.s4": "Open the new key and restrict it: API restrictions → YouTube Data API v3; Website restrictions → add this page’s address, for example https://karaoke.jessicarouillon.com/*",
    "help.s5": "Copy the key, paste it above and click Save key.",
    "settings.saveKey": "Save key",
    "settings.noKey": "No key: paste links only.",
    "settings.hasKey": "Key saved: in-app search enabled.",
    "settings.reset": "Reset the whole night",
    "settings.confirmReset": "Reset the whole night? The queue, the current song and the history will be erased.",
    "tv.eyebrow": "🎤 Karaoke night",
    "tv.idleTitle": "Sign up on the computer to get on the list!",
    "tv.lastSong": "That was the last song – who's next?",
    "tv.addAnother": "Add another song on the computer.",
    "tv.upNext": "Up next",
    "tv.then": "Then: {names} – {title}",
    "tv.nextCorner": "Next",
    "tv.onHold": "On hold",
    "tv.waiting": "Waiting for the host…",
    "tv.starting": "Starting in {n}",
    "tv.unlockTitle": "Click anywhere to start the night",
    "tv.unlockSub": "The browser needs one click before it may play sound. This also goes fullscreen (F toggles it).",
    "tv.cantPlay": "\"{title}\" can't be played ({reason}) – skipped.",
    "err.2": "invalid video",
    "err.5": "player error",
    "err.100": "video removed or private",
    "err.embed": "embedding disabled by the owner",
    "err.referrer": "YouTube refused to play on this page (error 153) – check the browser's privacy / referrer settings",
    "err.other": "error {code}",
    "check.checking": "Checking that it plays on the TV…",
    "check.failed": "✗ Can't be played here: {reason}. Pick another one.",
    "check.unverified": "Could not check this video (no answer from YouTube) – it may not play on the TV.",
    "check.bad": "✗ not playable",
    "yt.notEmbeddable": "This video can't be embedded in other sites.",
    "yt.notFound": "Video not found.",
    "yt.oembedFailed": "oEmbed failed ({status})",
    "yt.searchFailed": "YouTube search failed ({status})",
    "yt.loadFailed": "Could not load the YouTube player (offline?).",
  },
  fr: {
    "home.control": "Contrôle (écran de l'ordinateur)",
    "home.tv": "Écran TV",
    "app.title": "Soirée karaoké",
    "control.pageTitle": "Karaoké – Contrôle",
    "tv.pageTitle": "Karaoké – TV",
    "lang.label": "Langue",
    "openTv": "Ouvrir l'écran TV ↗",
    "add.title": "Ajouter une chanson",
    "add.names": "Qui chante ?",
    "add.namesPh": "Anna & Tom",
    "add.song": "Titre de la chanson",
    "add.songPh": "Dancing Queen",
    "add.artist": "Artiste",
    "add.artistPh": "ABBA",
    "add.pick": "Choisir la vidéo YouTube",
    "add.searchPh": "Rechercher sur YouTube…",
    "add.searchAria": "Rechercher sur YouTube",
    "add.search": "Rechercher",
    "add.suffix": "Ajouter « karaoke karafun » à la recherche",
    "add.linkPh": "…ou coller un lien YouTube",
    "add.linkAria": "Lien YouTube",
    "add.useLink": "Utiliser le lien",
    "add.start": "Début à (secondes, facultatif)",
    "add.submit": "Ajouter à la file",
    "add.preview": "Aperçu sur YouTube ↗",
    "add.change": "Changer",
    "add.added": "Ajouté : {names}",
    "search.needTitle": "Saisissez d'abord un titre de chanson.",
    "search.noKey": "Aucune clé API (voir Réglages). Utilisez le bouton ci-dessous pour chercher sur YouTube, puis collez le lien.",
    "search.onYoutube": "Chercher sur YouTube ↗",
    "search.searching": "Recherche…",
    "search.none": "Aucun résultat lisible – essayez d'autres mots.",
    "search.failed": "Échec de la recherche : {msg}",
    "link.invalid": "Ceci ne ressemble pas à un lien YouTube.",
    "link.checking": "Vérification de la vidéo…",
    "link.pickAnother": "{msg} Choisissez-en une autre.",
    "link.unverified": "Impossible de vérifier cette vidéo – elle ne sera peut-être pas lue sur la TV.",
    "link.fallbackTitle": "Vidéo YouTube {id}",
    "now.title": "Sur scène",
    "now.nobody": "Personne sur scène.",
    "now.intro": "Prochain sur la TV",
    "now.playing": "Chante en ce moment",
    "now.hold": "En attente",
    "now.paused": "En pause",
    "btn.go": "▶ C'est parti",
    "btn.pause": "⏸ Pause",
    "btn.hold": "⏸ Attendre",
    "btn.resume": "▶ Reprendre",
    "btn.skip": "⏭ Passer",
    "queue.title": "File d'attente",
    "queue.empty": "Personne n'attend.",
    "queue.up": "Monter",
    "queue.down": "Descendre",
    "queue.next": "Chanter ensuite",
    "queue.remove": "Retirer",
    "history.title": "Déjà passés",
    "history.skipped": "passé",
    "history.export": "Exporter vers Excel (.xlsx)",
    "history.clear": "Effacer",
    "history.confirmClear": "Effacer la liste des chansons passées ?",
    "csv.singers": "Chanteurs",
    "csv.title": "Titre",
    "csv.artist": "Artiste",
    "csv.video": "Vidéo",
    "csv.status": "Statut",
    "status.played": "chantée",
    "status.skipped": "passée",
    "settings.title": "Réglages",
    "settings.auto": "Lancer les chansons automatiquement après un compte à rebours",
    "settings.countdown": "Compte à rebours (secondes)",
    "settings.key": "Clé API YouTube Data (active la recherche intégrée)",
    "theme.title": "Design",
    "theme.green": "Vert et noir",
    "theme.purple": "Violet et rose (original)",
    "theme.yellow": "Jaune festif",
    "theme.blue": "Bleu électrique",
    "theme.christmas": "Noël",
    "theme.newyear": "Nouvel An chinois",
    "guide.link": "Guide",
    "guide.back": "← Page de contrôle",
    "guide.pageTitle": "Karaoké – Guide",
    "settings.getKey": "Ouvrir Google Cloud Console ↗",
    "settings.helpAria": "Comment obtenir une clé API",
    "help.title": "Comment obtenir une clé (gratuit, environ 5 minutes)",
    "help.s1": "Ouvrez la console Google Cloud et créez un projet (ou choisissez-en un).",
    "help.s2": "Allez dans API et services → Bibliothèque, cherchez « YouTube Data API v3 » et cliquez sur Activer.",
    "help.s3": "Allez dans API et services → Identifiants → Créer des identifiants → Clé API.",
    "help.s4": "Ouvrez la nouvelle clé et restreignez-la : Restrictions de l’API → YouTube Data API v3 ; Restrictions relatives aux sites web → ajoutez l’adresse de cette page, par exemple https://karaoke.jessicarouillon.com/*",
    "help.s5": "Copiez la clé, collez-la ci-dessus et cliquez sur Enregistrer la clé.",
    "settings.saveKey": "Enregistrer la clé",
    "settings.noKey": "Pas de clé : liens à coller uniquement.",
    "settings.hasKey": "Clé enregistrée : recherche intégrée activée.",
    "settings.reset": "Réinitialiser toute la soirée",
    "settings.confirmReset": "Réinitialiser toute la soirée ? La file, la chanson en cours et l'historique seront effacés.",
    "tv.eyebrow": "🎤 Soirée karaoké",
    "tv.idleTitle": "Inscrivez-vous sur l'ordinateur pour passer au micro !",
    "tv.lastSong": "C'était la dernière chanson – à qui le tour ?",
    "tv.addAnother": "Ajoutez une autre chanson sur l'ordinateur.",
    "tv.upNext": "À suivre",
    "tv.then": "Ensuite : {names} – {title}",
    "tv.nextCorner": "Ensuite",
    "tv.onHold": "En attente",
    "tv.waiting": "En attente de l'animateur…",
    "tv.starting": "Début dans {n}",
    "tv.unlockTitle": "Cliquez n'importe où pour lancer la soirée",
    "tv.unlockSub": "Le navigateur exige un clic avant de jouer du son. Cela passe aussi en plein écran (F pour basculer).",
    "tv.cantPlay": "« {title} » ne peut pas être lue ({reason}) – passée.",
    "err.2": "vidéo invalide",
    "err.5": "erreur du lecteur",
    "err.100": "vidéo supprimée ou privée",
    "err.embed": "intégration désactivée par le propriétaire",
    "err.referrer": "YouTube refuse la lecture sur cette page (erreur 153) – vérifiez les réglages de confidentialité / référent du navigateur",
    "err.other": "erreur {code}",
    "check.checking": "Vérification que la vidéo passe sur la TV…",
    "check.failed": "✗ Lecture impossible ici : {reason}. Choisissez-en une autre.",
    "check.unverified": "Vérification impossible (pas de réponse de YouTube) – la vidéo ne passera peut-être pas sur la TV.",
    "check.bad": "✗ non lisible",
    "yt.notEmbeddable": "Cette vidéo ne peut pas être intégrée à d'autres sites.",
    "yt.notFound": "Vidéo introuvable.",
    "yt.oembedFailed": "Échec d'oEmbed ({status})",
    "yt.searchFailed": "Échec de la recherche YouTube ({status})",
    "yt.loadFailed": "Impossible de charger le lecteur YouTube (hors ligne ?).",
  },
};

export function getLang() {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved in LANGS) return saved;
  return navigator.language?.toLowerCase().startsWith("fr") ? "fr" : "en";
}

export function setLang(lang) {
  if (lang in LANGS) localStorage.setItem(LANG_KEY, lang);
}

/** Translate `key`, replacing `{name}` placeholders from `vars`. */
export function t(key, vars = {}) {
  const text = STRINGS[getLang()][key] ?? STRINGS.en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ""));
}

/**
 * Fill every element marked data-i18n (text), data-i18n-placeholder,
 * data-i18n-aria and data-i18n-title, and set <html lang> and <title>.
 */
export function applyStatic() {
  document.documentElement.lang = getLang();
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const [attr, data] of [["placeholder", "i18nPlaceholder"], ["aria-label", "i18nAria"], ["title", "i18nTitle"]]) {
    for (const el of document.querySelectorAll(`[data-${data.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}]`)) {
      el.setAttribute(attr, t(el.dataset[data]));
    }
  }
  const title = document.querySelector("title[data-i18n]");
  if (title) document.title = t(title.dataset.i18n);
}

/** Add a language <select> to `container`. Reloads the page when the language changes. */
export function mountLangPicker(container) {
  const select = document.createElement("select");
  select.className = "lang-select";
  select.setAttribute("aria-label", t("lang.label"));
  for (const [code, name] of Object.entries(LANGS)) {
    const opt = new Option(name, code);
    opt.selected = code === getLang();
    select.append(opt);
  }
  select.addEventListener("change", () => {
    setLang(select.value);
    location.reload();
  });
  container.append(select);
}

// Keep other open pages (e.g. the TV) in sync when the language changes.
window.addEventListener("storage", (e) => {
  if (e.key === LANG_KEY) location.reload();
});
