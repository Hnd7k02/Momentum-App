#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
out=.artifacts/sculpt
mkdir -p "$out"
cp tools/sculpt/viewer/index.html tools/sculpt/viewer/study.css "$out"
node_modules/.bin/esbuild tools/sculpt/viewer/study.js --bundle --format=esm --minify --outfile="$out/study.js"
cp node_modules/three/LICENSE "$out/three-license.txt"
python3 tools/sculpt/standalone.py
