# Dino Run · app Android

App nativa de Android: el juego va dentro del APK y se muestra en un WebView propio a pantalla
completa (sin Chrome ni barras), con tope fijo de 60 FPS y la pantalla pedida a 60 Hz.

- `www/` – el juego (salida de `fuente/split.py` sobre `Dinorun_PC_y_celular.html`).
- `fuente/` – código con el que se arma el juego (`patch.py` + scripts) y `ajustes_usuario.json`.
- `android/` – la app (`Juego.java`).
- `.github/workflows/apk.yml` – compila en cada cambio y publica en **Releases**:
  `DinoRun.apk`, `sitio.zip` y `version.json`.

## Actualizar sin reinstalar
Instala `DinoRun.apk` una vez. Después, cada cambio del juego que se suba a `main` queda en
Releases y en el juego basta tocar **⟳ Actualización** (pantalla de inicio o ⚙): baja `sitio.zip`
y se reinicia con la versión nueva. Solo hay que instalar un APK nuevo si cambia la app
(`android/`).

## Repo privado + repo público de actualizaciones
Este repo es privado. Como la app baja las actualizaciones sin iniciar sesión, cada compilación
también se publica en el repo **público** `fdoahch-glitch/Dinorun-actualizaciones` (solo el juego
listo, sin código). Para eso el workflow usa el secreto `ACTUALIZACIONES_TOKEN`. La app busca
primero ahí y, si no hay nada, en este repo.
