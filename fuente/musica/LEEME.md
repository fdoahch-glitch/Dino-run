# Música de Dino Run
Siete temas propios, hechos con [ACE-Step 1.5](https://github.com/ACE-Step/ACE-Step-1.5) (licencia MIT), el mismo método de Dino Kart:
`inicio`, `hornitos`, `tolar`, `toqui`, `loma_koken`, `cerro_guido` y `jefe` (todos los guardianes).

1. **Generar**: `generar.py` tiene la descripción, los pulsos y las semillas de cada tema (dos versiones, a y b). Lo corre en GitHub
   `.github/workflows/musica.yml` ("Música IA", botón *Run workflow*) y deja los audios en bruto en `musica-cruda/` de esa rama. No publica nada.
2. **Bucle y volumen**: `python3 fuente/musica/bucle.py musica-cruda /tmp/musica` deja cada versión en bucle exacto, a -18 LUFS, con un `informe.json`.
3. **Elegir**: el mismo comando con `inicio=a hornitos=b …` (los siete) escribe los `.ogg` (Opus) y `temas.json` de esta carpeta.
   No hay que subir `musica-cruda/` a `main`.
4. `patch.py` (paso 79) mete `musica_inmodule.js` en el juego y `split.py` copia los `.ogg` a `www/musica/`.

El juego elige el tema solo (inicio, mundo por posición, jefe) y todo pasa por el botón de sonido. Si un archivo falla, vuelve la melodía antigua.
El workflow no usa `actions/cache`: los modelos desalojarían la clave de firma del APK, que vive ahí.
Prueba: `node fuente/pruebas/musica.js www`.
