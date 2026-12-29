#!/usr/bin/env bash
set -euo pipefail
# Run npm ci in frontend first. Keys are supplied locally and never bundled.
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:?Set ANDROID_HOME}"
tools="$sdk/build-tools/${BUILD_TOOLS_VERSION:-35.0.0}"
platform="$sdk/platforms/android-35/android.jar"
out="$PWD/build"
mkdir -p "$out"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes" "$work/assets"
(cd ../frontend && node_modules/.bin/vite build mobile --base / --outDir "$work/assets" --emptyOutDir)
cp ../frontend/node_modules/@fontsource-variable/manrope/LICENSE "$work/assets/Manrope-LICENSE.txt"
if [[ -n "${ECJ_JAR:-}" ]]; then
  java -jar "$ECJ_JAR" -8 -proc:none -nowarn -bootclasspath "$platform:$tools/core-lambda-stubs.jar" -d "$work/classes" Main.java Access.java Report.java ReportProvider.java ReportPdf.java
else
  javac -source 8 -target 8 -bootclasspath "$platform:$tools/core-lambda-stubs.jar" -d "$work/classes" Main.java Access.java Report.java ReportProvider.java ReportPdf.java
fi
"$tools/d8" --lib "$platform" --min-api 26 --output "$work" "$work"/classes/org/nandhaengg/cybertrack/hod/*.class
"$tools/aapt2" compile --dir res -o "$work/res.zip"
"$tools/aapt2" link -I "$platform" -A "$work/assets" --manifest AndroidManifest.xml -o "$work/base.apk" "$work/res.zip"
(cd "$work" && zip -q -0 base.apk classes.dex)
"$tools/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"
apk="$out/CyberTrack-Nexus-v2.1.apk"
"$tools/apksigner" sign --ks "${KEYSTORE:?Set KEYSTORE}" --ks-pass "file:${KEYSTORE_PASSWORD_FILE:?Set KEYSTORE_PASSWORD_FILE}" --out "$apk" "$work/aligned.apk"
"$tools/apksigner" verify --verbose "$apk"
"$tools/zipalign" -c 4 "$apk"
