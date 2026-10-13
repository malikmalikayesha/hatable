#!/usr/bin/env bash
# Saves ANTHROPIC_API_KEY into .env.local without echoing it to the screen.
# Usage: npm run set-key
set -euo pipefail
cd "$(dirname "$0")/.."

printf 'Paste your Anthropic API key (input is hidden), then press Enter: '
IFS= read -rs key
echo
key="$(printf '%s' "$key" | tr -d '[:space:]')"

if [[ "$key" != sk-ant-* ]]; then
  echo "Not saved: that doesn't look like an Anthropic key (it should start with sk-ant-)."
  exit 1
fi

touch .env.local
grep -v '^ANTHROPIC_API_KEY=' .env.local > .env.local.tmp || true
printf 'ANTHROPIC_API_KEY=%s\n' "$key" >> .env.local.tmp
mv .env.local.tmp .env.local
chmod 600 .env.local
echo "Saved ✓ (ends in ...${key: -4})"
