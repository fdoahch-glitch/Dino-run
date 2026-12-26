#!/usr/bin/env bash
# Deja la clave de firma en ARCHIVO: la de la caché, si no la del respaldo, y si no hay ninguna crea una.
# El respaldo es una Release en borrador, visible solo para quien puede escribir en el repo.
# Uso: clave.sh dueño/repo ARCHIVO   (con GH_TOKEN)
set -euo pipefail
REPO="$1"; CLAVE="$2"; TAG="clave-de-firma"; NOMBRE="debug.keystore"
mkdir -p "$(dirname "$CLAVE")"

# Si esta consulta falla se detiene todo: es mejor no compilar que firmar con una clave distinta.
ASSET=$(gh api --paginate "repos/$REPO/releases?per_page=100" \
  --jq ".[] | select(.draft and .tag_name==\"$TAG\") | .assets[] | select(.name==\"$NOMBRE\") | .id" | head -n1)

if [ -n "$ASSET" ]; then
  if [ ! -s "$CLAVE" ]; then
    gh api -H "Accept: application/octet-stream" "repos/$REPO/releases/assets/$ASSET" > "$CLAVE"
    echo "Clave recuperada del respaldo."
  fi
else
  if [ ! -s "$CLAVE" ]; then
    echo "::warning::No había clave de firma guardada: se crea una nueva. Este APK no se podrá instalar encima de los anteriores (hay que desinstalar)."
    keytool -genkeypair -keystore "$CLAVE" -storepass android -keypass android \
      -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
  fi
  TMP=$(mktemp -d); cp "$CLAVE" "$TMP/$NOMBRE"
  gh release create "$TAG" "$TMP/$NOMBRE" --repo "$REPO" --draft \
    --title "Clave de firma del APK (no borrar ni publicar)" \
    --notes "Respaldo automático de la clave con que se firma DinoRun.apk."
  rm -rf "$TMP"
  echo "Clave respaldada."
fi
keytool -list -keystore "$CLAVE" -storepass android >/dev/null   # que sea una clave válida
