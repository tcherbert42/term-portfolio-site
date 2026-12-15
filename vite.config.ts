import { execSync } from "node:child_process";
import { defineConfig } from "vite";

// Run a git command, falling back gracefully if git isn't available.
function git(cmd: string, fallback: string): string {
  try {
    return execSync(`git ${cmd}`, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return fallback;
  }
}

// Version shown in the boot sequence: v<MAJOR.MINOR>.<commit count> (<short sha>)
// Bump the MAJOR.MINOR part by hand for big milestones.
const BASE_VERSION = "0.1";
const commitCount = git("rev-list --count HEAD", "0");
const sha = git("rev-parse --short HEAD", "unknown");
const dirty = git("status --porcelain", "") !== "" ? "-dirty" : "";
const APP_VERSION = `v${BASE_VERSION}.${commitCount} (${sha}${dirty})`;

export default defineConfig({
  // Served from https://tcherbert42.github.io/term-portfolio-site/
  // Change to "/" if you move to a custom domain or a <user>.github.io repo.
  base: "/term-portfolio-site/",
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
});
