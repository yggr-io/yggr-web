#!/usr/bin/env bash
# Post a deploy alert to Zulip #dev, topic "deploys" (ADR-003, W6).
#
#   scripts/zulip-notify-deploy.sh "<what was deployed>"
#
# Credentials (an Incoming-webhook bot): ZULIP_SITE, ZULIP_BOT_EMAIL,
# ZULIP_BOT_API_KEY from the environment, or from ~/.config/yggr/zulip-deploy.env
# (mode 0600). Never commit them.
#
# This script never fails a deploy: on missing credentials or a Zulip error it
# prints a warning and exits 0.
set -uo pipefail

what="${1:-deploy}"
env_file="${ZULIP_DEPLOY_ENV_FILE:-$HOME/.config/yggr/zulip-deploy.env}"
channel="${ZULIP_DEPLOY_CHANNEL:-dev}"
topic="${ZULIP_DEPLOY_TOPIC:-deploys}"

warn() { echo "zulip-notify-deploy: $*" >&2; }

if [[ -z "${ZULIP_BOT_API_KEY:-}" && -f "$env_file" ]]; then
  if [[ -n "$(find "$env_file" -perm /077 2>/dev/null)" ]]; then
    warn "$env_file is readable by others; run: chmod 600 $env_file"
  fi
  set -a
  # shellcheck source=/dev/null
  . "$env_file"
  set +a
fi

if [[ -z "${ZULIP_SITE:-}" || -z "${ZULIP_BOT_EMAIL:-}" || -z "${ZULIP_BOT_API_KEY:-}" ]]; then
  warn "no Zulip credentials (env or $env_file); deploy alert skipped"
  exit 0
fi

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
sha="${GITHUB_SHA:-$(git -C "$repo_root" rev-parse HEAD 2>/dev/null || echo unknown)}"
short="${sha:0:7}"
branch="${GITHUB_REF_NAME:-$(git -C "$repo_root" rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)}"
repo="${GITHUB_REPOSITORY:-$(git -C "$repo_root" remote get-url origin 2>/dev/null \
  | sed -E 's#^(git@github\.com:|https://github\.com/)##; s#\.git$##')}"
repo="${repo:-yggr-io/yggr-web}"
subject="$(git -C "$repo_root" log -1 --format=%s "$sha" 2>/dev/null || true)"
operator="${GITHUB_ACTOR:-${USER:-unknown}@$(hostname -s 2>/dev/null || echo host)}"
when="$(TZ=Europe/Oslo date '+%Y-%m-%d %H:%M %Z')"

# Flag anything that is not exactly a commit already on origin/main.
flags=()
if [[ -z "${GITHUB_SHA:-}" ]] && ! git -C "$repo_root" rev-parse -q --verify HEAD >/dev/null 2>&1; then
  # e.g. a git worktree created on Windows, seen from WSL
  flags+=("git metadata unavailable here: commit unknown, deploy from the main checkout")
elif [[ -z "${GITHUB_SHA:-}" ]]; then
  if [[ -n "$(git -C "$repo_root" status --porcelain 2>/dev/null)" ]]; then
    flags+=("uncommitted changes in the working tree")
  fi
  git -C "$repo_root" fetch -q origin main 2>/dev/null || true
  if ! git -C "$repo_root" merge-base --is-ancestor "$sha" origin/main 2>/dev/null; then
    flags+=("commit is not on \`main\`")
  fi
fi

content="🚀 **Deployed** ${what}
**Commit:** [\`${short}\`](https://github.com/${repo}/commit/${sha}) ${subject}
**Branch:** \`${branch}\` · **By:** ${operator} · **At:** ${when}"
for f in "${flags[@]}"; do
  content+=$'\n'"⚠️ ${f}"
done

# Credentials go through curl's stdin config, not argv (keeps them out of ps).
if ! printf 'user = "%s:%s"\n' "$ZULIP_BOT_EMAIL" "$ZULIP_BOT_API_KEY" \
  | curl -sS --fail --max-time 15 --config - \
      "${ZULIP_SITE%/}/api/v1/messages" \
      --data-urlencode "type=stream" \
      --data-urlencode "to=${channel}" \
      --data-urlencode "topic=${topic}" \
      --data-urlencode "content=${content}" >/dev/null; then
  warn "posting to ${ZULIP_SITE} failed; deploy itself is not affected"
  exit 0
fi
echo "zulip-notify-deploy: posted to #${channel} > ${topic} (${short})"
