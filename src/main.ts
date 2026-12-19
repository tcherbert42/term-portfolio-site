import "@fontsource/ibm-plex-mono/400.css";
import "./style.css";
import castleArt from "./assets/springCastle.txt?raw";

type Command = {
  name: string;
  description: string;
  run: () => void | Promise<void>;
};

// Layout: #terminal > .column > [.frame > [output, menu], prompt]
// .column and .frame are unstyled by default; themes can use them
// (e.g. to center the content or draw a border around it).
const term = document.getElementById("terminal") as HTMLElement;
const column = document.createElement("div");
column.className = "column";
const frame = document.createElement("div");
frame.className = "frame";
const output = document.createElement("div");
frame.append(output);
column.append(frame);
term.append(column);

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, reducedMotion ? 0 : ms));

// ---------- Output helpers ----------

function scrollToBottom() {
  term.scrollTop = term.scrollHeight;
}

function print(text = "", className = ""): HTMLElement {
  const line = document.createElement("div");
  line.className = `line ${className}`.trim();
  line.textContent = text;
  output.append(line);
  scrollToBottom();
  return line;
}

async function typeLink(label: string, url: string, speed = 6) {
  await typeUrl(`  ${label.padEnd(10)}`, url, speed);
}

// Types `prefix` followed by a clickable url on one line.
async function typeUrl(prefix: string, url: string, speed = 6) {
  const line = print("");
  const text = document.createTextNode("");
  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  line.append(text, a);
  await typeInto(text, prefix, speed);
  await typeInto(a, url, speed);
  scrollToBottom();
}

// Appends `str` to a node one character at a time.
async function typeInto(node: Node, str: string, speed: number) {
  for (const ch of str) {
    node.textContent += ch;
    if (ch !== " ") await sleep(speed);
  }
}

async function typeLine(text: string, className = "", speed = 12) {
  const line = print("", className);
  for (const ch of text) {
    line.textContent += ch;
    if (ch !== " ") await sleep(speed);
  }
  scrollToBottom();
}

// ---------- Menu bar ----------
// A single live menu that sits directly above the prompt, so it never gets
// lost in the scrollback. ←/→ or ↑/↓ moves the highlight, Enter on an empty
// prompt runs it, and clicking an item runs it too.

const MENU = ["about", "projects", "contact", "help"];

const dock = document.createElement("div");
dock.className = "dock";

// Look 1: highlight bar —  [about]  projects  contact  help   ←/→ + enter
const bar = document.createElement("div");
bar.className = "dock__bar";
const barItems = MENU.map((name, idx) => {
  const item = document.createElement("span");
  item.className = "dock__item";
  item.textContent = name;
  bar.append(item);
  return item;
});
const dockHint = document.createElement("span");
dockHint.className = "dock__hint dim";
dockHint.textContent = "←/→ + enter";
bar.append(dockHint);

// Look 2: hotkey line —  Press [1] about, [2] projects, [3] contact, [4] help.
// Which look shows is chosen in CSS by <html data-menu="...">.
const keys = document.createElement("div");
keys.className = "dock__keys";
keys.append("Press ");
const keyItems = MENU.map((name, idx) => {
  const item = document.createElement("span");
  item.className = "dock__key";
  item.textContent = `[${idx + 1}] ${name}`;
  keys.append(item, idx < MENU.length - 1 ? ", " : ".");
  return item;
});

dock.append(bar, keys);

const menuItems = [barItems, keyItems];
for (const items of menuItems) {
  items.forEach((item, idx) => {
    item.addEventListener("mouseenter", () => setActive(idx));
    item.addEventListener("click", () => execute(MENU[idx]));
  });
}

let activeIndex = 0;
let dockVisible = true;

function setActive(i: number) {
  activeIndex = (i + MENU.length) % MENU.length;
  for (const items of menuItems) {
    items.forEach((el, idx) => el.classList.toggle("is-active", idx === activeIndex));
  }
}
setActive(0);

// ---------- Commands ----------

const commands: Record<string, Command> = {};
function register(cmd: Command) {
  commands[cmd.name] = cmd;
}

register({
  name: "about",
  description: "who am I",
  run: async () => {
    await typeLine("Hi, welcome to my terminal-style portfolio.");
    await typeLine("(Placeholder — real bio coming soon.)", "dim");
  },
});

// ---- Edit these lists to update the "projects" section ----
type Project = { name: string; url: string };

// Projects you own.
const PROJECTS: Project[] = [
  { name: "term-portfolio-site", url: "https://github.com/tcherbert42/term-portfolio-site" },
  { name: "project-two (placeholder)", url: "https://github.com/tcherbert42/project-two" },
  { name: "project-three (placeholder)", url: "https://github.com/tcherbert42/project-three" },
];

// Projects you don't own but have contributed to.
const FEATURED_ON: Project[] = [
  { name: "some-org/some-repo (placeholder)", url: "https://github.com/some-org/some-repo" },
];

async function printProjectList(items: Project[]) {
  const width = String(items.length).length;
  for (const [i, p] of items.entries()) {
    const num = `${i + 1}.`.padStart(width + 1);
    await typeLine(`  ${num} ${p.name}`, "", 6);
    await typeUrl(`  ${" ".repeat(width + 2)}`, p.url);
  }
}

register({
  name: "projects",
  description: "things I've built",
  run: async () => {
    await typeLine("Projects:", "dim");
    await printProjectList(PROJECTS);
    print();
    await typeLine("Featured on:", "dim");
    await printProjectList(FEATURED_ON);
  },
});

register({
  name: "contact",
  description: "github, linkedin, etc.",
  run: async () => {
    await typeLine("Links:", "dim");
    await typeLink("github", "https://github.com/tcherbert42");
    await typeLink("linkedin", "https://www.linkedin.com/in/thomas-herbert-3i/");
  },
});

register({
  name: "help",
  description: "list commands",
  run: async () => {
    for (const c of Object.values(commands)) {
      await typeLine(`  ${c.name.padEnd(10)} ${c.description}`, "", 6);
    }
  },
});

register({
  name: "menu",
  description: "show/hide the menu bar",
  run: async () => {
    dockVisible = !dockVisible;
    dock.hidden = !dockVisible;
    await typeLine(dockVisible ? "menu bar on." : "menu bar off. Type 'menu' to bring it back.", "dim");
  },
});

register({
  name: "clear",
  description: "clear the screen",
  run: () => {
    output.replaceChildren();
  },
});

// ---------- Prompt + input ----------

const PROMPT = "guest@portfolio:~$ ";

const promptEl = document.createElement("div");
promptEl.className = "prompt";
const promptLabel = document.createElement("span");
promptLabel.textContent = PROMPT;
const typed = document.createElement("span");
typed.className = "prompt__input-text";
const cursor = document.createElement("span");
cursor.className = "cursor";
promptEl.append(promptLabel, typed, cursor);

const input = document.createElement("input");
input.className = "hidden-input";
input.autocapitalize = "off";
input.autocomplete = "off";
input.spellcheck = false;
input.setAttribute("aria-label", "terminal input");

let busy = false;
const history: string[] = [];

async function execute(raw: string) {
  if (busy) return;
  const name = raw.trim().toLowerCase();
  print(PROMPT + raw);
  input.value = "";
  typed.textContent = "";
  if (!name) return;

  history.push(name);
  const cmd = commands[name];
  busy = true;
  promptEl.style.visibility = "hidden";
  dock.style.visibility = "hidden";
  try {
    if (cmd) await cmd.run();
    else await typeLine(`command not found: ${name}. Type 'help'.`);
  } finally {
    busy = false;
    promptEl.style.visibility = "";
    dock.style.visibility = "";
    print();
    scrollToBottom();
    input.focus();
  }
}

input.addEventListener("input", () => {
  typed.textContent = input.value;
  scrollToBottom();
});

input.addEventListener("keydown", (e) => {
  const empty = input.value === "";
  if (e.key === "Enter") {
    e.preventDefault();
    // Empty Enter selects the highlighted menu item.
    execute(empty && dockVisible ? MENU[activeIndex] : input.value);
  } else if ((e.key === "ArrowLeft" || e.key === "ArrowUp") && empty && dockVisible) {
    e.preventDefault();
    setActive(activeIndex - 1);
  } else if ((e.key === "ArrowRight" || e.key === "ArrowDown") && empty && dockVisible) {
    e.preventDefault();
    setActive(activeIndex + 1);
  } else if (empty && /^[1-9]$/.test(e.key) && Number(e.key) <= MENU.length) {
    // Number keys on an empty prompt run that menu item: [1] about, [2] projects, ...
    e.preventDefault();
    setActive(Number(e.key) - 1);
    execute(MENU[Number(e.key) - 1]);
  } else if (e.key === "Tab") {
    e.preventDefault();
    const match = Object.keys(commands).find((c) => c.startsWith(input.value.toLowerCase()));
    if (match && input.value) {
      input.value = match;
      typed.textContent = match;
    }
  }
});

// Keep focus on the hidden input so typing always lands in the terminal,
// but don't steal focus when the user is selecting text.
// Elements marked data-keep-focus (like the dev debug panel) are left alone.
document.addEventListener("click", (e) => {
  if ((e.target as Element | null)?.closest("[data-keep-focus]")) return;
  if (!window.getSelection()?.toString()) input.focus();
});

// ---------- Boot ----------

// ---------- Splash ----------
// Draws the castle logo line by line, holds it, then clears the screen.
// Any key, click or tap skips straight to the boot text.

async function splash() {
  const lines = castleArt.replace(/\s+$/, "").split("\n");
  const art = document.createElement("pre");
  art.className = "splash";
  art.setAttribute("aria-hidden", "true"); // decorative; keep it out of screen readers
  column.hidden = true;
  term.prepend(art);

  let skipped = false;
  let wake = () => {};
  const skip = () => {
    skipped = true;
    wake();
  };
  const events = ["keydown", "pointerdown"] as const;
  events.forEach((ev) => window.addEventListener(ev, skip, { once: true }));
  // A sleep that ends early when the visitor skips.
  const wait = (ms: number) =>
    new Promise<void>((r) => {
      const t = setTimeout(r, ms);
      wake = () => {
        clearTimeout(t);
        r();
      };
    });

  // Lay out every line up front (invisible) so the art never shifts
  // position while it draws, then reveal one line at a time.
  const rows = lines.map((line) => {
    const row = document.createElement("span");
    row.className = "splash__line";
    row.textContent = line + "\n";
    art.append(row);
    return row;
  });
  for (const row of rows) {
    if (skipped) break;
    row.classList.add("is-drawn");
    if (!reducedMotion) await wait(28);
  }
  if (!skipped) await wait(1100);

  events.forEach((ev) => window.removeEventListener(ev, skip));
  art.remove();
  column.hidden = false;
}

async function boot() {
  await splash();
  await typeLine(`PORTFOLIO-OS ${__APP_VERSION__}`, "", 20);
  await typeLine("Memory check ......... OK", "dim", 8);
  await typeLine("Loading modules ...... OK", "dim", 8);
  print();
  await typeLine("Welcome. Pick an option from the menu below, or type 'help'.");
  print();
  frame.append(dock);
  column.append(promptEl);
  document.body.append(input);
  input.focus();
  scrollToBottom();
}

boot();

// Design debug panel: local dev server only. Vite replaces
// import.meta.env.DEV with false in production builds, so this import and
// everything in src/debug/ is left out of the GitHub Pages site.
if (import.meta.env.DEV) {
  import("./debug/debug");
}
