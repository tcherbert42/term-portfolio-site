// Dev-only design debug panel. Loaded from main.ts only when running
// `npm run dev`; never included in the production build.
//
// A "theme" is a full design preset (layout, colors, font, effects); "live"
// is exactly what the production site looks like. Font,
// color, menu and effects can each be overridden on top of any theme so you
// can mix and match. Choices are saved in localStorage.

import "@fontsource/vt323";
import "@fontsource/dejavu-mono/400.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/share-tech-mono/400.css";
import "@fontsource/courier-prime/400.css";
import "./themes.css";
import "./panel.css";

type MenuStyle = "bar" | "keys";
type Option = { id: string; label: string };

type Layout = "framed" | "classic";
type Theme = Option & { layout: Layout; menu: MenuStyle; effects: boolean };
const THEMES: Theme[] = [
  { id: "live", label: "Live site", layout: "framed", menu: "bar", effects: false },
  { id: "framed", label: "Framed (screenshot)", layout: "framed", menu: "keys", effects: false },
  { id: "phosphor", label: "Phosphor (original)", layout: "classic", menu: "bar", effects: true },
  { id: "amber", label: "Amber", layout: "classic", menu: "bar", effects: true },
  { id: "green", label: "Green screen", layout: "classic", menu: "bar", effects: true },
];

// Each font carries its own size: VT323 runs small, so it needs bigger type.
type Font = Option & { family: string; size: string };
const FONTS: Font[] = [
  { id: "vt323", label: "VT323", family: '"VT323"', size: "clamp(18px, 2.4vw, 26px)" },
  { id: "dejavu", label: "DejaVu Mono", family: '"DejaVu Mono"', size: "clamp(14px, 1.3vw, 17px)" },
  { id: "plex", label: "IBM Plex Mono", family: '"IBM Plex Mono"', size: "clamp(14px, 1.4vw, 17px)" },
  { id: "sharetech", label: "Share Tech Mono", family: '"Share Tech Mono"', size: "clamp(15px, 1.7vw, 20px)" },
  { id: "courier", label: "Courier Prime", family: '"Courier Prime"', size: "clamp(14px, 1.5vw, 18px)" },
];

type Color = Option & { fg: string };
const COLORS: Color[] = [
  { id: "white", label: "White", fg: "#f2f2f2" },
  { id: "soft", label: "Soft white", fg: "#dcdcdc" },
  { id: "green", label: "Phosphor green", fg: "#7dff9a" },
  { id: "amber", label: "Amber", fg: "#ffb33a" },
  { id: "ice", label: "Ice blue", fg: "#cfe6ff" },
];

type State = {
  theme: string;
  font: string; // "" = theme default
  color: string;
  menu: string;
  effects: string; // "" | "on" | "off"
  open: boolean;
};

const STORAGE_KEY = "debug:design";
const DEFAULTS: State = { theme: "live", font: "", color: "", menu: "", effects: "", open: true };

function load(): State {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") };
  } catch {
    return { ...DEFAULTS };
  }
}

let state = load();
const root = document.documentElement;

function apply() {
  const theme = THEMES.find((t) => t.id === state.theme) ?? THEMES[0];
  root.dataset.theme = theme.id;
  root.dataset.layout = theme.layout;
  root.dataset.menu = state.menu || theme.menu;
  const effects = state.effects ? state.effects === "on" : theme.effects;
  root.dataset.effects = effects ? "on" : "off";

  const font = FONTS.find((f) => f.id === state.font);
  if (font) {
    root.style.setProperty("--font", `${font.family}, ui-monospace, monospace`);
    root.style.setProperty("--font-size", font.size);
  } else {
    root.style.removeProperty("--font");
    root.style.removeProperty("--font-size");
  }

  const color = COLORS.find((c) => c.id === state.color);
  if (color) {
    root.style.setProperty("--fg", color.fg);
    root.style.setProperty("--fg-dim", `color-mix(in srgb, ${color.fg} 58%, black)`);
  } else {
    root.style.removeProperty("--fg");
    root.style.removeProperty("--fg-dim");
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ---------- Panel ----------

const panel = document.createElement("aside");
panel.className = "debug";
panel.dataset.keepFocus = "";
panel.setAttribute("aria-label", "Design debug panel");

const toggle = document.createElement("button");
toggle.className = "debug__toggle";
toggle.type = "button";
toggle.title = "Toggle with the ` key";

const body = document.createElement("div");
body.className = "debug__body";

function select(label: string, key: keyof State, options: Option[], defaultLabel?: string) {
  const row = document.createElement("label");
  row.className = "debug__row";
  row.append(label);
  const el = document.createElement("select");
  if (defaultLabel) el.add(new Option(defaultLabel, ""));
  for (const o of options) el.add(new Option(o.label, o.id));
  el.value = String(state[key]);
  el.addEventListener("change", () => {
    (state[key] as string) = el.value;
    apply();
  });
  row.append(el);
  body.append(row);
  return el;
}

const selects = [
  select("Theme", "theme", THEMES),
  select("Font", "font", FONTS, "Theme default"),
  select("Text color", "color", COLORS, "Theme default"),
  select("Menu", "menu", [
    { id: "bar", label: "Highlight bar" },
    { id: "keys", label: "Press [1] hotkeys" },
  ], "Theme default"),
  select("CRT effects", "effects", [
    { id: "on", label: "On" },
    { id: "off", label: "Off" },
  ], "Theme default"),
];

const actions = document.createElement("div");
actions.className = "debug__actions";
const reset = document.createElement("button");
reset.type = "button";
reset.textContent = "Reset all";
reset.addEventListener("click", () => {
  state = { ...DEFAULTS, open: state.open };
  selects.forEach((el, i) => (el.value = i === 0 ? state.theme : ""));
  apply();
});
const replay = document.createElement("button");
replay.type = "button";
replay.textContent = "Replay boot";
replay.addEventListener("click", () => location.reload());
actions.append(reset, replay);

const note = document.createElement("p");
note.className = "debug__note";
note.textContent = "Dev server only. Saved in this browser. Press ` to hide.";
body.append(actions, note);

panel.append(toggle, body);
document.body.append(panel);

function setOpen(open: boolean) {
  state.open = open;
  panel.classList.toggle("is-open", open);
  toggle.textContent = open ? "debug ▾" : "debug ▸";
  toggle.setAttribute("aria-expanded", String(open));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

toggle.addEventListener("click", () => setOpen(!state.open));

// ` toggles the panel from anywhere (and isn't typed into the terminal).
document.addEventListener(
  "keydown",
  (e) => {
    if (e.key === "`" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(!state.open);
    }
  },
  true,
);

setOpen(state.open);
apply();
