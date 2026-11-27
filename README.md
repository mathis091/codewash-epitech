# Level Up RPG (CodeWash)

An educational mini-game RPG for kids: each "skill card" (reading, maths, logic, crafting…) is a small
game where you defeat a mob to level up. Built with **React 19 + Vite + Tailwind**, shipped as a desktop
app with **Electron** (a portable Windows `.exe` in the original delivery).

![Main menu](screenshots/image1.png)

> This repository is a legacy codebase that we are stabilising and cleaning up (Epitech _CodeWash_ project).
> The code you see is mostly the received version; see `docs/` for the documentation we add along the way.

## Prerequisites

| Tool    | Version                                 | Check           |
| ------- | --------------------------------------- | --------------- |
| Node.js | **>= 20.19** (CI uses 20, see `.nvmrc`) | `node -v`       |
| npm     | comes with Node.js                      | `npm -v`        |
| git     | any                                     | `git --version` |

Tested on Linux (Arch, Node 22). On Windows/macOS the same `npm` commands apply.

## Quick start (Linux / macOS)

```bash
git clone <repo-url> codewash && cd codewash
./scripts/setup.sh      # checks Node, then runs `npm ci`
npm start               # builds and opens the desktop (Electron) app
```

Prefer working in the browser while developing:

```bash
npm run dev             # http://localhost:5173, hot reload
```

On Windows, run `npm ci` instead of `./scripts/setup.sh`.

## Available commands

| Command                          | What it does                                                             |
| -------------------------------- | ------------------------------------------------------------------------ |
| `./scripts/setup.sh`             | Checks the Node version and installs the exact dependencies (`npm ci`)   |
| `npm run dev`                    | Vite dev server with hot reload (browser)                                |
| `npm start`                      | Production build + launch in Electron (alias of `electron:dev`)          |
| `npm run build`                  | Production build into `dist/`                                            |
| `npm run preview`                | Serves the `dist/` build in the browser                                  |
| `npm run lint`                   | ESLint                                                                   |
| `npm run format`                 | Formats the whole repo with Prettier                                     |
| `npm run format:check`           | Checks formatting without writing (used by CI)                           |
| `npm test`                       | Runs all tests once                                                      |
| `npm run test:watch`             | Re-runs the tests on every change                                        |
| `npm run test:coverage`          | Tests + coverage report in `coverage/` (used by CI)                      |
| `npm run electron:build`         | Builds the portable Windows `.exe` into `release/` (Windows target only) |
| `node scripts/metrics.mjs <ref>` | Quality metrics report of a git ref (see [docs/DEBT.md](docs/DEBT.md))   |

A pre-commit hook (husky + lint-staged) runs ESLint and Prettier on staged files automatically.

## Project layout

```
electron/main.cjs     Electron entry point (window creation, loads dist/index.html)
src/App.jsx           Main component: game state, persistence, game logic (very large, see debt register)
src/components/       UI: skill cards, drawers (menu/settings/cosmetics), modals, profile
src/constants/        Game data, achievements, asset paths
src/utils/            Game helpers, achievements, sound manager
public/assets/        Images, sounds and themes (served as-is)
docs/                 Project documentation (debt register: docs/DEBT.md, metrics: docs/metrics/)
.github/workflows/    CI (lint, format, build), Windows .exe build (on tags), Epitech mirror
```

## Where is the save data?

Progress is stored in the browser's `localStorage` (keys such as `heroSkills_*`, `currentProfile_v1`):

- **Browser (`npm run dev`)**: per origin, so `localhost:5173` has its own save. Clear it from the
  browser DevTools (Application → Local Storage).
- **Electron (`npm start`)**: in `~/.config/eliott-rpg-game/` on Linux
  (`%APPDATA%\eliott-rpg-game\` on Windows). Move that folder away to start from a clean save.

## Troubleshooting

- **Electron exits immediately with a sandbox error** (`chrome-sandbox ... is owned by root and has mode 4755`):
  some distributions (e.g. Ubuntu >= 23.10) restrict unprivileged user namespaces. For local development
  only, run `npm run build && npx electron . --no-sandbox`.
- **`npm ci` fails with an engine/syntax error**: your Node.js is too old. Install Node 20.19+
  (`nvm install && nvm use` reads `.nvmrc`).
- **Port 5173 already in use**: Vite picks the next free port and prints it; or run `npm run dev -- --port 3000`.
- **Microphone / reading game**: it relies on the Web Speech API (`webkitSpeechRecognition`), see
  [docs/MICROPHONE_FEATURE.md](docs/MICROPHONE_FEATURE.md). It needs a Chromium-based browser and
  microphone permission.
