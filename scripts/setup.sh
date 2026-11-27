#!/usr/bin/env bash
# One-shot setup for a fresh clone (Linux / macOS).
# Checks the toolchain, then installs the exact dependency tree from package-lock.json.
set -euo pipefail

REQUIRED_NODE=20.19 # jsdom (tests) needs >= 20.19

cd "$(dirname "$0")/.."

if ! command -v node >/dev/null 2>&1; then
  echo "error: Node.js is not installed. Install Node.js >= ${REQUIRED_NODE} (see README.md)." >&2
  exit 1
fi

if ! node -e 'const [a, b] = process.argv[1].split(".").map(Number), [x, y] = process.versions.node.split(".").map(Number); process.exit(x > a || (x === a && y >= b) ? 0 : 1)' "$REQUIRED_NODE"; then
  echo "error: Node.js $(node -v) found, >= ${REQUIRED_NODE} required (try: nvm use)." >&2
  exit 1
fi

echo "Node.js $(node -v), npm $(npm -v)"
npm ci

echo
echo "Setup done. Next steps:"
echo "  npm run dev     # browser version with hot reload (http://localhost:5173)"
echo "  npm start       # desktop (Electron) version"
