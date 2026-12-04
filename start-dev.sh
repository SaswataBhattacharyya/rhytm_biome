#!/usr/bin/env bash
set -euo pipefail

if [[ "${1:-}" == "--sim" && "${2:-}" == "sim2" && "$#" -eq 2 ]]; then
  export NEXT_PUBLIC_RB_REVIEW_SCENARIO=sim2
elif [[ "$#" -ne 0 ]]; then
  printf 'Usage: %s [--sim sim2]\n' "$0" >&2
  exit 2
fi

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/design-lab"

if [[ ! -x node_modules/.bin/next ]]; then
  npm ci --include=dev --workspace @rb-lab/web --workspace @rb-lab/shared
fi

exec npm exec --workspace @rb-lab/web -- next dev \
  --hostname "${RB_WEB_HOST:-127.0.0.1}" --port "${PORT:-3210}"
