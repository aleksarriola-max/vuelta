#!/usr/bin/env bash
# Carries the service keys from this repository's secrets to Convex, where the app reads them.
# Values go through stdin and are never printed. A key that isn't in the secrets is left as it is.
set -uo pipefail
carry() {
  local name=$1 value=$2
  if [ -z "$value" ]; then
    echo "$name: not in the repository's secrets"
  elif printf '%s' "$value" | tr -d '[:space:]' | npx convex env set "$name" --force >/dev/null 2>/tmp/carry.err; then
    echo "$name: in Convex"
  else
    echo "$name: Convex didn't take it"
    sed "s|$value|***|g" /tmp/carry.err | tail -3
  fi
}
carry ASSEMBLYAI_API_KEY "${ASSEMBLYAI_API_KEY:-}"
# "voice id|first name|en or es". Write "off" to take the voice back.
carry NURSE_VOICE "${NURSE_VOICE:-}"
