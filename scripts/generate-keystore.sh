#!/usr/bin/env bash
# Generate the Drovery Play upload keystore.
#
# Deliberately interactive: keytool takes passwords on the prompt, never on the
# command line, so they never appear in `ps` output or shell history.
#
# Run once, ever. Back the result up offline.
set -euo pipefail

OUT_DIR="${DROVERY_KEY_DIR:-$HOME/.drovery-keys}"
KEYSTORE="$OUT_DIR/drovery-upload.jks"
ALIAS="${DROVERY_KEY_ALIAS:-drovery-upload}"
DNAME="CN=Drovery, OU=Mobile, O=Drovery, L=Jakarta, ST=DKI Jakarta, C=ID"

if [[ -f "$KEYSTORE" ]]; then
  echo "Refusing to overwrite the existing keystore at:" >&2
  echo "  $KEYSTORE" >&2
  echo "Replacing an upload key makes Play reject every future build." >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
chmod 700 "$OUT_DIR"

echo "Creating the Drovery upload key (RSA 2048, 10000 days)."
echo "You will be asked for a keystore password, then to confirm it."
echo

keytool -genkeypair -v \
  -keystore "$KEYSTORE" \
  -alias "$ALIAS" \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "$DNAME"

chmod 600 "$KEYSTORE"

cat <<INFO

Done.

  Keystore : $KEYSTORE
  Alias    : $ALIAS

Next:

  1. Back this file up somewhere offline. It is not in the repository and
     cannot be regenerated. Losing it is recoverable only by contacting Play
     support to reset the upload key.

  2. Print the SHA-256 fingerprint — you need it to restrict the Google Maps
     API key to this app:

       keytool -list -v -keystore "$KEYSTORE" -alias "$ALIAS" | grep 'SHA256:'

  3. Produce the value for the ANDROID_KEYSTORE_BASE64 GitHub secret:

       base64 -w0 "$KEYSTORE"

INFO
