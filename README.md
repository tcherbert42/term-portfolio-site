# term-portfolio-site
A terminal-style web portfolio

## Stack
Vite + TypeScript (no framework), plain CSS. The live design is a framed terminal column in IBM Plex Mono with ice-blue text, self-hosted via `@fontsource/ibm-plex-mono`. CRT effects (scanlines, glow, flicker, curved glass) are still in `src/style.css` but switched off; adding `data-effects="on"` to `<html>` turns them on.

## Develop
```sh
npm install
npm run dev      # http://localhost:5173/term-portfolio-site/
npm run build    # outputs static files to dist/
```

Commands live in `src/main.ts` (`register({...})`); the effects live in `src/style.css`.

## Deploy
Every push to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`:
https://tcherbert42.github.io/term-portfolio-site/

The boot-screen version is generated from git at build time (`vite.config.ts`):
`v<MAJOR.MINOR>.<commit count> (<short sha>)`, with `-dirty` for uncommitted local changes.

## Design debug panel (dev only)
`npm run dev` shows a debug panel (toggle with the `` ` `` key) for comparing design themes, fonts, text colors, menu styles and CRT effects. Choices are saved in your browser's localStorage. The panel lives in `src/debug/` and is excluded from production builds.

## Boot splash
On load, the ASCII art in `src/assets/springCastle.txt` is drawn line by line, held for about a second, then cleared before the boot text. Any key, click or tap skips it. To change the logo, replace that file; the text size adjusts to fit the screen (`.splash` in `src/style.css` assumes about 115 columns × 51 lines).
