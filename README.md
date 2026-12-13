# Dino Run · app Android

App nativa de Android: el juego va dentro del APK y se muestra en un WebView propio a pantalla
completa (sin Chrome ni barras), con tope fijo de 60 FPS y la pantalla pedida a 60 Hz.

- `www/` – el juego (salida de `fuente/split.py` sobre `Dinorun_PC_y_celular.html`).
- `fuente/` – código con el que se arma el juego (`patch.py` + scripts) y `ajustes_usuario.json`.
- `android/` – la app (`Juego.java`).
- `.claude/skills/` – guías de gamedev para IA (ver `AGENTS.md`); no entran en el juego.
- `.github/workflows/apk.yml` – compila en cada cambio y publica en **Releases**:
  `DinoRun.apk`, `sitio.zip` y `version.json`.

## Actualizar sin reinstalar
Instala `DinoRun.apk` una vez. Después, cada cambio del juego que se suba a `main` queda en
Releases y en el juego basta tocar **⟳ Actualización** (pantalla de inicio o ⚙): baja `sitio.zip`
y se reinicia con la versión nueva. Solo hay que instalar un APK nuevo si cambia la app
(`android/`).
