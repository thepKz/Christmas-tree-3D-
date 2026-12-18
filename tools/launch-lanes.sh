#!/usr/bin/env bash
# Launch astra-egg (gpt-6.3-astra, ultra) Codex lanes, one git worktree + branch + own node_modules each.
# Usage: bash tools/launch-lanes.sh A-tree B-ornaments ...
set -u
REPO="$(cd "$(dirname "$0")/.." && pwd)"
ROOT="$(dirname "$REPO")/ct-lanes"
mkdir -p "$ROOT/logs"
EGG_URL="$(grep '^ASTRA_BASE=' "$REPO/.env" | cut -d= -f2-)"
EGG_KEY="$(grep '^ASTRA_KEY=' "$REPO/.env" | cut -d= -f2-)"

for LANE in "$@"; do
  WT="$ROOT/$LANE"
  BR="lane/${LANE,,}"
  if [ ! -d "$WT" ]; then
    git -C "$REPO" worktree add -q -b "$BR" "$WT" main || { echo "worktree $LANE failed"; continue; }
    cp "$REPO/.env" "$WT/.env"
    (cd "$WT" && npm ci --no-audit --no-fund >/dev/null 2>&1) || echo "npm ci $LANE failed"
  else
    git -C "$WT" merge -q --ff-only main || git -C "$WT" merge -q --no-edit main || echo "sync $LANE with main failed"
  fi
  R="${ROUND:-1}"
  if [ "$R" -ge 3 ] && [ -f "$WT/lanes/$LANE/ROUND$R.md" ]; then
  PROMPT="You are lane ${LANE}, round ${R}. Read lanes/coord.md, lanes/ART-DIRECTION.md, lanes/ROUND3.md, lanes/TYPE.md if present, lanes/${LANE}/ROUND${R}.md (and your earlier BRIEF/result files for context). Open the review screenshots in lanes/review/. Fix every issue in priority order without asking questions, generate textures with astra-local where useful, run typecheck, tests and vite build, write lanes/${LANE}/result${R}.md with real evidence (screenshots you looked at), and commit on your branch. Quality bar: obsessive detail, every object survives a close-up."
  elif [ -f "$WT/lanes/$LANE/ROUND2.md" ] && [ "$R" = 2 ]; then
  PROMPT="You are lane ${LANE}, round 2. Read lanes/coord.md, lanes/ROUND2.md, lanes/${LANE}/ROUND2.md (and your earlier lanes/${LANE}/BRIEF.md and result.md for context). Open the review screenshots in lanes/review/. Fix every issue in priority order without asking questions, generate textures with astra-local where useful, run typecheck and vite build, write lanes/${LANE}/result2.md with real evidence, and commit on your branch. Quality bar: obsessive detail, joyful cosy Christmas, every object survives a close-up."
  else
  PROMPT="You are lane ${LANE} of a team building a premium 3D Christmas gift web page. Read lanes/coord.md, then lanes/${LANE}/BRIEF.md, then the research files it lists. Then do the whole job end to end without asking questions: implement, generate textures with astra-local as described, run typecheck and vite build, write lanes/${LANE}/result.md with real evidence, and commit on your branch. Quality bar: hyper-detailed, photoreal, cinematic; the user rejected plain primitives."
  fi
  PROMPT="$PROMPT In codex exec a reply without a tool call ends the run: never send progress-only messages; your only text-only reply is the final summary after the commit."
  DONE="lanes/$LANE/result${R}.md"; [ "$R" = 1 ] && DONE="lanes/$LANE/result.md"
  (cd "$WT" && : > "$ROOT/logs/$LANE.log"; code=1
   for attempt in 1 2 3 4 5 6; do
    if [ "$attempt" -gt 1 ]; then
      git log --name-only --format= main..HEAD 2>/dev/null | grep -qx "$DONE" && break
      echo "=== RETRY $attempt (previous run ended before $DONE was committed)" >> "$ROOT/logs/$LANE.log"
      P2="$PROMPT CONTINUE: a previous run of this round ended early. Your earlier uncommitted work is in the worktree: keep it, check git status, and continue until $DONE is written and committed."
    else P2="$PROMPT"; fi
    codex exec --skip-git-repo-check -s danger-full-access \
    -c 'model_providers.egg.name="astra-egg"' \
    -c "model_providers.egg.base_url=\"$EGG_URL\"" \
    -c 'model_providers.egg.wire_api="responses"' \
    -c "model_providers.egg.http_headers.Authorization=\"Bearer $EGG_KEY\"" \
    -c 'model_provider="egg"' -c 'model_reasoning_effort="ultra"' \
    -m gpt-6.3-astra "$P2" >> "$ROOT/logs/$LANE.log" 2>&1; code=$?
   done; echo "EXIT $code" >> "$ROOT/logs/$LANE.log") &
  echo "started $LANE -> $WT ($BR)"
done
wait
for LANE in "$@"; do echo "$LANE: $(tail -1 "$ROOT/logs/$LANE.log")"; done
