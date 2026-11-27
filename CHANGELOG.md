# Changelog

All notable changes since the version received (git tag `baseline`) are listed here.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Each line references the
pull request and, when relevant, the debt item (see `docs/DEBT.md`).

## [Unreleased]

### Added

- Prettier with a pre-commit hook (#1)
- README and a Linux setup script (#2)
- `scripts/metrics.mjs` and the baseline measures (#3)
- Technical debt register with a midterm snapshot (#4) and an issue template for debt items (#5)
- Vitest, a coverage report and a test step in the CI (D08, #43)
- Characterization tests of `soundManager`, 80 % line threshold on the file (D08)
- Characterization tests of `mobDisplayUtils`, 80 % line threshold on the file (D08)
- Characterization tests of `achievementUtils`, 80 % line threshold on the file (D08)
- Characterization tests of `gameUtils`, 80 % line threshold on the file (D08)

### Changed

- Whole codebase reformatted with Prettier, no logic change (#1)
- Debt register links each item to its GitHub issue (#41)
