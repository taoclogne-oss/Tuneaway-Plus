#!/usr/bin/env bash
# TUNEAWAY+ : vérifie puis publie sur https://taoclogne-oss.github.io/Tuneaway-Plus/ (dépôt taoclogne-oss/Tuneaway-Plus SEULEMENT).
#   main = le code · gh-pages = le site construit. Usage : bash tools/publier.sh
set -euo pipefail
cd "$(dirname "$0")/.."
case "$(git remote get-url origin)" in *taoclogne-oss/Tuneaway-Plus.git) ;; *) echo "Mauvais dépôt : on arrête."; exit 1;; esac
[ -z "$(git status --porcelain)" ] || { echo "Changements non commités : on arrête."; exit 1; }
SRC=$(git rev-parse --short HEAD)
npx tsc --noEmit & A=$!
bash tools/tests.sh > /tmp/tp-tests.log 2>&1 & B=$!
npx vite build > /tmp/tp-build.log 2>&1 & C=$!
wait $A || { echo "tsc : échec"; exit 1; }
wait $B || { grep -E "FAIL|Error:|Tests " /tmp/tp-tests.log | head -40; exit 1; }
wait $C || { tail -20 /tmp/tp-build.log; exit 1; }
grep -E "Tests " /tmp/tp-tests.log
grep -q '__TPLUS = true' dist/index.html || { echo "Mémoire à part absente : on arrête."; exit 1; }
grep -q 'Tuneaway+' dist/manifest.webmanifest || { echo "Manifest inattendu : on arrête."; exit 1; }
touch dist/.nojekyll
T=$(mktemp -d); IDX="$T/index"
GIT_INDEX_FILE="$IDX" git --work-tree=dist add -A -f .
TREE=$(GIT_INDEX_FILE="$IDX" git write-tree); rm -rf "$T"
PARENT=$(git rev-parse -q --verify gh-pages || true)
C=$(git commit-tree "$TREE" ${PARENT:+-p $PARENT} -m "Tuneaway+ en ligne ($SRC)")
git update-ref refs/heads/gh-pages "$C"
git -c http.postBuffer=157286400 -c http.version=HTTP/1.1 push -q origin gh-pages main
echo "Publié : https://taoclogne-oss.github.io/Tuneaway-Plus/ ($SRC)"
