// Colour themes. The choice is stored in localStorage and applied as <html data-theme="...">,
// so the control page, the guide and the TV screen all follow it (the `storage` event keeps
// open windows in sync).

import { t } from "./i18n.js";

const KEY = "karaoke.theme";

/** `a` and `b` are the two colours shown in the swatch. */
export const THEMES = [
  { id: "green", label: "theme.green", a: "#4ade80", b: "#050505" },
  { id: "purple", label: "theme.purple", a: "#ff4f9a", b: "#7c5cff" },
  { id: "yellow", label: "theme.yellow", a: "#ffd426", b: "#d9480f" },
  { id: "blue", label: "theme.blue", a: "#29c5ff", b: "#0a1f55" },
  { id: "christmas", label: "theme.christmas", a: "#ff5c5c", b: "#0f5a3c" },
  { id: "newyear", label: "theme.newyear", a: "#e5252f", b: "#ffd24a" },
];

export function getTheme() {
  const saved = localStorage.getItem(KEY);
  return THEMES.some((th) => th.id === saved) ? saved : "green";
}

export function applyTheme() {
  document.documentElement.dataset.theme = getTheme();
}

export function setTheme(id) {
  if (THEMES.some((th) => th.id === id)) localStorage.setItem(KEY, id);
  applyTheme();
}

window.addEventListener("storage", (e) => {
  if (e.key === KEY) applyTheme();
});

/** Mount the round swatch + dropdown into `container`. */
export function mountThemePicker(container) {
  const menu = document.createElement("div");
  menu.className = "theme-menu";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "swatch";
  button.setAttribute("aria-haspopup", "true");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-label", t("theme.title"));

  const panel = document.createElement("div");
  panel.className = "theme-panel";
  panel.hidden = true;
  function render() {
    const current = THEMES.find((th) => th.id === getTheme());
    button.style.background = `linear-gradient(135deg, ${current.a} 50%, ${current.b} 50%)`;
    for (const opt of panel.querySelectorAll(".theme-opt")) {
      opt.setAttribute("aria-checked", String(opt.dataset.theme === getTheme()));
    }
  }

  for (const th of THEMES) {
    const opt = document.createElement("button");
    opt.type = "button";
    opt.className = "theme-opt";
    opt.dataset.theme = th.id;
    opt.setAttribute("role", "menuitemradio");
    opt.style.background = `linear-gradient(135deg, ${th.a} 50%, ${th.b} 50%)`;
    opt.setAttribute("aria-label", t(th.label));
    opt.addEventListener("click", () => {
      setTheme(th.id);
      render();
    });
    panel.append(opt);
  }

  function setOpen(open) {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  }
  button.addEventListener("click", () => setOpen(panel.hidden));
  document.addEventListener("click", (e) => {
    if (!panel.hidden && e.target.closest(".theme-menu") === null) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) {
      setOpen(false);
      button.focus();
    }
  });
  window.addEventListener("storage", render);

  menu.append(button, panel);
  container.append(menu);
  render();
}

applyTheme();
