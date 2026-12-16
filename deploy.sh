#!/usr/bin/env bash
set -euo pipefail

HOST="pi@red.local"
STAGE="/home/pi/www/diegobarrioh-dev"
LIVE="/var/www/html"
KEY="${DEPLOY_KEY:-$HOME/.ssh/pi_deploy_key}"
SSH="ssh -i $KEY -o IdentitiesOnly=yes -o IdentityAgent=none"
# Bypass the macOS ssh-agent, which can hang on GitHub auth.
export GIT_SSH_COMMAND="${GIT_SSH_COMMAND:-ssh -o IdentityAgent=none -o IdentitiesOnly=yes -i $HOME/.ssh/github_key}"

fail() { echo "❌ $1" >&2; exit 1; }

# Only what is merged into main may reach production.
branch="$(git rev-parse --abbrev-ref HEAD)"
[[ "$branch" == "main" ]] || fail "Deploy only from main (current branch: $branch). Merge the PR first, then: git switch main && git pull"
[[ -z "$(git status --porcelain)" ]] || fail "Working tree has uncommitted changes. Commit or stash them first."
git fetch --quiet origin main || fail "Could not fetch origin/main; cannot verify main is in sync."
[[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] || fail "Local main differs from origin/main. Run git pull (and push any local commits through a PR)."

echo "✔ main @ $(git rev-parse --short HEAD) matches origin/main"

npm run build

rsync -avz --delete -e "$SSH" dist/ "$HOST:$STAGE/"

$SSH "$HOST" "sudo rsync -av --delete $STAGE/ $LIVE/"
echo "✅ Deploy OK -> $HOST:$LIVE ($(git rev-parse --short HEAD))"
