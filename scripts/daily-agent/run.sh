#!/bin/zsh
# fdfs.lk daily data agent. Runs from launchd (see README.md) in its own clone, so it never touches the
# working copy on the Desktop. Test without pushing:  FDFS_DRY_RUN=1 zsh ~/.fdfs-agent/run.sh
set -u
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:/usr/bin:/bin"
BASE="$HOME/.fdfs-agent"
REPO="$BASE/repo"
LOGS="$HOME/Library/Logs/fdfs-daily-agent"
mkdir -p "$BASE" "$LOGS"
LOG="$LOGS/$(TZ=Asia/Colombo date +%F).log"

{
  echo "== $(date '+%F %T %Z') start (dry run: ${FDFS_DRY_RUN:-0})"

  # Push as fdfssrilanka without changing which account `gh` has active for the user's own work.
  export GH_TOKEN="$(gh auth token --user fdfssrilanka 2>/dev/null)"
  [ -n "$GH_TOKEN" ] || { echo "no gh login for fdfssrilanka; stopping"; exit 1; }

  if [ ! -d "$REPO/.git" ]; then
    git -c credential.helper='!gh auth git-credential' clone https://github.com/fdfssrilanka/fdfs.git "$REPO" || exit 1
  fi
  cd "$REPO" || exit 1
  git config credential.helper '!gh auth git-credential'
  git config user.name "fdfs-agent"
  git config user.email "fdfs-agent@users.noreply.github.com"
  git fetch origin && git reset --hard origin/main && git clean -fd || exit 1

  # Dependencies are only reinstalled when the lockfile changes.
  HASH="$(shasum package-lock.json | cut -d' ' -f1)"
  if [ ! -d node_modules ] || [ "$(cat "$BASE/lock.hash" 2>/dev/null)" != "$HASH" ]; then
    npm ci --no-audit --no-fund && echo "$HASH" > "$BASE/lock.hash" || { echo "npm ci failed"; exit 1; }
  fi

  PROMPT="$(cat scripts/daily-agent/prompt.md)"
  if [ "${FDFS_DRY_RUN:-0}" = "1" ]; then
    PROMPT="THIS IS A DRY RUN: do not commit or push.

$PROMPT"
  else
    PROMPT="THIS IS A REAL RUN, not a dry run: after the checks pass, commit and push as described in step 6.

$PROMPT"
  fi

  # Allowlist instead of skipping permissions: files, git, the update script, read-only helpers and the Chrome tools.
  TOOLS="Read,Write,Edit,Glob,Grep,ToolSearch,Bash(git:*),Bash(npm run update-data:*),Bash(node:*),Bash(curl:*),Bash(awk:*),Bash(date:*),Bash(TZ=Asia/Colombo date:*),Bash(tail:*),Bash(head:*),Bash(ls:*),Bash(wc:*),Bash(cat:*),mcp__claude-in-chrome"
  claude -p --chrome --allowedTools "$TOOLS" --max-budget-usd 6 <<< "$PROMPT" &
  CP=$!
  ( sleep 2400; echo "agent still running after 40 min; killing"; kill $CP 2>/dev/null ) &
  WD=$!
  wait $CP; RC=$?
  kill $WD 2>/dev/null
  echo "== $(date '+%F %T %Z') done (exit $RC)"
} >> "$LOG" 2>&1
