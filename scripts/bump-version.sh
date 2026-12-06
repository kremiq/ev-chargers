#!/usr/bin/env bash
# Použitie: scripts/bump-version.sh 1.2.0   (bez argumentu zvýši poslednú číslicu)
set -euo pipefail
cd "$(dirname "$0")/.."
cur=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' public/version.json)
new=${1:-$(echo "$cur" | awk -F. -v OFS=. '{$NF=$NF+1; print}')}
printf '{ "version": "%s" }\n' "$new" > public/version.json
sed -i "s/<meta name=\"app-version\" content=\"[^\"]*\">/<meta name=\"app-version\" content=\"$new\">/" public/*.html
echo "$cur -> $new"
