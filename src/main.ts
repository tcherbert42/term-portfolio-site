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

// ---------- Menu ----------

let menuItems: HTMLLIElement[] = [];
let activeIndex = 0;

function setActive(i: number) {
  if (!menuItems.length) return;
  activeIndex = (i + menuItems.length) % menuItems.length;
  menuItems.forEach((el, idx) => el.classList.toggle("is-active", idx === activeIndex));
}

function printMenu() {
  // Only the most recently printed menu is interactive.
  menuItems.forEach((el) => el.classList.remove("is-active"));
  const list = document.createElement("ul");
  list.className = "menu";
  menuItems = MENU.map((name, idx) => {
    const li = document.createElement("li");
    li.className = "menu__item";
    li.textContent = name;
    li.addEventListener("mouseenter", () => setActive(idx));
    li.addEventListener("click", () => execute(name));
    list.append(li);
    return li;
  });
  output.append(list);
  setActive(0);
  print("Use ↑/↓ + Enter, click, or type a command.", "dim");
}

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
  description: "show the menu again",
  run: () => printMenu(),
});

register({
  name: "clear",
  description: "clear the screen",
  run: () => {
    output.replaceChildren();
    menuItems = [];
  },
});

const MENU = ["about", "projects", "contact", "help"];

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
  try {
    if (cmd) await cmd.run();
    else print(`command not found: ${name}. Type 'help'.`);
  } finally {
    busy = false;
    promptEl.style.visibility = "";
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
    execute(empty && menuItems.length ? MENU[activeIndex] : input.value);
  } else if (e.key === "ArrowUp" && empty) {
    e.preventDefault();
    setActive(activeIndex - 1);
  } else if (e.key === "ArrowDown" && empty) {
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
  await typeLine("Welcome. Select an option:");
  printMenu();
  print();
  term.append(promptEl);
  document.body.append(input);
  input.focus();
  scrollToBottom();
}

boot();
