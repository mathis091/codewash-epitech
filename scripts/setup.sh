#!/usr/bin/env bash
# One-shot setup for a fresh clone (Linux / macOS).
# Checks the toolchain, then installs the exact dependency tree from package-lock.json.
set -euo pipefail

REQUIRED_NODE_MAJOR=20

cd "$(dirname "$0")/.."

if ! command -v node >/dev/null 2>&1; then
  echo "error: Node.js is not installed. Install Node.js >= ${REQUIRED_NODE_MAJOR} (see README.md)." >&2
  exit 1
fi

node_major=$(node -p 'process.versions.node.split(".")[0]')
if [ "$node_major" -lt "$REQUIRED_NODE_MAJOR" ]; then
  echo "error: Node.js $(node -v) found, >= ${REQUIRED_NODE_MAJOR} required (try: nvm use)." >&2
  exit 1
fi

echo "Node.js $(node -v), npm $(npm -v)"
npm ci

echo
echo "Setup done. Next steps:"
echo "  npm run dev     # browser version with hot reload (http://localhost:5173)"
echo "  npm start       # desktop (Electron) version"
