#!/usr/bin/env bash
# Puts the Unity module build of the simulation into frontend/public/sim/, where ng serve and
# ng build pick it up (angular.json assets → <base>/sim/). Used locally and by the deploy workflow.
#
#   tools/fetch-sim.sh                    the release pinned in sim.version (skipped if already there)
#   tools/fetch-sim.sh path/to/build.zip  a local zip, e.g. to try a new build before releasing it
#
# The zip is Builds/PrecessionWeb/ of ../interapt-unity-simulations, packed by its
# Tools/package-web-build.sh Precession and attached as PrecessionWeb.zip to a release precession-sim-v* of that
# repo. Releases before (module-sim-v*, up to v1.4.0) carry the same build as ModuleWeb.zip.
set -euo pipefail

# a relative zip path is meant from where it was typed (npm runs scripts in frontend/, INIT_CWD is the caller's folder)
ZIP=${1:-}
if [ -n "$ZIP" ] && [ "${ZIP#/}" = "$ZIP" ]; then ZIP="${INIT_CWD:-$PWD}/$ZIP"; fi

cd "$(dirname "$0")/.."
REPO=CVC97/Ilias-Precession-Module-Simulation
DEST=frontend/public/sim
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

if [ -n "$ZIP" ]; then
    cp "$ZIP" "$TMP/sim.zip"
    VERSION="local: $(basename "$ZIP"), $(date '+%Y-%m-%d %H:%M')"
else
    VERSION=$(tr -d '[:space:]' < sim.version)
    if [ "$(cat "$DEST/sim-version.txt" 2>/dev/null)" = "$VERSION" ]; then
        echo "Simulation $VERSION is already in $DEST."
        exit 0
    fi
    echo "Downloading simulation $VERSION …"
    case "$VERSION" in
        module-sim-v*) ASSET=ModuleWeb.zip ;;                 # releases before the repo held several simulations
        *)             ASSET=PrecessionWeb.zip ;;
    esac
    curl -fL --retry 3 -o "$TMP/sim.zip" "https://github.com/$REPO/releases/download/$VERSION/$ASSET"
fi

unzip -q "$TMP/sim.zip" -d "$TMP/unpacked"
# the build's folder: where Build/PrecessionWeb.loader.js (before: ModuleWeb.loader.js) is (zip with or without a top folder)
LOADER=$(find "$TMP/unpacked" \( -path '*/Build/PrecessionWeb.loader.js' -o -path '*/Build/ModuleWeb.loader.js' \) | head -n 1)
if [ -z "$LOADER" ]; then
    echo "No Build/PrecessionWeb.loader.js in the zip: not a precession build." >&2
    exit 1
fi
SRC=$(dirname "$(dirname "$LOADER")")

rm -rf "$DEST"
mkdir -p "$DEST"
cp -r "$SRC"/. "$DEST"/
echo "$VERSION" > "$DEST/sim-version.txt"           # also deployed: shows which build is live
echo "Simulation $VERSION → $DEST"
