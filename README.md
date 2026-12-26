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

## Repo privado o público
Las dos formas sirven. La app no inicia sesión en GitHub (y **nunca** debe llevar un token dentro), así
que con este repo privado no puede leer sus Releases. Por eso cada compilación copia `DinoRun.apk`,
`sitio.zip` y `version.json` al repo público `fdoahch-glitch/Dinorun-actualizaciones`, que no tiene
código. La app consulta los dos repos y usa la versión más alta.

- Descarga del APK sin cuenta: <https://github.com/fdoahch-glitch/Dinorun-actualizaciones/releases/latest/download/DinoRun.apk>
- Se prepara una sola vez: crear ese repo público y guardar aquí el secreto de Actions
  `ACTUALIZACIONES_TOKEN`, un token *fine-grained* limitado a ese repo con permiso
  **Contents: Read and write**. Si vence, la compilación falla en el último paso y se renueva.
- La Release en borrador `clave-de-firma` guarda la clave con que se firma el APK: **no borrarla**.

## Para IAs (ChatGPT, Codex, Claude): trabajo en curso
- **Toqui 2.0 (Mundo 3 rehecho en Blender):** antes de hacer cualquier cosa lee
  `fuente/mundo4/PROMPT_CHATGPT.md` y `fuente/mundo4/PROGRESO.md`. Haz la primera casilla sin
  marcar, márcala `- [x]` solo si quedó comprobada y agrega tu avance al final de la bitácora.
- Cómo se hizo un mundo 2.0: `fuente/mundo3/GUIA_PASO_A_PASO.md`.
- Original del juego para armarlo (`patch.py`): `fuente/original/`.
