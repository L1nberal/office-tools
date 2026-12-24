#!/bin/sh
# Builds the test image and runs the suite as two parallel halves: image tests and everything else.
set -e
cd "$(dirname "$0")"
docker build -q --target test -t office-tools-converter:test . >/dev/null
t="docker run --rm office-tools-converter:test python -m pytest -q -p no:cacheprovider --tb=short"
$t -k "background or images_are or heic" & a=$!
$t -k "not (background or images_are or heic)" & b=$!
fail=0; wait $a || fail=1; wait $b || fail=1
exit $fail
