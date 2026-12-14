#!/bin/bash
# Runs one command at a time across every agent on this machine: lock.sh <name> <command...>
# mkdir is atomic, so it is the lock. A lock whose owner has died is taken over.
name="$1"; shift
dir="${TMPDIR:-/tmp}/tcx-ui-$name.lock"
until mkdir "$dir" 2>/dev/null; do
  owner=$(cat "$dir/pid" 2>/dev/null)
  if [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null; then rm -rf "$dir"; continue; fi
  sleep 2
done
echo $$ > "$dir/pid"
trap 'rm -rf "$dir"' EXIT INT TERM
"$@"
