#!/bin/sh
# Run from a checked-out ios folder with the web build, or from the extracted zip.
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [ ! -s Web/index.html ] || [ ! -s Web/models/momentum-body.glb ]; then
  echo "Web-Build fehlt. Siehe README.md."
  exit 1
fi
if ! command -v xcodegen >/dev/null 2>&1; then
  echo "XcodeGen fehlt. Installationshinweise stehen in README.md."
  exit 1
fi
mkdir -p Generated
xcodegen generate
open MomentumLab.xcodeproj
