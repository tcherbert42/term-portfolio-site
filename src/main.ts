import "@fontsource/vt323";
import "./style.css";

type Command = {
  name: string;
  description: string;
  run: () => void | Promise<void>;
};

const term = document.getElementById("terminal") as HTMLElement;
const output = document.createElement("div");
term.append(output);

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

function printLink(label: string, url: string) {
  printUrl(`  ${label.padEnd(10)}`, url);
}

// Prints `prefix` followed by a clickable url on one line.
function printUrl(prefix: string, url: string) {
  const line = print(prefix);
  const a = document.createElement("a");
  a.href = url;
  a.textContent = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  line.append(a);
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
const menuItems: HTMLSpanElement[] = MENU.map((name, idx) => {
  const item = document.createElement("span");
  item.className = "dock__item";
  item.textContent = name;
  item.addEventListener("mouseenter", () => setActive(idx));
  item.addEventListener("click", () => execute(name));
  dock.append(item);
  return item;
});
const dockHint = document.createElement("span");
dockHint.className = "dock__hint dim";
dockHint.textContent = "←/→ + enter";
dock.append(dockHint);

let activeIndex = 0;
let dockVisible = true;

function setActive(i: number) {
  activeIndex = (i + menuItems.length) % menuItems.length;
  menuItems.forEach((el, idx) => el.classList.toggle("is-active", idx === activeIndex));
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
    printUrl(`  ${" ".repeat(width + 2)}`, p.url);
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
    printLink("github", "https://github.com/tcherbert42");
    printLink("linkedin", "https://www.linkedin.com/in/thomas-herbert-3i/");
  },
});

register({
  name: "help",
  description: "list commands",
  run: () => {
    for (const c of Object.values(commands)) {
      print(`  ${c.name.padEnd(10)} ${c.description}`);
    }
  },
});

register({
  name: "menu",
  description: "show/hide the menu bar",
  run: () => {
    dockVisible = !dockVisible;
    dock.hidden = !dockVisible;
    print(dockVisible ? "menu bar on." : "menu bar off. Type 'menu' to bring it back.", "dim");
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
    else print(`command not found: ${name}. Type 'help'.`);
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
document.addEventListener("click", () => {
  if (!window.getSelection()?.toString()) input.focus();
});

// ---------- Boot ----------

async function boot() {
  await sleep(500); // let the power-on animation play
  await typeLine(`PORTFOLIO-OS ${__APP_VERSION__}`, "", 20);
  await typeLine("Memory check ......... OK", "dim", 8);
  await typeLine("Loading modules ...... OK", "dim", 8);
  print();
  await typeLine("Welcome. Pick an option from the menu below, or type 'help'.");
  print();
  term.append(dock, promptEl);
  document.body.append(input);
  input.focus();
  scrollToBottom();
}

boot();
