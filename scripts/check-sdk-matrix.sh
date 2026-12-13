#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d "${TMPDIR:-/tmp}/chat-sdk.XXXXXXXX")
case "$tmp" in /*/chat-sdk.????????) ;; *) exit 1;; esac
trap 'rm -rf -- "${tmp:?}"' EXIT
cp -R src scripts tests locale tsconfig.json "$tmp/"
for baseline in current 527dece142eca482ab9e2108543303bfa04ace87; do
  if [ "$baseline" = current ]; then
    cp package.json pnpm-lock.yaml "$tmp/"
  else
    git show "$baseline:package.json" > "$tmp/package.json"
    git show "$baseline:pnpm-lock.yaml" > "$tmp/pnpm-lock.yaml"
    git show "$baseline:scripts/check-sdk-contracts.mjs" > "$tmp/scripts/check-sdk-contracts.mjs"
  fi
  (cd "$tmp"
    CI=true pnpm install --frozen-lockfile --ignore-scripts
    pnpm typecheck
    pnpm check:sdk-contracts
    # Only the 0.3 SDK ships the BrandWordmark source used by the geometry test.
    if [ "$baseline" = current ]; then pnpm check:switcher-alignment; fi
    pnpm check:website-bootstrap
  )
done
