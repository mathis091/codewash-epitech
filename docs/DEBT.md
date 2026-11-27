# Technical debt register

Living document: what is wrong with the codebase, how bad it is, and how we plan to deal with it.
Technical debt here means every gap between the code as it is and the code as it should be to evolve
it at a reasonable cost; it is not limited to functional bugs.

How to use it:

- Every item has a stable ID (`D01`…) and, once created, a GitHub issue. Every refactoring PR
  references the item it addresses and updates its **Status** here (`Open`, `In progress`, `Done`,
  `Won't fix`).
- New debt, found or introduced, is added as soon as it is known, with the next free ID.
- After each major refactoring, measure again (see [Metrics](#1-metrics)) and add a column.
- The state at the midterm review is frozen in [`docs/midterm/`](midterm/DEBT.md) and never edited:
  compare against it to show what changed.
- File and line references point to `main` at `85c62e9` (code as received, Prettier-formatted).

Contents: [1. Metrics](#1-metrics) · [2. Code map](#2-code-map) · [3. Scoring rules](#3-scoring-rules) ·
[4. Risk matrix](#4-risk-matrix) · [5. Register](#5-register) · [6. Item details](#6-item-details) ·
[7. Attack plan](#7-attack-plan) · [8. Residual debt](#8-residual-debt)

## 1. Metrics

Measured with `scripts/metrics.mjs` (tools and pinned versions are listed in each report). Each
snapshot is a generated report in [`docs/metrics/`](metrics/), never edited by hand.

| Metric                                   | Baseline (received) | Baseline (formatted) | After test setup |
| ---------------------------------------- | ------------------- | -------------------- | ---------------- |
| Test coverage                            | 0 % (no tests)      | 0 % (no tests)       | 3.36 % of lines  |
| Lines of code (`src/`, `electron/`)      | 5 832               | 6 807                | –                |
| Largest file (`App.jsx`)                 | 1 210               | 1 365                | –                |
| Functions with cyclomatic complexity >10 | 14 / 396            | 14 / 396             | –                |
| Max cyclomatic complexity (`SkillCard`)  | 107                 | 107                  | –                |
| Duplicated lines (jscpd)                 | 5.99 %              | 3.75 %               | –                |
| JS bundle (gzip)                         | 99.0 kB             | 99.0 kB              | –                |
| Static assets (`public/`)                | 240.9 MB            | 240.9 MB             | –                |
| `npm audit` (critical / high)            | 1 / 20              | 1 / 20               | –                |
| Report                                   | [baseline][r-base]  | [formatted][r-fmt]   | –                |

[r-base]: metrics/baseline.md
[r-fmt]: metrics/baseline-formatted.md

- **Baseline (received)**: tag `baseline`, the code exactly as received (only CI workflows added).
- **Baseline (formatted)**: commit `85c62e9`, the same code after the Prettier reformat (no logic
  change). Line counts and jscpd duplication depend on formatting, so **later measures are compared to
  this column**. Complexity, bundle and assets are unaffected by formatting.
- **After test setup**: only the coverage was re-measured, with `npm run test:coverage` (Vitest
  4.1.12, `@vitest/coverage-v8`) on 2026-11-27: 3.36 % of lines, 3.12 % of statements, 0.82 % of
  branches, 3.24 % of functions.

### Reproduce a measure

```bash
npm ci                                   # tools run with this checkout's dependencies
node scripts/metrics.mjs baseline        # any tag, branch or commit; Markdown report on stdout
node scripts/metrics.mjs HEAD > docs/metrics/<name>.md
```

Requires git, Node >= 20 and perl (used by cloc). After each major refactoring, add a report and a
column to the table above.

## 2. Code map

The real structure of the code as received, grouped by responsibility (the folders only partly reflect
it). Dependencies were extracted with `npx madge@8.0.0 --extensions js,jsx src` (`--circular`,
`--orphans`, `--json`).

### 2.1 Modules

| Module        | Files                                                                                                  | Responsibility                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Desktop shell | `electron/main.cjs`                                                                                    | Creates the window, loads `dist/index.html`, blocks DevTools when packaged.                                                              |
| Entry         | `src/main.jsx`, `src/index.css`                                                                        | Mounts `<App />` in `React.StrictMode`.                                                                                                  |
| App shell     | `src/App.jsx`                                                                                          | **Everything else**: all game state, save/load, combat and progression rules, speech recognition, carousel, menus, overlays, fullscreen. |
| Mini-games    | `src/components/skills/SkillCard.jsx`                                                                  | One component for the 6 games: reading, math, writing, cleaning, memory (pairs), patterns (Simon), plus their local state and sounds.    |
| Menus         | `src/components/drawers/{Settings,Cosmetics,Menu}Drawer.jsx`, `src/components/profile/ProfileCard.jsx` | Profiles and volume, themes and card borders, achievements and badges.                                                                   |
| Modals        | `src/components/modals/{Reset,BugReport}Modal.jsx`, `src/components/ui/ParentalVerificationModal.jsx`  | Save reset, bug report (placeholder), parent riddle.                                                                                     |
| Events        | `src/components/PhantomEvent.jsx`                                                                      | Random flying phantom granting a free level.                                                                                             |
| UI kit        | `src/components/ui/{SafeImage,PixelHeart,MobWithAura,AchievementToast,GlobalStyles}.jsx`               | Presentational components; `GlobalStyles` holds 1 169 lines of CSS.                                                                      |
| Domain rules  | `src/utils/gameUtils.js`, `src/utils/achievementUtils.js`, `src/utils/mobDisplayUtils.js`              | Progression formulas, mob selection, challenge generation, achievement evaluation, auras. Pure except for `Math.random` / `Date`.        |
| Game data     | `src/constants/gameData.jsx`, `src/constants/achievements.js`                                          | Asset paths, mobs, themes, skills, word lists, difficulty tables, achievement definitions.                                               |
| Audio I/O     | `src/utils/soundManager.js`                                                                            | Background music shuffle, UI and mob sound effects, volumes (module-level singletons).                                                   |
| Dead code     | `src/components/drawers/MenuDrawer_old.jsx`, `src/constants/assets.js`, `src/assets/react.svg`         | Never imported (see D17).                                                                                                                |

### 2.2 Dependencies

Solid arrows are imports, dotted arrows are direct I/O calls (no abstraction in between).

```mermaid
flowchart LR
  subgraph entry[Entry]
    electron[electron/main.cjs]
    main[main.jsx]
  end
  subgraph shell[App shell]
    App[App.jsx]
  end
  subgraph games[Mini-games]
    SkillCard[SkillCard.jsx]
  end
  subgraph menus[Menus and modals]
    Settings[SettingsDrawer] --> Profile[ProfileCard]
    Cosmetics[CosmeticsDrawer]
    Menu[MenuDrawer]
    Reset[ResetModal]
    Bug[BugReportModal]
    Parental[ParentalVerificationModal]
  end
  subgraph ui[UI kit]
    SafeImage
    PixelHeart
    MobWithAura
    Toast[AchievementToast]
    Styles[GlobalStyles]
  end
  Phantom[PhantomEvent.jsx]
  subgraph domain[Domain rules]
    gameUtils[gameUtils.js]
    achUtils[achievementUtils.js]
    mobDisplay[mobDisplayUtils.js]
  end
  subgraph data[Game data]
    gameData[gameData.jsx]
    achievements[achievements.js]
  end
  sound[soundManager.js]
  subgraph io[Browser I/O]
    storage[(localStorage)]
    audio((Audio))
    speech((webkitSpeechRecognition))
    rng((Math.random / Date / timers))
  end

  electron -. loads build .-> main
  main --> App
  App --> SkillCard & Settings & Cosmetics & Menu & Reset & Bug & Phantom
  App --> SafeImage & PixelHeart & Toast & Styles
  App --> gameUtils & achUtils & mobDisplay & gameData & sound
  SkillCard --> SafeImage & MobWithAura & Parental & gameData & gameUtils & mobDisplay & sound
  Profile --> SafeImage & Parental & gameData
  Cosmetics --> SafeImage & gameData & achievements
  Menu --> SafeImage & gameData & achievements & achUtils & gameUtils
  Toast --> achievements
  MobWithAura --> SafeImage
  Phantom --> gameData & sound
  gameUtils --> gameData
  achUtils --> achievements

  App -. 29 calls .-> storage
  Phantom -. cooldown .-> storage
  App -. reading game .-> speech
  sound -.-> audio
  SkillCard -. Simon and memory sounds .-> audio
  gameUtils & mobDisplay & SkillCard & Phantom & App -.-> rng
```

Observations:

- **No circular dependency** (`madge --circular`). The coupling problem is the opposite: a star around
  `App.jsx` (16 outgoing imports) which owns all the state and passes it down as props (`SkillCard`
  receives 21).
- **Orphans** (`madge --orphans`, entry point excluded): `MenuDrawer_old.jsx` and `constants/assets.js`.
- **Most depended upon**: `gameData.jsx` (8 importers) and `SafeImage` (7). Any change to `gameData`
  shapes ripples through the whole UI.
- **Domain rules are the only testable part today**: `gameUtils`, `achievementUtils` and
  `mobDisplayUtils` have no I/O except randomness and dates, which are not injectable (D09).

### 2.3 Where the state lives

| State                                                                  | Owner                                              | Persisted                                                         |
| ---------------------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| Skills (level, XP, difficulty, badges, mob HP, current mobs and auras) | `App` `useState`                                   | `heroSkills_v23_p{1..3}` (+ legacy `heroSkills_v23`)              |
| Theme, stats (achievement counters, login dates)                       | `App` `useState`                                   | inside the same `heroSkills_v23_p{n}` JSON                        |
| Current profile, profile names, parent status                          | `App` `useState`                                   | `currentProfile_v1`, `heroProfileNames_v1`, `heroParentStatus_v1` |
| Card border effect and color                                           | `App` `useState`                                   | `borderEffect_p{n}`, `borderColor_p{n}`                           |
| Battle, challenge, player hearts, overlays, carousel position, toasts  | `App` `useState` / `useRef`                        | no                                                                |
| Music and effects volume                                               | `App` `useState` + `soundManager` module variables | no (D30)                                                          |
| Mini-game boards (memory deck, Simon sequence, inputs)                 | `SkillCard` `useState`                             | no                                                                |
| Phantom cooldown                                                       | `PhantomEvent`                                     | `phantomEvent_lastSpawn_v1`                                       |
| Music player instance                                                  | `soundManager` module singleton                    | no                                                                |

In the Electron build, `localStorage` lives in `~/.config/eliott-rpg-game/` (Linux) or
`%APPDATA%\eliott-rpg-game\` (Windows): the folder name comes from the `name` field of `package.json`.

### 2.4 Where the I/O happens

| I/O                | Where                                                                                                                      | Notes                                                   |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Storage            | `App.jsx` (29 `localStorage` calls), `PhantomEvent.jsx` (2)                                                                | No storage module, no schema version (D12).             |
| Audio              | `soundManager.js`, `SkillCard.jsx` (5 direct `new Audio`)                                                                  | Errors swallowed by `.catch(() => {})` (D01, D02, D24). |
| Speech recognition | `App.jsx` `startVoiceListener` / `toggleMicListener`                                                                       | Chromium `webkitSpeechRecognition`, `en-US` hard-coded. |
| Randomness         | `gameUtils.js` (23 `Math.random`), `SkillCard.jsx`, `PhantomEvent.jsx`, `mobDisplayUtils.js`, `soundManager.js`, `App.jsx` | Not injectable (D09).                                   |
| Clock and timers   | `Date` in `App.jsx`, `PhantomEvent.jsx`, `achievementUtils.js`; 30 `setTimeout`                                            | Not injectable (D09), some never cleared (D29).         |
| Window and DOM     | `App.jsx` (fullscreen API, `window.location.reload`)                                                                       |                                                         |
| Network            | none                                                                                                                       | Needed by the bug report and trivia missions.           |

## 3. Scoring rules

Each item is rated on three axes, from 1 to 5.

| Score | Severity (S): what breaks, for whom                                    | Likelihood (L): how often it bites          | Effort (E): cost to fix, tests included |
| ----- | ---------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------- |
| 1     | Cosmetic, or only bothers developers                                   | Rare edge case                              | Less than an hour                       |
| 2     | Minor annoyance for players, or slows some changes                     | Needs an unusual action                     | Half a day                              |
| 3     | A feature broken or degraded, or slows every change in an area         | Happens to some players, or on some changes | One or two days                         |
| 4     | Lost progress or crash for a player, or blocks a mandatory deliverable | Frequent                                    | Three to five days                      |
| 5     | Whole game unusable, or a safety/legal problem                         | Certain, already happening                  | More than a week: must be split         |

**Priority score** = S × L × (6 − E) ÷ 125, as a percentage. It is 100 % for a certain, critical
problem that is trivial to fix, and drops as the fix gets more expensive.

| Score     | Priority | Meaning                                                              |
| --------- | -------- | -------------------------------------------------------------------- |
| ≥ 45 %    | **P1**   | Do now: next sprint.                                                 |
| 25 – 44 % | **P2**   | Planned: treated in the current phase of the attack plan.            |
| 12 – 24 % | **P3**   | Opportunistic: fixed when the code is touched anyway (scout rule).   |
| < 12 %    | **P4**   | Accepted for now: expected to stay as residual debt, or to be split. |

Items with E = 5 are split into smaller issues; each part is scored on its own.

## 4. Risk matrix

Severity × likelihood; the effort of each item is in parentheses. Top-right is the most dangerous.

| Severity \ Likelihood | 1 Rare | 2 Unusual | 3 Some                                                     | 4 Frequent                                                 | 5 Certain                                      |
| --------------------- | ------ | --------- | ---------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------- |
| **5 Critical**        |        |           |                                                            |                                                            |                                                |
| **4 Major**           |        | D03 (E1)  | D06 (E3), D12 (E3)                                         | **D04 (E2)**                                               | **D08 (E3), D09 (E3)**                         |
| **3 Moderate**        |        | D23 (E3)  | D07 (E3), D25 (E2), D33 (E4)                               | D05 (E3), D11 (E4), D14 (E5), D15 (E3), D24 (E2), D36 (E2) | **D01 (E1)**, D10 (E5), D18 (E4), **D21 (E2)** |
| **2 Minor**           |        | D34 (E2)  | D13 (E2), D16 (E2), D26 (E1), D28 (E1), D29 (E2), D38 (E1) | D22 (E2), D32 (E2)                                         | D02 (E1), D19 (E4), D20 (E3), D35 (E2)         |
| **1 Cosmetic**        |        |           |                                                            |                                                            | D17 (E1), D27 (E1), D30 (E1), D31 (E1)         |

Bold: P1 items.

## 5. Register

Sorted by priority score. **Mission** marks items that a mission of the subject will have to deal with.

| ID  | Title                                                         | Category        | S   | L   | E   | Score | Priority | Mission       | Status      | Issue                                                  |
| --- | ------------------------------------------------------------- | --------------- | --- | --- | --- | ----- | -------- | ------------- | ----------- | ------------------------------------------------------ |
| D01 | Sound effects never play                                      | Bug             | 3   | 5   | 1   | 60 %  | P1       |               | Open        | [#6](https://github.com/mathis091/Codewash/issues/6)   |
| D04 | Switching profile leaks stats and cosmetics between profiles  | Bug / data      | 4   | 4   | 2   | 51 %  | P1       |               | Open        | [#9](https://github.com/mathis091/Codewash/issues/9)   |
| D08 | No tests, no coverage                                         | Testability     | 4   | 5   | 3   | 48 %  | P1       | All           | In progress | [#13](https://github.com/mathis091/Codewash/issues/13) |
| D09 | Randomness, clock and I/O not injectable                      | Testability     | 4   | 5   | 3   | 48 %  | P1       | All           | Open        | [#14](https://github.com/mathis091/Codewash/issues/14) |
| D21 | 241 MB of assets, 200 MB of uncompressed WAV music            | Performance     | 3   | 5   | 2   | 48 %  | P1       | Performance   | Open        | [#26](https://github.com/mathis091/Codewash/issues/26) |
| D02 | Memory and Simon sounds point to missing files                | Bug             | 2   | 5   | 1   | 40 %  | P2       |               | Open        | [#7](https://github.com/mathis091/Codewash/issues/7)   |
| D24 | Silent errors, console noise, no error boundary               | Error handling  | 3   | 4   | 2   | 38 %  | P2       | Bug reporting | Open        | [#29](https://github.com/mathis091/Codewash/issues/29) |
| D36 | Coverage gate is only a global floor                          | Testability     | 3   | 4   | 2   | 38 %  | P2       | All           | Open        | [#42](https://github.com/mathis091/Codewash/issues/42) |
| D03 | A corrupted save crashes the game at startup                  | Bug / data      | 4   | 2   | 1   | 32 %  | P2       |               | Open        | [#8](https://github.com/mathis091/Codewash/issues/8)   |
| D35 | Missing architecture docs, ADRs, runbook, changelog           | Documentation   | 2   | 5   | 2   | 32 %  | P2       | All           | In progress | [#40](https://github.com/mathis091/Codewash/issues/40) |
| D05 | Speech recognition handlers use stale state                   | Bug             | 3   | 4   | 3   | 29 %  | P2       |               | Open        | [#10](https://github.com/mathis091/Codewash/issues/10) |
| D06 | Speech recognition probably unavailable in the Electron build | Risk            | 4   | 3   | 3   | 29 %  | P2       |               | Open        | [#11](https://github.com/mathis091/Codewash/issues/11) |
| D12 | Persistence scattered, unversioned, migration by if-chains    | Architecture    | 4   | 3   | 3   | 29 %  | P2       |               | Open        | [#17](https://github.com/mathis091/Codewash/issues/17) |
| D15 | Per-game parallel fields and if-chains                        | Architecture    | 3   | 4   | 3   | 29 %  | P2       | New game      | Open        | [#20](https://github.com/mathis091/Codewash/issues/20) |
| D25 | Vulnerable dependencies, CI on deprecated Node 20             | Tooling         | 3   | 3   | 2   | 29 %  | P2       |               | Open        | [#30](https://github.com/mathis091/Codewash/issues/30) |
| D22 | 1 169 lines of CSS inside a JS component                      | Performance     | 2   | 4   | 2   | 26 %  | P2       | Performance   | Open        | [#27](https://github.com/mathis091/Codewash/issues/27) |
| D32 | Progression magic numbers repeated across files               | Maintainability | 2   | 4   | 2   | 26 %  | P2       | New game+     | Open        | [#37](https://github.com/mathis091/Codewash/issues/37) |
| D18 | Theme system incomplete                                       | Feature debt    | 3   | 5   | 4   | 24 %  | P3       | Themes        | Open        | [#23](https://github.com/mathis091/Codewash/issues/23) |
| D20 | Bug report button is a placeholder                            | Feature debt    | 2   | 5   | 3   | 24 %  | P3       | Bug reporting | Open        | [#25](https://github.com/mathis091/Codewash/issues/25) |
| D26 | Lint gaps and rule suppressions                               | Tooling         | 2   | 3   | 1   | 24 %  | P3       |               | Open        | [#31](https://github.com/mathis091/Codewash/issues/31) |
| D28 | Login dates recorded in UTC                                   | Bug             | 2   | 3   | 1   | 24 %  | P3       |               | Open        | [#33](https://github.com/mathis091/Codewash/issues/33) |
| D38 | Subtraction can ask for a negative answer                     | Bug             | 2   | 3   | 1   | 24 %  | P3       |               | Open        | [#46](https://github.com/mathis091/Codewash/issues/46) |
| D07 | Side effects inside React state updaters                      | Bug-prone       | 3   | 3   | 3   | 22 %  | P3       |               | Open        | [#12](https://github.com/mathis091/Codewash/issues/12) |
| D17 | Dead code and orphan files                                    | Dead code       | 1   | 5   | 1   | 20 %  | P3       |               | Open        | [#22](https://github.com/mathis091/Codewash/issues/22) |
| D27 | Rank-up notification always shows the Wood badge              | Bug             | 1   | 5   | 1   | 20 %  | P3       |               | Open        | [#32](https://github.com/mathis091/Codewash/issues/32) |
| D30 | Volume settings are not saved                                 | Bug / UX        | 1   | 5   | 1   | 20 %  | P3       |               | Open        | [#35](https://github.com/mathis091/Codewash/issues/35) |
| D31 | Biased shuffle in the memory game                             | Bug             | 1   | 5   | 1   | 20 %  | P3       |               | Open        | [#36](https://github.com/mathis091/Codewash/issues/36) |
| D11 | Combat and progression rules buried in `handleSuccessHit`     | Architecture    | 3   | 4   | 4   | 19 %  | P3       | New game+     | Open        | [#16](https://github.com/mathis091/Codewash/issues/16) |
| D13 | Mutable module-level globals in `soundManager`                | Globals         | 2   | 3   | 2   | 19 %  | P3       | Themes        | Open        | [#18](https://github.com/mathis091/Codewash/issues/18) |
| D16 | Copy-pasted blocks in drawers and modals                      | Duplication     | 2   | 3   | 2   | 19 %  | P3       |               | Open        | [#21](https://github.com/mathis091/Codewash/issues/21) |
| D29 | Notification timers never cleared                             | Bug             | 2   | 3   | 2   | 19 %  | P3       |               | Open        | [#34](https://github.com/mathis091/Codewash/issues/34) |
| D19 | All text hard-coded in English                                | Feature debt    | 2   | 5   | 4   | 16 %  | P3       | Translation   | Open        | [#24](https://github.com/mathis091/Codewash/issues/24) |
| D23 | Parental check hard-coded in the client                       | Security        | 3   | 2   | 3   | 14 %  | P3       |               | Open        | [#28](https://github.com/mathis091/Codewash/issues/28) |
| D33 | Minecraft branding hard-coded                                 | Legal / brand   | 3   | 3   | 4   | 14 %  | P3       | Themes        | Open        | [#38](https://github.com/mathis091/Codewash/issues/38) |
| D34 | Electron packaging tied to Windows and to the package name    | Operations      | 2   | 2   | 2   | 13 %  | P3       |               | Open        | [#39](https://github.com/mathis091/Codewash/issues/39) |
| D10 | `App.jsx` god component                                       | Architecture    | 3   | 5   | 5   | 12 %  | P3       | All           | Open        | [#15](https://github.com/mathis091/Codewash/issues/15) |
| D14 | `SkillCard.jsx` god component                                 | Architecture    | 3   | 4   | 5   | 10 %  | P4       | Themes, games | Open        | [#19](https://github.com/mathis091/Codewash/issues/19) |

## 6. Item details

Cost: what the debt makes us lose while it stays. Risk: what can break, for whom.

### D01 Sound effects never play

- **Location**: `src/utils/soundManager.js:17` (`UI_SOUNDS`), `playMobHurt` (`:246`), `playMobDeath` (`:260`).
- **Smell**: wrong paths and silent error. Files are in `public/assets/sounds/ui/ui/` and
  `sounds/mob/mob/<mob>/`, the code loads `sounds/ui/<name>.wav` and `sounds/mob/<mob>/`. The dev server
  answers `index.html` (checked: `200 text/html`), `play()` rejects and `.catch(() => {})` hides it.
  `Witch`, `Warden` and `Creaking` are also mapped to sound folders that do not exist.
- **Cost**: the game has music but no feedback sounds at all (clicks, hits, level up, death).
- **Risk**: players, every session. Low risk to fix: paths only.

### D02 Memory and Simon sounds point to missing files

- **Location**: `src/constants/gameData.jsx:21` (`BASE_ASSETS.audio`), used in `SkillCard.jsx:285, 415, 451, 486, 496`.
- **Smell**: `BASE_ASSETS.audio` lists 10 files (`match_success.wav`, `mismatch.wav`…) that are not in
  the repository. Same silent failure as D01.
- **Cost**: no match/mismatch feedback in two games aimed at young children.
- **Risk**: players of memory and patterns, every game.

### D03 A corrupted save crashes the game at startup

- **Location**: `src/App.jsx:83-92` (`useState` initializers), `:1015` (`handleReset`).
- **Smell**: `JSON.parse` of `heroProfileNames_v1` / `heroParentStatus_v1` outside any `try`, during the
  first render; there is no error boundary (D24).
- **Cost**: support time; the only fix for a player is to delete the save folder by hand.
- **Risk**: one invalid value (manual edit, interrupted write, future format change) gives a white
  screen on every launch, for that player, until the storage is cleared.

### D04 Switching profile leaks stats and cosmetics between profiles

- **Location**: `src/App.jsx:976` (`handleSwitchProfile`), save effects `:325-337`.
- **Smell**: on switch, only `skills` and `theme` are reloaded. `stats`, `selectedBorder` and
  `borderColor` keep the previous profile's values, and the save effects immediately write them under
  the new profile's keys.
- **Cost**: achievements, death counters and card borders of one child end up in a sibling's profile;
  cannot be undone.
- **Risk**: every family using more than one profile, at the first switch. Found by code review, to be
  confirmed by a characterization test.

### D05 Speech recognition handlers use stale state

- **Location**: `src/App.jsx:1052-1133` (`startVoiceListener`).
- **Smell**: stale closures. The `onresult` / `onend` handlers are created when the battle starts and
  capture `battlingSkillId` (still `null` then), `skills` and `battleDifficulty` from that render.
  Consequences: auto-restart of the mic never fires, a wrong spoken answer never heals a boss nor
  removes a level, and damage and XP are computed from the state at the start of the battle.
- **Cost**: the reading game does not follow the rules of the other games; hard to reason about.
- **Risk**: every reading battle. Found by code review, to be confirmed by a characterization test.

### D06 Speech recognition probably unavailable in the Electron build

- **Location**: `src/App.jsx:1065`; `docs/MICROPHONE_FEATURE.md` says it works in Electron.
- **Smell**: relies on Chromium's `webkitSpeechRecognition`, which uses a Google web service that
  Electron builds usually cannot access.
- **Cost**: the reading game, the first card of the carousel, may be unplayable in the shipped `.exe`.
- **Risk**: every player of the desktop build. **To verify** on the packaged build before planning a
  fix (e.g. an offline speech engine, or a typed fallback).

### D07 Side effects inside React state updaters

- **Location**: `src/App.jsx:518-569` (`setPlayerHealth` updater plays sounds and calls `setStats`),
  `:686-697`, `:875-910`, `:1637`; `checkAchievements` called through `setTimeout(…, 100)` from inside
  `setStats` updaters.
- **Smell**: updaters must be pure. Under `React.StrictMode` (dev) they run twice, so deaths and
  achievement checks can be counted twice; the delayed check uses the `skills` of an old render.
- **Cost**: bugs that only show in development or by timing; makes characterization tests flaky.
- **Risk**: wrong achievement unlocks or counters for players.

### D08 No tests, no coverage

- **Location**: whole repository.
- **Smell**: no test runner, 0 % coverage; CI only runs lint, format and build.
- **Cost**: every change is verified by hand; no refactoring can be proven safe.
- **Risk**: regressions reach players unnoticed. Mandatory deliverable (characterization tests, 100 %
  coverage of new lines, 80 % of modified lines).
- **Progress**: PR #43 adds Vitest, a coverage report, a test step in the CI and a first
  characterization test (`getRandomBoss`, with `Math.random` faked by `vi.spyOn` until D09 provides a
  seam). Coverage went from 0 % to 3.36 % of lines (2026-11-27). The characterization tests of the
  critical flows (section 7) are still to write, so the item stays in progress.

### D09 Randomness, clock and I/O not injectable

- **Location**: `Math.random` in `gameUtils.js` (23 calls), `SkillCard.jsx`, `PhantomEvent.jsx`,
  `mobDisplayUtils.js`, `soundManager.js`, `App.jsx`; `Date` in `App.jsx`, `PhantomEvent.jsx`,
  `achievementUtils.js`; 30 `setTimeout`; `Audio`, `webkitSpeechRecognition` and `localStorage` called
  directly.
- **Smell**: hidden dependencies; no seam to pass a seeded generator, a fake clock or a fake storage.
- **Cost**: characterization tests cannot pin exact results (which mob, which question, which word).
- **Risk**: blocks D08. Prerequisite of the safety net.

### D10 `App.jsx` god component

- **Location**: `src/App.jsx` (1 365 lines of code, a single 1 297-line component function, 135 functions,
  31 `useState`, total complexity 366).
- **Smell**: one component owns persistence, game rules, speech, layout, menus and overlays.
- **Cost**: every feature and every mission touches this file; merge conflicts between teammates.
- **Risk**: any change can break an unrelated flow. To be reduced through D11, D12, D15 and D24 rather
  than in one rewrite.

### D11 Combat and progression rules buried in `handleSuccessHit`

- **Location**: `src/App.jsx:486-851` (273 lines, complexity 17, plus 24 in its 172-line `setSkills`
  updater, 20 local variables).
- **Smell**: long method; damage, XP split, level-ups, difficulty and badges, mob rotation, stats and
  sounds mixed in one handler.
- **Cost**: balance changes and new games require understanding 366 lines.
- **Risk**: progression bugs (level, badges) for every player. Extracting a pure function makes it
  testable.

### D12 Persistence scattered, unversioned, migration by if-chains

- **Location**: `src/App.jsx:95-282`, `:325-337`, `:1015-1035`; `src/components/PhantomEvent.jsx:21, 55`.
- **Smell**: 8 key patterns and 31 `localStorage` calls with no storage module; the legacy key
  `heroSkills_v23` fallback is copied 4 times; `loadSkills` patches missing fields with 70 lines of
  `if` (complexity 31); no schema version.
- **Cost**: any new field (themes, language, trivia game) means another `if` in the loader.
- **Risk**: save loss or corruption for players on format changes. The save format is a **public
  contract**: changes need a tested migration.

### D13 Mutable module-level globals in `soundManager`

- **Location**: `src/utils/soundManager.js:155` (`bgmManagerInstance`), `:165` (`sfxVolume`).
- **Smell**: global mutable state shared by every importer.
- **Cost**: tests leak state into each other; themed sounds will need to swap tracks globally.
- **Risk**: low for players, high for test reliability.

### D14 `SkillCard.jsx` god component

- **Location**: `src/components/skills/SkillCard.jsx:75` (894-line function, complexity 107, 21 props).
- **Smell**: six games with their own state, effects and sounds behind `config.id` / `challengeType`
  conditions; `ParentalVerificationModal` is rendered twice (`:1022` and `:1062`).
- **Cost**: adding or changing a game means editing the most complex function of the project.
- **Risk**: regressions across games. Effort 5: to be split per game when a mission needs it.

### D15 Per-game parallel fields and if-chains

- **Location**: skill state `readingMob`, `mathMob`, `writingMob`, `patternMob`, `memoryMob` and five
  matching `*Aura` fields: `App.jsx:100-203`, `:626-638`, `:711-728`, `:1232-1257`; `gameUtils.js`
  `getMobForSkill`.
- **Smell**: shotgun surgery; the same "one field per game" pattern is repeated in 5 places.
- **Cost**: a new game (trivia mission) must be added to each of them by hand.
- **Risk**: a forgotten place gives a missing mob or a crash for the new game.

### D16 Copy-pasted blocks in drawers and modals

- **Location**: `CosmeticsDrawer.jsx:140` vs `:252` (badge and achievement border grids, 3 clones,
  59 duplicated lines); `ResetModal.jsx:64` vs `ParentalVerificationModal.jsx:82` (14 lines);
  `SettingsDrawer.jsx:68` vs `:83` (13 lines).
- **Smell**: duplicated code (jscpd).
- **Cost**: each visual fix must be done twice.
- **Risk**: inconsistent behavior between the two grids.

### D17 Dead code and orphan files

- **Location**: `MenuDrawer_old.jsx` (216 lines, most of the duplication reported by jscpd), `constants/assets.js`,
  `src/assets/react.svg`, `public/assets/themes/text` (empty); unused exports `getItemsForLength`,
  `recordLoginDate`, `generateMobWithAura`, `playMobSay`, `UI_SOUND_NAMES`, `MOB_KEYS`,
  `formatDisplayName`, `WRITING_ITEMS_BY_LENGTH`, `getAchievementsByCategory`; unreferenced assets
  `themes/Scifi.png`, `themes/fantasy.png`, `themes/pokemon_logo.svg`, `skills/axolotl_blue.gif`.
- **Smell**: dead code.
- **Cost**: misleads readers (two `MenuDrawer`), inflates duplication metrics.
- **Risk**: none for players. Quick win.

### D18 Theme system incomplete

- **Location**: `src/constants/gameData.jsx:222-330` (`THEME_CONFIG`, `THEMES_LIST`), `SKILL_DATA`, `soundManager.js`.
- **Smell**: only the background, logo, memory card back and (for Minecraft only) mob images are
  themed. 4 referenced files are missing (`kpop_memorycard.jpg`, `pokemon_memorycard.jpg`,
  `spy_logo.png`, `spy_memorycard.jpg`) and fall back to a placeholder; `spy` reuses the Minecraft
  background; skill names, items, sounds and music are not themed; `THEME_CONFIG.skills` is barely used
  and contradicts `SKILL_DATA` (e.g. boss names).
- **Cost**: adding a theme needs code changes in several files.
- **Risk**: broken visuals when switching theme. Themes mission.

### D19 All text hard-coded in English

- **Location**: every component (`"Level Up!"`, `"YOU DIED"`, modal texts…), `gameData.jsx` (skill
  names, descriptions, word lists), speech language `en-US` (`App.jsx:1066`).
- **Smell**: no text catalog.
- **Cost**: a translation means touching every file.
- **Risk**: forgotten strings. Translation mission.

### D20 Bug report button is a placeholder

- **Location**: `src/components/modals/BugReportModal.jsx`.
- **Smell**: the modal only says "Whoa... That sucks..."; nothing is collected or sent.
- **Cost**: bugs are reported verbally, without logs or context.
- **Risk**: issues stay unknown. Bug reporting mission (depends on D24 for useful logs).

### D21 241 MB of assets, 200 MB of uncompressed WAV music

- **Location**: `public/assets/sounds/bgm/` (6 WAV tracks, 11.5 to 47.3 MB each), `items/book.gif` (11.6 MB).
- **Smell**: uncompressed media shipped as is.
- **Cost**: heavy repository and `.exe`, slow clone and CI; music takes time to start.
- **Risk**: slow start on school computers. Performance mission; compressing (OGG/MP3, WebP) is a
  quick win once the paths are centralized.

### D22 1 169 lines of CSS inside a JS component

- **Location**: `src/components/ui/GlobalStyles.jsx` (32 `@keyframes`).
- **Smell**: CSS in a JS string, injected by `App` on every render, not linted, not cacheable.
- **Cost**: hard to find an animation; duplicated keyframes are invisible.
- **Risk**: animation performance. Performance mission.

### D23 Parental check hard-coded in the client

- **Location**: `src/components/ui/ParentalVerificationModal.jsx:8` (`'FLOPPY DISK'`), privileges in
  `App.jsx:988-1014` (every skill set to level 200, difficulty 7, all badges).
- **Smell**: secret in client code.
- **Cost**: the "parent" check is a riddle, not a control.
- **Risk**: a child who finds the answer unlocks everything; low likelihood, accepted for a family game
  but to be documented.

### D24 Silent errors, console noise, no error boundary

- **Location**: `.catch(() => {})` in `soundManager.js` (6); `console.warn` on parse failures in
  `App.jsx`; `SafeImage` hides missing images behind a placeholder; 28 `console.*` calls left in the
  code; no React error boundary.
- **Smell**: swallowed errors.
- **Cost**: bugs like D01 and D02 went unnoticed; no logs to attach to a bug report.
- **Risk**: any render error gives a white screen.

### D25 Vulnerable dependencies, CI on deprecated Node 20

- **Location**: `package.json`, `.github/workflows/*.yml`.
- **Smell**: `npm audit`: 31 vulnerabilities (1 critical `tar`, 20 high; direct: `electron`,
  `electron-builder`, `postcss`); GitHub Actions warns that Node 20 is deprecated; Browserslist data is
  12 months old.
- **Cost**: warnings in every build; upgrades get harder the longer they wait.
- **Risk**: mostly build-time tools; Electron itself is shipped to players.

### D26 Lint gaps and rule suppressions

- **Location**: `eslint.config.js` ignores `electron/` and does not match `*.mjs` (`scripts/`); 3
  `eslint-disable` of React hooks rules (`App.jsx:1181`, `SafeImage.jsx:6`, `ProfileCard.jsx:13`).
- **Smell**: gaps in static analysis.
- **Cost**: part of the code is never checked.
- **Risk**: hidden hook bugs.

### D27 Rank-up notification always shows the Wood badge

- **Location**: `src/App.jsx:777-782`.
- **Smell**: hard-coded `BASE_ASSETS.badges.Wood` instead of the badge of the tier just earned.
- **Cost / risk**: wrong reward feedback at every rank-up.

### D28 Login dates recorded in UTC

- **Location**: `src/App.jsx:1172`, duplicated in `achievementUtils.js:190` (unused copy).
- **Smell**: `toISOString()` gives the UTC date.
- **Cost / risk**: in France (UTC+1, UTC+2 in summer), a session between midnight and 1 or 2 am is
  recorded on the previous day, so the "dedicated" login achievement counts wrong days.

### D29 Notification timers never cleared

- **Location**: `src/App.jsx:1156-1165` (loot box and achievement toast effects).
- **Smell**: `setTimeout` in effects without cleanup.
- **Cost / risk**: a second notification shown within 4 s (or 6 s) is dismissed early by the first
  timer.

### D30 Volume settings are not saved

- **Location**: `src/App.jsx:311-312`.
- **Smell**: volume only in memory.
- **Cost / risk**: players set the volume again at every launch.

### D31 Biased shuffle in the memory game

- **Location**: `src/components/skills/SkillCard.jsx:304, 307`.
- **Smell**: `sort(() => Math.random() - 0.5)` is not a uniform shuffle.
- **Cost / risk**: some card layouts and mobs come up more often than others.

### D32 Progression magic numbers repeated across files

- **Location**: 25 occurrences of the 20-level boss cycle, the 7 difficulties and the level-180 star
  badge in `App.jsx`, `gameUtils.js`, `SkillCard.jsx`, `MenuDrawer.jsx`…
- **Smell**: magic numbers; the cycle is defined once in `getEncounterType` but recomputed elsewhere.
- **Cost**: changing the balance means hunting numbers.
- **Risk**: inconsistent level rules between screens.

### D33 Minecraft branding hard-coded

- **Location**: logo and assets in `public/assets/`, mob and item names in `gameData.jsx`,
  `SKILL_DATA` texts, default theme `'minecraft'` in `App.jsx`.
- **Smell**: third-party branding mixed with game logic.
- **Cost**: themes cannot fully replace it.
- **Risk**: intellectual property; the subject asks to justify keeping or replacing it.

### D34 Electron packaging tied to Windows and to the package name

- **Location**: `package.json` (`build.win` only, `name: eliott-rpg-game`), `electron/main.cjs`.
- **Smell**: the save folder is named after the npm package name; packaging exists for Windows only.
- **Cost**: no Linux/macOS build.
- **Risk**: **renaming the package moves the save folder: players would lose their progress**. Any
  rename needs a migration.

### D35 Missing architecture docs, ADRs, runbook, changelog

- **Location**: `docs/`.
- **Smell**: only `MICROPHONE_FEATURE.md` existed (possibly inaccurate, see D06). The README was added
  in #2.
- **Cost**: onboarding depends on asking someone.
- **Risk**: knowledge lost at handover. Mandatory deliverable.

### D36 Coverage gate is only a global floor

- **Location**: `vite.config.js` (`test.coverage.thresholds`), `.github/workflows/ci.yml`.
- **Smell**: the only threshold is a global floor of 3 % (the coverage measured when Vitest was set
  up). The project rule is a fixed threshold of 80 % of lines on each refactored file and 100 % on each
  mission folder (new features), and none of these per-path thresholds exists yet.
- **Cost**: a pull request can add untested code without turning the CI red, as long as the global rate
  stays above 3 %.
- **Risk**: the rule rests on the discipline of the reviewers. Plan: every refactoring PR adds
  `'<file>': { lines: 80 }` and every mission PR adds `'<folder>/**': { lines: 100 }` to the thresholds;
  the thresholds are fixed floors (the CI fails only below them, no `autoUpdate`).

### D38 Subtraction can ask for a negative answer

- **Location**: `src/utils/gameUtils.js:272-278` (`generateMathProblem`, case `'-'`).
- **Smell**: the first operand is drawn from `range` (`[0, 20]` from difficulty 3), the second from
  `1` to the first one. When the first operand is `0`, the problem is `0 - 1 = ?` with the answer `-1`,
  although the comment says "Ensure positive result". Found by the characterization tests of `gameUtils`.
- **Cost**: a question that a young child is taught to be impossible; the numeric keyboard of a tablet
  may have no `-` key.
- **Risk**: players of the math game from difficulty 3, about 1 subtraction out of 21.

## 7. Attack plan

| Phase                        | Items                                       | Why in this order                                                                                                   |
| ---------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 0. Make it run (done)        | D35 (README), metrics                       | Nobody can work on a project they cannot launch or measure.                                                         |
| 1. Safety net (in progress)  | D08, D09 (minimal seams), D26, D36          | Nothing else can be proven safe without tests. Seams first, only where tests need them.                             |
| 2. Quick wins on player bugs | D01, D02, D04, D03, D27, D30, D17           | Visible to players, cheap (E ≤ 2), each one protected by a characterization test written in phase 1.                |
| 3. Isolate I/O and rules     | D12, D24, D11, D15, D13, D05, D06, D07, D32 | Storage, audio and speech behind small modules, combat rules as pure functions: this is what the missions build on. |
| 4. Missions                  | D21, D22, D18, D33, D19, D20, D14, D10      | Each mission cleans the area it touches (scout rule) instead of a big-bang rewrite.                                 |

Critical flows to freeze with characterization tests in phase 1:

1. Progression formulas: damage, mob health, XP reward and XP to level per difficulty and level.
2. Outcome of a correct answer: XP split, level-up, difficulty increase and badge at each boss.
3. Outcome of a wrong answer: heart loss, death penalty, boss healing.
4. Save loading, including the legacy `heroSkills_v23` key and missing fields.
5. Achievement unlocking and tiers.
6. Challenge generation per game and difficulty, with a seeded random generator.
7. Profile switch and reset.

## 8. Residual debt

Items left open at handover, with the reason. Empty until the end of the project.
