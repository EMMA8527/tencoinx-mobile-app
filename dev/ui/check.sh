#!/bin/bash
# Type-checks the app and lints the files you name. Shows only errors in those files.
# Usage: dev/ui/check.sh app/crypto/buy.tsx components/crypto/buy
cd "$(dirname "$0")/../.." || exit 1
[ $# -eq 0 ] && { echo "Name your files or folders"; exit 1; }
run() {
  # Incremental: the second run onwards takes a few seconds
  npx tsc --noEmit --incremental --tsBuildInfoFile .expo/ui-check.tsbuildinfo -p tsconfig.json > .expo/ui-check.txt 2>&1
  mine=0
  for f in "$@"; do
    out=$(grep -F "${f%/}" .expo/ui-check.txt | grep "error TS")
    [ -n "$out" ] && { echo "$out"; mine=1; }
  done
  total=$(grep -c "error TS" .expo/ui-check.txt)
  echo "TypeScript: $([ $mine = 0 ] && echo 'no errors in your files' || echo 'errors above'); $total in the whole app"
  npx eslint "$@" && echo "eslint: clean"
}
export -f run
exec dev/ui/lock.sh check bash -c 'run "$@"' _ "$@"
