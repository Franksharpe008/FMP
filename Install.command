#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  for d in "$HOME/.local/bin" /opt/homebrew/bin /usr/local/bin "$HOME"/.nvm/versions/node/v*/bin; do
    if [ -x "$d/node" ]; then PATH="$d:$PATH"; export PATH; fi
  done
fi
command -v node >/dev/null 2>&1 || { echo 'Install Node.js 20 or newer first.' >&2; exit 1; }
exec node ./install.mjs "$@"
