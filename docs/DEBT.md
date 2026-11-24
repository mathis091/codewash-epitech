# Technical debt register

Living document: what is wrong with the codebase, how bad it is, and how we plan to deal with it.
Every refactoring PR references the debt item it addresses and updates its status here; new debt
(found or introduced) is added as soon as it is known.

## Metrics

Measured with `scripts/metrics.mjs` (tools and pinned versions are listed in each report). Each
snapshot is a generated report in [`docs/metrics/`](metrics/), never edited by hand.

| Metric                                   | Baseline (received) | Baseline (formatted) |
| ---------------------------------------- | ------------------- | -------------------- |
| Test coverage                            | 0 % (no tests)      | 0 % (no tests)       |
| Lines of code (`src/`, `electron/`)      | 5 832               | 6 807                |
| Largest file (`App.jsx`)                 | 1 210               | 1 365                |
| Functions with cyclomatic complexity >10 | 14 / 396            | 14 / 396             |
| Max cyclomatic complexity (`SkillCard`)  | 107                 | 107                  |
| Duplicated lines (jscpd)                 | 5.99 %              | 3.75 %               |
| JS bundle (gzip)                         | 99.0 kB             | 99.0 kB              |
| Static assets (`public/`)                | 240.9 MB            | 240.9 MB             |
| `npm audit` (critical / high)            | 1 / 20              | 1 / 20               |
| Report                                   | [baseline][r-base]  | [formatted][r-fmt]   |

[r-base]: metrics/baseline.md
[r-fmt]: metrics/baseline-formatted.md

- **Baseline (received)**: tag `baseline`, the code exactly as received (only CI workflows added).
- **Baseline (formatted)**: commit `85c62e9`, the same code after the Prettier reformat (no logic
  change). Line counts and jscpd duplication depend on formatting, so **later measures are compared to
  this column**. Complexity, bundle and assets are unaffected by formatting.

### Reproduce a measure

```bash
npm ci                                   # tools run with this checkout's dependencies
node scripts/metrics.mjs baseline        # any tag, branch or commit; Markdown report on stdout
node scripts/metrics.mjs HEAD > docs/metrics/<name>.md
```

Requires git, Node >= 20 and perl (used by cloc). After each major refactoring, add a report and a
column to the table above.
