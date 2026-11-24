#!/usr/bin/env node
// Measures code-quality metrics of any git ref and prints a Markdown report on stdout.
//
//   node scripts/metrics.mjs baseline > docs/metrics/baseline.md
//
// The ref is extracted (without public/ assets) into a temporary directory under the OS temp dir,
// which is left in place for inspection (the OS clears it). The ref's own ESLint config is used, but
// tools run with this checkout's node_modules: run `npm ci` first. Tool versions are pinned below so
// that two reports are always comparable. Requires git, Node >= 20 and perl (for cloc).
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const CLOC = 'cloc@2.6.0';
const JSCPD = 'jscpd@4.0.5';
const ROOT = resolve(import.meta.dirname, '..');
const TOP = 10;

const ref = process.argv[2] ?? 'HEAD';
const log = (msg) => process.stderr.write(`[metrics] ${msg}\n`);

// Runs a command in `cwd` and returns stdout, whatever the exit code (ESLint and npm audit exit 1 on findings).
function run(cmd, args, cwd) {
  const res = spawnSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (res.error) throw res.error;
  return res.stdout;
}

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
const kB = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;
const MB = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const pct = (n) => `${n.toFixed(2)} %`;
const table = (head, rows) =>
  [
    `| ${head.join(' | ')} |`,
    `| ${head.map(() => '---').join(' | ')} |`,
    ...rows.map((r) => `| ${r.join(' | ')} |`),
  ].join('\n');

// --- Extract the ref --------------------------------------------------------
const sha = git('rev-parse', '--short', `${ref}^{commit}`);
const dir = mkdtempSync(join(tmpdir(), `codewash-metrics-${sha}-`));
log(`extracting ${ref} (${sha}) into ${dir}`);
execFileSync('sh', ['-c', `git archive "$1" | tar -x -C "$2" --exclude=public --exclude=screenshots`, 'sh', sha, dir], {
  cwd: ROOT,
});
symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'));
const out = [];

out.push(`# Metrics report: \`${ref}\` (${sha})`);
out.push('');
out.push(
  `Generated on ${new Date().toISOString().slice(0, 10)} by \`node scripts/metrics.mjs ${ref}\`. Do not edit by hand.`,
);
out.push('');

// --- Size (cloc) ------------------------------------------------------------
log('size (cloc)');
const cloc = JSON.parse(
  run('npx', ['--yes', CLOC, 'src', 'electron', '--force-lang=JavaScript,cjs', '--json', '--quiet'], dir),
);
const clocFiles = JSON.parse(
  run('npx', ['--yes', CLOC, 'src', 'electron', '--force-lang=JavaScript,cjs', '--json', '--by-file', '--quiet'], dir),
);
const files = Object.entries(clocFiles)
  .filter(([k]) => k !== 'header' && k !== 'SUM')
  .sort((a, b) => b[1].code - a[1].code);
out.push('## Size');
out.push('');
out.push(`Tool: cloc ${cloc.header.cloc_version} (\`npx ${CLOC}\`), on \`src/\` and \`electron/\`.`);
out.push('');
out.push(
  table(
    ['Language', 'Files', 'Code', 'Comments', 'Blank'],
    Object.entries(cloc)
      .filter(([k]) => k !== 'header')
      .map(([k, v]) => [k === 'SUM' ? '**Total**' : k, v.nFiles, v.code, v.comment, v.blank]),
  ),
);
out.push('');
out.push(`Largest files (lines of code):`);
out.push('');
out.push(
  table(
    ['File', 'Code'],
    files.slice(0, TOP).map(([k, v]) => [`\`${k}\``, v.code]),
  ),
);
out.push('');

// --- Complexity (ESLint) ----------------------------------------------------
log('complexity (eslint)');
writeFileSync(
  join(dir, 'eslint.metrics.config.js'),
  `import base from './eslint.config.js';
export default [
  ...base,
  {
    files: ['**/*.{js,jsx}'],
    rules: {
      complexity: ['warn', 0],
      'max-depth': ['warn', 0],
      'max-lines-per-function': ['warn', { max: 0, skipBlankLines: true, skipComments: true }],
    },
  },
];
`,
);
const eslintVersion = run('npx', ['eslint', '--version'], dir).trim();
const metrics = JSON.parse(run('npx', ['eslint', 'src', '-c', 'eslint.metrics.config.js', '-f', 'json'], dir));
const fns = [];
const depthOf = {};
for (const f of metrics) {
  const file = f.filePath.slice(dir.length + 1);
  const lines = readFileSync(f.filePath, 'utf8').split('\n');
  const starts = []; // function start lines, reported by max-lines-per-function
  const heads = []; // complexity is reported on the function head (the `=>` line for arrows)
  for (const m of f.messages) {
    // "... complexity of 12. Maximum ..." / "... too many lines (40). Maximum ..." / "... too deeply (3). Maximum ..."
    const n = Number(
      m.message
        .match(/complexity of (\d+)|\((\d+)\)/)
        ?.slice(1)
        .find(Boolean),
    );
    if (m.ruleId === 'complexity') heads.push({ line: m.line, cc: n });
    if (m.ruleId === 'max-lines-per-function') starts.push({ line: m.line, size: n });
    if (m.ruleId === 'max-depth') depthOf[file] = Math.max(depthOf[file] ?? 0, n);
  }
  // A function starts on or before its head: match each head with the closest preceding start.
  for (const h of heads) {
    const start = starts.findLast((s) => s.line <= h.line) ?? { line: h.line, size: '' };
    fns.push({ file, line: start.line, size: start.size, cc: h.cc, src: lines[start.line - 1].trim().slice(0, 60) });
  }
}
fns.sort((a, b) => b.cc - a.cc);
const ccs = fns.map((f) => f.cc).sort((a, b) => a - b);
const over = (t) => ccs.filter((c) => c > t).length;
const perFile = {};
for (const f of fns) {
  perFile[f.file] ??= { sum: 0, max: 0, n: 0 };
  perFile[f.file].sum += f.cc;
  perFile[f.file].max = Math.max(perFile[f.file].max, f.cc);
  perFile[f.file].n++;
}
out.push('## Cyclomatic complexity');
out.push('');
out.push(
  `Tool: ESLint ${eslintVersion}, rules \`complexity\`, \`max-depth\` and \`max-lines-per-function\` set to 0 on top of the ref's own config, on \`src/\`. JSX \`&&\` and \`?:\` count as branches; nested functions are measured separately.`,
);
out.push('');
out.push(
  table(
    ['Functions', 'Average', 'Median', 'Max', '> 10', '> 20', '> 50'],
    [
      [
        ccs.length,
        (ccs.reduce((a, b) => a + b, 0) / ccs.length).toFixed(2),
        ccs[Math.floor(ccs.length / 2)],
        ccs.at(-1),
        over(10),
        over(20),
        over(50),
      ],
    ],
  ),
);
out.push('');
out.push('Most complex functions:');
out.push('');
out.push(
  table(
    ['Complexity', 'Lines', 'Location', 'Code'],
    fns.slice(0, TOP).map((f) => [f.cc, f.size, `\`${f.file}:${f.line}\``, `\`${f.src.replaceAll('|', '\\|')}\``]),
  ),
);
out.push('');
out.push('Per file:');
out.push('');
out.push(
  table(
    ['File', 'Total complexity', 'Max', 'Functions', 'Max nesting'],
    Object.entries(perFile)
      .sort((a, b) => b[1].sum - a[1].sum)
      .slice(0, TOP)
      .map(([k, v]) => [`\`${k}\``, v.sum, v.max, v.n, depthOf[k] ?? 0]),
  ),
);
out.push('');

// --- Duplication (jscpd) ----------------------------------------------------
log('duplication (jscpd)');
run('npx', ['--yes', JSCPD, 'src', '--min-tokens', '50', '--reporters', 'json', '--output', 'jscpd', '--silent'], dir);
const jscpd = JSON.parse(readFileSync(join(dir, 'jscpd', 'jscpd-report.json'), 'utf8'));
const dup = jscpd.statistics.total;
out.push('## Duplication');
out.push('');
out.push(`Tool: \`npx ${JSCPD} src --min-tokens 50\` (exact clones only, structural duplication is not detected).`);
out.push('');
out.push(
  table(
    ['Duplicated lines', 'Duplicated tokens', 'Clones'],
    [
      [
        `${dup.duplicatedLines} (${pct(dup.percentage)})`,
        `${dup.duplicatedTokens} (${pct(dup.percentageTokens)})`,
        dup.clones,
      ],
    ],
  ),
);
out.push('');
out.push(
  table(
    ['Lines', 'First', 'Second'],
    jscpd.duplicates
      .sort((a, b) => b.lines - a.lines)
      .map((d) => [
        d.lines,
        `\`${d.firstFile.name}:${d.firstFile.start}\``,
        `\`${d.secondFile.name}:${d.secondFile.start}\``,
      ]),
  ),
);
out.push('');

// --- Lint -------------------------------------------------------------------
log('lint (eslint)');
const lint = JSON.parse(run('npx', ['eslint', '.', '-f', 'json'], dir));
const count = (sev) => lint.reduce((s, f) => s + f.messages.filter((m) => m.severity === sev).length, 0);
out.push('## Lint');
out.push('');
out.push(`\`npx eslint .\` with the ref's own config: **${count(2)} errors, ${count(1)} warnings**.`);
out.push('');

// --- Bundle (vite build) ----------------------------------------------------
log('bundle (vite build)');
run('npx', ['vite', 'build', '--logLevel', 'silent'], dir);
const distAssets = join(dir, 'dist', 'assets');
out.push('## Bundle');
out.push('');
out.push('`npx vite build`, `dist/assets/` without `public/` (gzip size is what the browser downloads):');
out.push('');
out.push(
  table(
    ['File', 'Size', 'Gzip'],
    readdirSync(distAssets).map((name) => {
      const buf = readFileSync(join(distAssets, name));
      const gz = gzipSync(buf, { level: 9 }).length;
      return [`\`${name.replace(/-[\w-]{8}\./, '.')}\``, kB(statSync(join(distAssets, name)).size), kB(gz)];
    }),
  ),
);
out.push('');

// --- Assets (git ls-tree, nothing to extract) -------------------------------
log('assets');
const assets = git('ls-tree', '-r', '-l', sha, 'public')
  .split('\n')
  .filter(Boolean)
  .map((l) => {
    const [, size, path] = l.match(/^\S+ \S+ \S+\s+(\d+)\t(.*)$/);
    return { size: Number(size), path };
  });
const byDir = {};
for (const a of assets) {
  const d = a.path.split('/').slice(0, 3).join('/');
  byDir[d] = (byDir[d] ?? 0) + a.size;
}
out.push('## Static assets');
out.push('');
out.push(`\`public/\`: **${assets.length} files, ${MB(assets.reduce((s, a) => s + a.size, 0))}**.`);
out.push('');
out.push(
  table(
    ['Folder', 'Size'],
    Object.entries(byDir)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => [`\`${k}\``, MB(v)]),
  ),
);
out.push('');
out.push(
  table(
    ['Largest files', 'Size'],
    assets
      .sort((a, b) => b.size - a.size)
      .slice(0, TOP)
      .map((a) => [`\`${a.path}\``, MB(a.size)]),
  ),
);
out.push('');

// --- Dependencies (npm audit) -----------------------------------------------
log('dependencies (npm audit)');
const audit = JSON.parse(run('npm', ['audit', '--package-lock-only', '--json'], dir));
const v = audit.metadata.vulnerabilities;
out.push('## Dependency vulnerabilities');
out.push('');
out.push(
  `\`npm audit --package-lock-only\` (depends on the advisory database at generation date): **${v.total}** (critical ${v.critical}, high ${v.high}, moderate ${v.moderate}, low ${v.low}).`,
);
out.push('');
out.push(
  table(
    ['Package', 'Severity', 'Direct'],
    Object.values(audit.vulnerabilities)
      .filter((x) => x.isDirect || x.severity === 'critical')
      .map((x) => [`\`${x.name}\``, x.severity, x.isDirect ? 'yes' : 'no']),
  ),
);
out.push('');

process.stdout.write(out.join('\n'));
log('done');
