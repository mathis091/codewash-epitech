# Metrics report: `85c62e9` (85c62e9)

Generated on 2026-11-23 by `node scripts/metrics.mjs 85c62e9`. Do not edit by hand.

## Size

Tool: cloc 1.86 (`npx cloc@2.6.0`), on `src/` and `electron/`.

| Language   | Files | Code | Comments | Blank |
| ---------- | ----- | ---- | -------- | ----- |
| JSX        | 18    | 5817 | 353      | 439   |
| JavaScript | 7     | 946  | 256      | 162   |
| CSS        | 1     | 43   | 3        | 8     |
| SVG        | 1     | 1    | 0        | 0     |
| **Total**  | 27    | 6807 | 612      | 609   |

Largest files (lines of code):

| File                                         | Code |
| -------------------------------------------- | ---- |
| `src/App.jsx`                                | 1365 |
| `src/components/ui/GlobalStyles.jsx`         | 1169 |
| `src/components/skills/SkillCard.jsx`        | 941  |
| `src/constants/gameData.jsx`                 | 681  |
| `src/components/drawers/CosmeticsDrawer.jsx` | 324  |
| `src/constants/achievements.js`              | 297  |
| `src/utils/gameUtils.js`                     | 276  |
| `src/components/drawers/MenuDrawer.jsx`      | 253  |
| `src/components/drawers/MenuDrawer_old.jsx`  | 228  |
| `src/components/profile/ProfileCard.jsx`     | 181  |

## Cyclomatic complexity

Tool: ESLint v9.39.1, rules `complexity`, `max-depth` and `max-lines-per-function` set to 0 on top of the ref's own config, on `src/`. JSX `&&` and `?:` count as branches; nested functions are measured separately.

| Functions | Average | Median | Max | > 10 | > 20 | > 50 |
| --------- | ------- | ------ | --- | ---- | ---- | ---- |
| 396       | 2.81    | 1      | 107 | 14   | 5    | 1    |

Most complex functions:

| Complexity | Lines | Location                                         | Code                                                          |
| ---------- | ----- | ------------------------------------------------ | ------------------------------------------------------------- |
| 107        | 894   | `src/components/skills/SkillCard.jsx:75`         | `const SkillCard = ({`                                        |
| 31         | 61    | `src/App.jsx:134`                                | `Object.keys(data).forEach((key) => {`                        |
| 27         | 106   | `src/components/drawers/MenuDrawer.jsx:153`      | `{Object.values(ACHIEVEMENTS).map((achievement, index) => {`  |
| 24         | 172   | `src/App.jsx:614`                                | `setSkills((prev) => {`                                       |
| 21         | 108   | `src/components/drawers/CosmeticsDrawer.jsx:140` | `{BORDER_EFFECTS.map((effect, index) => {`                    |
| 17         | 273   | `src/App.jsx:486`                                | `const handleSuccessHit = (skillId, isWrong) => {`            |
| 16         | 1297  | `src/App.jsx:79`                                 | `const App = () => {`                                         |
| 16         | 58    | `src/App.jsx:1501`                               | `{getVisibleItems().map((item) => {`                          |
| 15         | 80    | `src/components/drawers/CosmeticsDrawer.jsx:252` | `{ACHIEVEMENT_EFFECTS.map((effect, index) => {`               |
| 15         | 34    | `src/utils/gameUtils.js:47`                      | `export const getMobForSkill = (skillConfig, userSkill) => {` |

Per file:

| File                                         | Total complexity | Max | Functions | Max nesting |
| -------------------------------------------- | ---------------- | --- | --------- | ----------- |
| `src/App.jsx`                                | 366              | 31  | 135       | 6           |
| `src/components/skills/SkillCard.jsx`        | 243              | 107 | 61        | 4           |
| `src/utils/gameUtils.js`                     | 67               | 15  | 20        | 4           |
| `src/components/drawers/CosmeticsDrawer.jsx` | 56               | 21  | 11        | 2           |
| `src/constants/achievements.js`              | 54               | 2   | 34        | 0           |
| `src/utils/soundManager.js`                  | 46               | 3   | 33        | 1           |
| `src/components/drawers/MenuDrawer.jsx`      | 44               | 27  | 9         | 2           |
| `src/components/profile/ProfileCard.jsx`     | 43               | 11  | 16        | 2           |
| `src/utils/achievementUtils.js`              | 34               | 5   | 12        | 2           |
| `src/components/drawers/MenuDrawer_old.jsx`  | 28               | 7   | 10        | 1           |

## Duplication

Tool: `npx jscpd@4.0.5 src --min-tokens 50` (exact clones only, structural duplication is not detected).

| Duplicated lines | Duplicated tokens | Clones |
| ---------------- | ----------------- | ------ |
| 185 (3.75 %)     | 1737 (4.05 %)     | 9      |

| Lines | First                                            | Second                                               |
| ----- | ------------------------------------------------ | ---------------------------------------------------- |
| 38    | `src/components/drawers/MenuDrawer.jsx:110`      | `src/components/drawers/MenuDrawer_old.jsx:147`      |
| 36    | `src/components/drawers/MenuDrawer.jsx:68`       | `src/components/drawers/MenuDrawer_old.jsx:101`      |
| 25    | `src/components/drawers/CosmeticsDrawer.jsx:284` | `src/components/drawers/CosmeticsDrawer.jsx:150`     |
| 21    | `src/components/drawers/MenuDrawer.jsx:36`       | `src/components/drawers/MenuDrawer_old.jsx:50`       |
| 19    | `src/components/drawers/CosmeticsDrawer.jsx:286` | `src/components/drawers/CosmeticsDrawer.jsx:189`     |
| 15    | `src/components/drawers/CosmeticsDrawer.jsx:269` | `src/components/drawers/CosmeticsDrawer.jsx:160`     |
| 14    | `src/components/modals/ResetModal.jsx:64`        | `src/components/ui/ParentalVerificationModal.jsx:82` |
| 13    | `src/components/drawers/SettingsDrawer.jsx:83`   | `src/components/drawers/SettingsDrawer.jsx:68`       |
| 13    | `src/components/drawers/MenuDrawer.jsx:20`       | `src/components/drawers/MenuDrawer_old.jsx:40`       |

## Lint

`npx eslint .` with the ref's own config: **0 errors, 0 warnings**.

## Bundle

`npx vite build`, `dist/assets/` without `public/` (gzip size is what the browser downloads):

| File        | Size     | Gzip    |
| ----------- | -------- | ------- |
| `index.css` | 60.3 kB  | 10.6 kB |
| `index.js`  | 354.3 kB | 99.0 kB |

## Static assets

`public/`: **241 files, 240.9 MB**.

| Folder                     | Size     |
| -------------------------- | -------- |
| `public/assets/sounds`     | 200.2 MB |
| `public/assets/mobs`       | 17.8 MB  |
| `public/assets/items`      | 17.6 MB  |
| `public/assets/skills`     | 2.0 MB   |
| `public/assets/badges`     | 1.7 MB   |
| `public/assets/themes`     | 1.4 MB   |
| `public/assets/difficulty` | 0.2 MB   |
| `public/vite.svg`          | 0.0 MB   |

| Largest files                                 | Size    |
| --------------------------------------------- | ------- |
| `public/assets/sounds/bgm/piano3.wav`         | 47.3 MB |
| `public/assets/sounds/bgm/calm1.wav`          | 43.8 MB |
| `public/assets/sounds/bgm/calm3.wav`          | 38.7 MB |
| `public/assets/sounds/bgm/calm2.wav`          | 33.9 MB |
| `public/assets/sounds/bgm/piano2.wav`         | 15.1 MB |
| `public/assets/items/book.gif`                | 11.6 MB |
| `public/assets/sounds/bgm/piano1.wav`         | 11.5 MB |
| `public/assets/items/axe.gif`                 | 2.0 MB  |
| `public/assets/items/hoe.gif`                 | 2.0 MB  |
| `public/assets/mobs/axolotl/axolotl_pink.gif` | 1.7 MB  |

## Dependency vulnerabilities

`npm audit --package-lock-only` (depends on the advisory database at generation date): **31** (critical 1, high 20, moderate 9, low 1).

| Package            | Severity | Direct |
| ------------------ | -------- | ------ |
| `electron`         | high     | yes    |
| `electron-builder` | high     | yes    |
| `postcss`          | high     | yes    |
| `tar`              | critical | no     |
