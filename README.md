<div align="center">

# Level Up RPG (Codewash)

**An educational RPG for kids where reading, maths and spelling become boss fights, rescued from a legacy codebase and put back under control.**

![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=black)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-rolldown--vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-39-47848F?logo=electron&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-4-6E9F18?logo=vitest&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.19-339933?logo=node.js&logoColor=white)

<img src="docs/assets/main-menu.png" alt="Main menu: skill cards carousel" width="85%">

</div>

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Usage](#usage)
- [Available commands](#available-commands)
- [Code quality work](#code-quality-work)
- [Troubleshooting](#troubleshooting)
- [Team](#team)
- [Context](#context)

## Overview

**Level Up RPG** is a desktop/browser game that turns learning activities into a Minecraft-styled RPG.
Each **skill card** (Reading, Math, Writing, Cleaning, Memory, Patterns) is a small mini-game: complete
the challenge to damage the mob on the card, earn XP, level up, and eventually face the skill's boss
(Ender Dragon, Wither, Warden...). Progress, badges and achievements are saved per player profile.

This repository is the **Codewash** project: we received the game as a working but unmaintained legacy
codebase (tag `baseline`) and our job is to **stabilise, measure and clean it up** without breaking it.
Most of the application code is the version received; what we add is tooling, tests, documentation and
incremental refactoring, all tracked in a [technical debt register](docs/DEBT.md) and the
[changelog](CHANGELOG.md).

## Features

### Gameplay

| Skill card     | In-game name       | Challenge                                                                        |
| -------------- | ------------------ | -------------------------------------------------------------------------------- |
| **Reading**    | Enchanting Table   | Read the word on screen **out loud**: speech recognition checks it (Web Speech API) |
| **Math**       | Redstone           | Solve arithmetic expressions such as `(4 + 2) x 3`                               |
| **Writing**    | Crafting Table     | Spell the name of the item shown                                                 |
| **Cleaning**   | Chest Management   | A real-life chore: tidy up, then a parent validates it to earn the reward        |
| **Memory**     | Match n' Hatch     | Flip cards and find matching pairs to hatch creatures for your farm              |
| **Patterns**   | Logic Building     | Watch a sequence of axolotls and repeat it (Simon-style)                         |

- **Mob and boss progression**: hostile mobs, mini-bosses and bosses with HP bars and XP rewards.
- **Adjustable difficulty** per skill, unlocked as the player progresses (7 difficulty tiers).
- **Hearts / lives** display and a **random Phantom event**: a phantom flies across the screen every few
  minutes, and catching it awards a bonus level.
- **Sound design**: background music, mob sounds and axolotl notes, with separate music and SFX volumes.

### Progression and personalisation

- **Multiple player profiles** with their own name, levels and save data, plus a **parent mode** protected
  by a verification question (parents also validate Cleaning chores).
- **Rank badges** (Wood, Stone, Gold, Iron, Emerald, Diamond, Netherite, Obsidian...) per skill.
- **19 achievements** with unlock toasts, shown in an achievements panel.
- **Themes and cosmetics**: theme selection (Minecraft by default; K-Pop, Pokemon and Spy themes are defined
  in the game data) and unlockable animated card borders (Lava, Frost, Nether Portal, Live Wire...).
- **Local persistence**: everything is saved in `localStorage`, no server and no account needed.

## Screenshots

| Reading battle (voice)                                  | Math battle                                       |
| ------------------------------------------------------- | ------------------------------------------------- |
| ![Reading battle](docs/assets/reading-battle.png)       | ![Math battle](docs/assets/math-battle.png)       |
| **Writing battle**                                      | **Patterns (Simon-style)**                        |
| ![Writing battle](docs/assets/writing-battle.png)       | ![Patterns game](docs/assets/patterns-game.png)   |
| **Memory (Match n' Hatch)**                             | **Achievements**                                  |
| ![Memory game](docs/assets/memory-game.png)             | ![Achievements](docs/assets/achievements.png)     |
| **Profiles and audio settings**                         | **Themes and cosmetics**                          |
| ![Settings and profiles](docs/assets/settings-profiles.png) | ![Themes and cosmetics](docs/assets/themes-cosmetics.png) |

## Tech stack

| Layer           | Tools                                                                                   |
| --------------- | --------------------------------------------------------------------------------------- |
| UI              | React 19, Tailwind CSS 4 (via PostCSS), `lucide-react` icons                            |
| Build / dev     | Vite (`rolldown-vite` 7.2.5)                                                            |
| Desktop         | Electron 39, packaged with `electron-builder` (portable Windows `.exe`)                 |
| Browser APIs    | Web Speech API (`webkitSpeechRecognition`) for the reading game, `localStorage` for saves |
| Tests           | Vitest 4, Testing Library, jsdom, `@vitest/coverage-v8`                                 |
| Code quality    | ESLint 9, Prettier 3, husky + lint-staged pre-commit hook, `scripts/metrics.mjs`        |

## Project structure

```
.
├── electron/main.cjs       Electron entry point (creates the window, loads dist/index.html)
├── index.html              Vite HTML entry
├── src/
│   ├── App.jsx             Main component: game state, persistence, game logic
│   ├── main.jsx            React entry point
│   ├── components/
│   │   ├── skills/         SkillCard: every mini-game lives here
│   │   ├── drawers/        Menu (achievements), Settings, Cosmetics side panels
│   │   ├── modals/         Bug report and reset modals
│   │   ├── profile/        Profile cards
│   │   ├── ui/             Toasts, hearts, auras, parental verification, global styles
│   │   └── PhantomEvent.jsx
│   ├── constants/          Game data (skills, mobs, themes, ranks), achievements, asset paths
│   ├── utils/              Game helpers, achievements, mob display, sound manager (+ *.test.js)
│   └── test/setup.js       Vitest setup
├── public/assets/          Sprites, badges, sounds and theme images (served as-is)
├── scripts/
│   ├── setup.sh            One-shot setup for Linux / macOS
│   └── metrics.mjs         Quality metrics report for any git ref
├── docs/                   Debt register, metrics reports, midterm snapshot, microphone feature notes
├── screenshots/            Original full-resolution screenshots
└── CHANGELOG.md            Changes since the received version
```

## Getting started

### Prerequisites

| Tool    | Version                          | Check           |
| ------- | -------------------------------- | --------------- |
| Node.js | **>= 20.19** (`.nvmrc` pins 20)  | `node -v`       |
| npm     | bundled with Node.js             | `npm -v`        |
| git     | any                              | `git --version` |

A Chromium-based browser (Chrome, Edge...) is needed for the voice-based Reading game in the browser
version; the Electron build embeds Chromium.

### Install

```bash
git clone https://github.com/mathis091/codewash-epitech.git
cd codewash-epitech

# Linux / macOS: checks the Node version, then runs `npm ci`
./scripts/setup.sh

# Windows (or any OS)
npm ci
```

### Run

```bash
npm run dev     # browser version with hot reload on http://localhost:5173
npm start       # production build, then opens the desktop (Electron) app
```

## Usage

1. Drag the 3D carousel to pick a **skill card** and press its action button
   (`ENCHANT!`, `CALCULATE!`, `CRAFT!`, `ORGANIZE!`, `MATCH!`, `SOLVE!`).
2. Complete the challenge to deal damage. When the mob's HP reaches zero you gain XP and the card levels up.
3. For **Reading**, allow microphone access and say the word displayed; the mic button toggles listening,
   and a "Skip / Manual Success" link is available. Details in
   [docs/MICROPHONE_FEATURE.md](docs/MICROPHONE_FEATURE.md).
4. Open the **Settings** (gear icon) to switch profile, enable parent mode, adjust volumes or reset a
   profile; the **sparkle icon** opens themes and cosmetics; the **menu** icon shows achievements.

### Where is the save data?

Progress is stored in `localStorage` (keys such as `heroSkills_*`, `currentProfile_v1`):

- **Browser (`npm run dev`)**: per origin, so `localhost:5173` has its own save. Clear it from the
  browser DevTools (Application, Local Storage).
- **Electron (`npm start`)**: in `~/.config/eliott-rpg-game/` on Linux, `%APPDATA%\eliott-rpg-game\` on
  Windows. Move that folder away to start from a clean save.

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
| `npm run format:check`           | Checks formatting without writing                                        |
| `npm test`                       | Runs all tests once                                                      |
| `npm run test:watch`             | Re-runs the tests on every change                                        |
| `npm run test:coverage`          | Tests + coverage report in `coverage/`                                   |
| `npm run electron:build`         | Builds the portable Windows `.exe` (`LevelUpRPG-Portable.exe`) into `release/` |
| `node scripts/metrics.mjs <ref>` | Markdown quality-metrics report for a git ref (needs git, Node and perl) |

A pre-commit hook (husky + lint-staged) runs ESLint and Prettier on staged files automatically.

## Code quality work

The Codewash approach is "measure first, then refactor":

- **Baseline metrics** of the received code (`docs/metrics/`): lines of code, cyclomatic complexity,
  duplication (jscpd), bundle size, static asset size, `npm audit`, test coverage.
- **Technical debt register** ([docs/DEBT.md](docs/DEBT.md)): every debt item has an ID (`D01`...), a
  risk score, a linked GitHub issue and a status; a frozen midterm snapshot lives in `docs/midterm/`.
- **Characterization tests** (Vitest) pin down the current behaviour of `gameUtils`, `achievementUtils`,
  `mobDisplayUtils` and `soundManager` before any refactoring, with an 80 % line threshold on each file.
- **Formatting and linting** enforced on every commit.

## Troubleshooting

- **Electron exits immediately with a sandbox error** (`chrome-sandbox ... is owned by root and has mode 4755`):
  some Linux distributions restrict unprivileged user namespaces. For local development only, run
  `npm run build && npx electron . --no-sandbox`.
- **`npm ci` fails with an engine or syntax error**: your Node.js is too old. Install Node 20.19+
  (`nvm install && nvm use` reads `.nvmrc`).
- **Port 5173 already in use**: Vite picks the next free port and prints it, or run `npm run dev -- --port 3000`.
- **Microphone does not work**: use a Chromium-based browser and allow microphone access
  (see [docs/MICROPHONE_FEATURE.md](docs/MICROPHONE_FEATURE.md)).

## Team

| Contributor    | GitHub                                     |
| -------------- | ------------------------------------------ |
| Mathis Monnin  | [@mathis091](https://github.com/mathis091) |
| Flaureanne     | -                                          |

The game itself was received as an existing codebase (tag `baseline`); the history of this repository
covers the Codewash maintenance work.

## Context

This is a student project from **Epitech Montpellier** (Bachelor, promo 2028), carried out as a
third-year innovation and engineering module. The goal is not to build a new product but to take over a
real legacy application and improve its maintainability in a measurable way: setup, documentation, tests,
metrics and debt-driven refactoring. Game names and visual themes refer to third-party franchises and are
used here for educational purposes only.
