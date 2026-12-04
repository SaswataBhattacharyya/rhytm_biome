#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/design-lab"

if [[ ! -x node_modules/.bin/next ]]; then
  npm ci --include=dev --workspace @rb-lab/web --workspace @rb-lab/shared
fi

npm run web:build
exec npm exec --workspace @rb-lab/web -- next start \
  --hostname "${RB_WEB_HOST:-127.0.0.1}" --port "${PORT:-3210}"
