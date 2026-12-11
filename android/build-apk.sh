#!/usr/bin/env bash
# Compila el APK de BASE AURORA usando el Android SDK local.
# No necesita Android Studio ni Gradle: usa aapt2, javac, d8, zipalign y apksigner.
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$RAIZ/android"
BUILD="$ANDROID_DIR/.build"
DIST="$RAIZ/dist"
APK="$DIST/BaseAurora-1.1.0.apk"
MANIFEST="$ANDROID_DIR/AndroidManifest.xml"
JAVA="$ANDROID_DIR/app/src/main/java/com/flotaorion/baseaurora/MainActivity.java"
RES="$ANDROID_DIR/app/src/main/res"
KS_DIR="$ANDROID_DIR/keystore"
KS="$KS_DIR/debug.jks"
PASS="baseaurora"

SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/AppData/Local/Android/Sdk}}"
if [ ! -d "$SDK" ]; then
  echo "No encontré el Android SDK en: $SDK" >&2
  echo "Define ANDROID_SDK_ROOT o ANDROID_HOME." >&2
  exit 1
fi

BT="$(ls -1 "$SDK/build-tools" 2>/dev/null | grep -E '^[0-9]' | sort -V | tail -1 || true)"
PL="$(ls -1 "$SDK/platforms" 2>/dev/null | grep -E '^android-' | sort -V | tail -1 || true)"
if [ -z "$BT" ] || [ -z "$PL" ]; then
  echo "Faltan build-tools o platforms en el SDK: $SDK" >&2
  exit 1
fi

AAPT2="$SDK/build-tools/$BT/aapt2"
D8="$SDK/build-tools/$BT/d8.bat"
ZIPALIGN="$SDK/build-tools/$BT/zipalign"
APKSIGNER="$SDK/build-tools/$BT/apksigner.bat"
ANDROID_JAR="$SDK/platforms/$PL/android.jar"

for f in "$AAPT2" "$D8" "$ZIPALIGN" "$APKSIGNER" "$ANDROID_JAR" "$MANIFEST" "$JAVA" "$RES"; do
  if [ ! -e "$f" ]; then
    echo "Falta: $f" >&2
    exit 1
  fi
done

echo "SDK:      $SDK"
echo "Build:    $BT"
echo "Platform: $PL"
echo ""

rm -rf "$BUILD"
mkdir -p "$BUILD/classes" "$BUILD/dex" "$DIST" "$KS_DIR"

if [ ! -f "$KS" ]; then
  echo "Creando keystore local..."
  keytool -genkeypair -v \
    -keystore "$KS" -storepass "$PASS" -keypass "$PASS" \
    -alias aurora -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Base Aurora, OU=Flota ORION, O=Contributors, C=US" >/dev/null
fi

echo "1/6 Empaquetando manifiesto y recursos..."
"$AAPT2" compile --dir "$RES" -o "$BUILD/recursos.zip"
"$AAPT2" link \
  -o "$BUILD/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$MANIFEST" \
  -R "$BUILD/recursos.zip" \
  --auto-add-overlay \
  --min-sdk-version 24 \
  --target-sdk-version 36 \
  --version-code 1 \
  --version-name 1.1.0

echo "2/6 Compilando Java..."
javac -encoding UTF-8 -source 17 -target 17 \
  -classpath "$ANDROID_JAR" \
  -d "$BUILD/classes" \
  "$JAVA"

echo "3/6 Convirtiendo a DEX..."
CLASES=()
while IFS= read -r -d '' f; do CLASES+=("$f"); done < <(find "$BUILD/classes" -name '*.class' -print0)
"$D8" --lib "$ANDROID_JAR" --min-api 24 --output "$BUILD/dex" "${CLASES[@]}"

echo "4/6 Añadiendo código al APK..."
cp "$BUILD/dex/classes.dex" "$BUILD/classes.dex"
(cd "$BUILD" && jar uf base.apk classes.dex)

echo "5/6 Alineando..."
"$ZIPALIGN" -f -p 4 "$BUILD/base.apk" "$BUILD/aligned.apk"

echo "6/6 Firmando..."
"$APKSIGNER" sign \
  --ks "$KS" --ks-pass "pass:$PASS" --key-pass "pass:$PASS" \
  --v1-signing-enabled true --v2-signing-enabled true \
  --out "$APK" "$BUILD/aligned.apk" >/dev/null

"$APKSIGNER" verify --print-certs "$APK" | head -8

echo ""
echo "APK listo: $APK"
ls -lh "$APK"
