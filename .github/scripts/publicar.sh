#!/usr/bin/env bash
# Publica DinoRun.apk, sitio.zip y version.json como Release build-VER del repo indicado.
# Uso: publicar.sh dueño/repo VER   (con GH_TOKEN). Se puede repetir sin error si la Release ya existe.
set -euo pipefail
REPO="$1"; VER="$2"; TAG="build-$VER"
ARCHIVOS=(DinoRun.apk sitio.zip version.json)

# Un repo recién creado y vacío no admite Releases: se le pone un README.
if ! gh api "repos/$REPO/readme" --silent 2>/dev/null; then
  TEXTO=$(printf '# Dino Run\n\nDescarga la app: https://github.com/%s/releases/latest/download/DinoRun.apk\n' "$REPO" | base64 -w0)
  gh api -X PUT "repos/$REPO/contents/README.md" -f message="Descarga de Dino Run" -f content="$TEXTO" --silent
fi

if gh release view "$TAG" --repo "$REPO" >/dev/null 2>&1; then
  gh release upload "$TAG" "${ARCHIVOS[@]}" --repo "$REPO" --clobber
  # si el intento anterior se cortó a medio subir, quedó en borrador
  gh release edit "$TAG" --repo "$REPO" --draft=false --latest
else
  gh release create "$TAG" "${ARCHIVOS[@]}" --repo "$REPO" \
    --title "Dino Run · versión $VER" \
    --notes "App Android nativa de Dino Run (pantalla completa, sin Chrome). Instala DinoRun.apk una vez; después usa el botón ⟳ Actualización dentro del juego." \
    --latest
fi
