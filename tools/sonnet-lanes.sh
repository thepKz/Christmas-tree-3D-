#!/usr/bin/env bash
# Launch headless Claude Code lanes on 9router Sonnet (claude -p), one git worktree + branch + own node_modules each.
# Usage: bash tools/sonnet-lanes.sh SE-envelope SW-webqa ...   (brief: lanes/<LANE>/BRIEF.md, done file: lanes/<LANE>/result.md)
# Lane "SV-trailer" runs in the main checkout's video/ folder (no worktree, nothing committed).
set -u
REPO="$(cd "$(dirname "$0")/.." && pwd)"
ROOT="$(dirname "$REPO")/ct-lanes"
mkdir -p "$ROOT/logs"
KEY="$(grep -oE 'sk-4f008d0a[0-9a-z-]+' "$REPO/.env" | head -1)"
MODEL="${MODEL:-cc/claude-sonnet-5-5}"
for LANE in "$@"; do
  if [ "$LANE" = SV-trailer ]; then WT="$REPO"; else
    WT="$ROOT/$LANE"; BR="lane/${LANE,,}"
    if [ ! -d "$WT" ]; then
      git -C "$REPO" worktree add -q -b "$BR" "$WT" main || { echo "worktree $LANE failed"; continue; }
      cp "$REPO/.env" "$WT/.env"
      (cd "$WT" && npm ci --no-audit --no-fund >/dev/null 2>&1) || echo "npm ci $LANE failed"
    else git -C "$WT" merge -q --no-edit main || echo "sync $LANE failed"; fi
  fi
  R="${ROUND:-1}"; B="lanes/$LANE/BRIEF.md"; DONE="lanes/$LANE/result.md"
  if [ "$R" -gt 1 ]; then B="lanes/$LANE/ROUND$R.md"; DONE="lanes/$LANE/result$R.md"; fi
  PROMPT="You are lane $LANE, round $R. Read lanes/sonnet-coord.md first, then $B (and earlier result files in lanes/$LANE/ for context), and do the whole task. Finish only after writing $DONE (and, for code lanes, committing it with your work on your branch)."
  (cd "$WT" && : > "$ROOT/logs/$LANE.log"; [ "$R" -gt 1 ] && sleep 1
   for attempt in 1 2 3; do
     [ -f "$DONE" ] && grep -q . "$DONE" && break
     [ "$attempt" -gt 1 ] && echo "=== RETRY $attempt" >> "$ROOT/logs/$LANE.log"
     ANTHROPIC_BASE_URL=http://localhost:20128 ANTHROPIC_AUTH_TOKEN="$KEY" ANTHROPIC_API_KEY= \
       claude -p "$PROMPT" --model "$MODEL" --allowedTools "Bash,Read,Write,Edit,Glob,Grep" \
       --max-turns 400 --output-format text >> "$ROOT/logs/$LANE.log" 2>&1
     echo "RUN-END $?" >> "$ROOT/logs/$LANE.log"
   done; echo "EXIT" >> "$ROOT/logs/$LANE.log") &
  echo "started $LANE -> $WT"
done
