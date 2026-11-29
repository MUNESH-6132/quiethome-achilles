#!/usr/bin/env bash
set -uo pipefail

fail=0
viol=0

run() {
  echo "==> $*"
  "$@" || { echo "FAILED: $*"; fail=1; }
}

scan() {
  local label="$1" pattern="$2" dir="$3" out rc
  shift 3
  out=$(grep -rnIE "$@" -e "$pattern" "$dir")
  rc=$?
  if [ "$rc" -eq 0 ]; then
    printf '%s\n' "$out"
    echo "VIOLATION [$label]"
    viol=1
  elif [ "$rc" -ne 1 ]; then
    echo "SCAN ERROR [$label] rc=$rc"
    viol=1
  fi
}

run npm run typecheck
run npm run lint
run npm run test
run npm run build

scan hex '#[0-9a-fA-F]{3,8}\b' src --exclude=globals.css
scan colorfn 'rgba?\(|hsla?\(' src --exclude=globals.css
scan classes 'text-(white|black|gray-)|bg-(white|black|gray-|gradient)|border-(white|black)|backdrop-blur|font-serif|shadow-\[|\[#' src
scan emdash $'\xe2\x80\x94' src
scan privacy 'Sealed|Locked' src/i18n
scan brand 'Achilles|QuietHome' src --exclude-dir=i18n --exclude=config.ts
scan fontdisplay 'font-display' src --exclude=BrandMark.tsx --exclude=PageTitle.tsx --exclude=globals.css

if [ "$fail" -ne 0 ] || [ "$viol" -ne 0 ]; then
  echo "verify: FAILED (gates=$fail violations=$viol)"
  exit 1
fi
echo "verify: OK"
