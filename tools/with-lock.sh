#!/usr/bin/env bash
# Serialize heavy jobs (browser, vite build, render) across lanes: bash tools/with-lock.sh <cmd...>
L="$(dirname "$(cd "$(dirname "$0")/.." && pwd)")/ct-lanes/.heavy.lock"
until mkdir "$L" 2>/dev/null; do
  # stale lock (older than 20 min) is removed
  [ -n "$(find "$L" -maxdepth 0 -mmin +20 2>/dev/null)" ] && rmdir "$L" 2>/dev/null
  sleep 5
done
trap 'rmdir "$L" 2>/dev/null' EXIT
"$@"
