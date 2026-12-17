#!/usr/bin/env bash
# Coordinator gate: merge lane branches into a throwaway `integrate` worktree and run every check there.
# main is untouched until the coordinator has looked at the result in the browser.
# Usage: bash tools/integrate.sh lane/a-tree lane/b-ornaments ...   (order = merge order)
set -u
REPO="$(cd "$(dirname "$0")/.." && pwd)"
WT="$(dirname "$REPO")/ct-lanes/integrate"
if [ -d "$WT" ]; then git -C "$REPO" worktree remove --force "$WT" 2>/dev/null || rm -rf "$WT"; fi
git -C "$REPO" worktree prune
if [ -d "$WT" ]; then echo "ABORT: $WT is locked (a dev server still running from it?)"; exit 1; fi
git -C "$REPO" branch -D integrate >/dev/null 2>&1
git -C "$REPO" worktree add -q -b integrate "$WT" main
cd "$WT" && cp "$REPO/.env" .env
for BR in "$@"; do
  if git merge -q --no-ff --no-edit "$BR" >/dev/null 2>&1; then echo "merged  $BR"
  else echo "CONFLICT $BR: $(git diff --name-only --diff-filter=U | tr '\n' ' ')"; git merge --abort; fi
done
npm ci --no-audit --no-fund >/dev/null 2>&1 || echo "npm ci failed"
echo "--- typecheck"; ./node_modules/.bin/tsc --noEmit 2>&1 | tail -15; echo "exit ${PIPESTATUS[0]}"
if git diff --name-only HEAD@{1} HEAD 2>/dev/null | grep -qE "^public/(characters|wardrobe)/"; then echo "--- models:refit"; npm run -s models:refit >/dev/null 2>&1 && git add lanes/MO-model && git commit -qm "models:refit after merges" && echo "refit committed" || echo "refit: nothing to commit or FAILED"; fi
echo "--- check-dau"; node scripts/check-dau.mjs 2>&1 | tail -10
echo "--- build"; ./node_modules/.bin/vite build 2>&1 | grep -E "built in|error|\.js |\.css " | tail -12
echo "--- weight"; du -sh dist 2>/dev/null; du -sh public/textures/* public/models 2>/dev/null
