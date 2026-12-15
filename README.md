# term-portfolio-site
A terminal-style web portfolio

## Stack
Vite + TypeScript (no framework). The CRT effect is pure CSS: scanlines, glow, flicker, vignette and a power-on animation. The font is VT323, self-hosted via `@fontsource/vt323`.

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
