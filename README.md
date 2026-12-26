# Dino Run · app Android

App nativa de Android: el juego va dentro del APK y se muestra en un WebView propio a pantalla
completa (sin Chrome ni barras), con tope fijo de 60 FPS y la pantalla pedida a 60 Hz.

- `www/` – el juego (salida de `fuente/split.py` sobre `Dinorun_PC_y_celular.html`).
- `fuente/` – código con el que se arma el juego (`patch.py` + scripts) y `ajustes_visuales.json` (archivo de "Exportar ajustes": tamaños, cámara, luz y calidad con que parte el juego; para aplicarlo, reemplázalo y vuelve a armar).
- `android/` – la app (`Juego.java`).
- `.claude/skills/` – guías de gamedev para IA (ver `AGENTS.md`); no entran en el juego.
- `.github/workflows/apk.yml` – compila en cada cambio y publica en **Releases**:
  `DinoRun.apk`, `sitio.zip` y `version.json`.

## Actualizar sin reinstalar
Instala `DinoRun.apk` una vez. Después, cada cambio del juego que se suba a `main` queda en
Releases y en el juego basta tocar **⟳ Actualización** (pantalla de inicio o ⚙): baja `sitio.zip`
y se reinicia con la versión nueva. Solo hay que instalar un APK nuevo si cambia la app
(`android/`).

## Para IAs (ChatGPT, Codex, Claude): trabajo en curso
- **Toqui 2.0 (Mundo 3 rehecho en Blender):** antes de hacer cualquier cosa lee
  `fuente/mundo4/PROMPT_CHATGPT.md` y `fuente/mundo4/PROGRESO.md`. Haz la primera casilla sin
  marcar, márcala `- [x]` solo si quedó comprobada y agrega tu avance al final de la bitácora.
- Cómo se hizo un mundo 2.0: `fuente/mundo3/GUIA_PASO_A_PASO.md`.
- Original del juego para armarlo (`patch.py`): `fuente/original/`.

## Editor visual para Windows (`editor-pc/`)
Programa `.exe` (Electron) para editar el juego pieza por pieza: pantallas (fondos, botones, textos,
logo), objetos de la pista y del escenario (GLB), tienda, dinosaurios, mascotas y economía. Se
arrastran imágenes o `.glb` desde Windows y se sueltan sobre el elemento.

- Descarga: Releases → **Editor Dino Run para Windows** (`editor-pc-v…`).
- La primera vez pide un token de GitHub (fine-grained, solo este repo, *Contents: Read and write*).
- Al abrir baja `www/` de la rama `main` y enciende el editor (`window.DR_EDITOR`).
- **⬆ Guardar y subir a GitHub** escribe `www/cambios_editor.js` (`window.DR_EDITOR_PACK`, lo lee
  `fuente/cfg.js`) en `main` → se compila el APK y en el celular basta **⟳ Actualización**.
- Respaldo de cada subida en `Documentos\Editor Dino Run\respaldos`.
- `.github/workflows/editor-pc.yml` compila el `.exe` en cada cambio de `editor-pc/` (Release con
  `--latest=false` para no tapar la del APK).
