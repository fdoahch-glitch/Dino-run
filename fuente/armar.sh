#!/bin/bash
# Arma el juego: original/ + patch.py -> un HTML -> split.py -> www/ (o la carpeta que se indique).   Uso: bash fuente/armar.sh [carpeta]
set -e
F="$(cd "$(dirname "$0")" && pwd)"; S="$(realpath -m "${1:-$F/../www}")"
mkdir -p /tmp/dr; rm -rf /tmp/dr/build; ln -s "$F" /tmp/dr/build
python3 "$F/patch.py" /tmp/dr/out.html
python3 "$F/split.py" /tmp/dr/out.html "$S"
