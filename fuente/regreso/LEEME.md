# Razones para volver: misiones, racha, cofres, temporadas y eventos
- `regreso.js`: calendario, premios y la pantalla **Misiones** (Hoy, Semana, Temporada). Reemplaza la pantalla antigua; `patch.py` paso 75.
- `regreso_inmodule.js`: lo que pasa en la carrera (objeto del evento, estela, metros sin perder corazones).
- `regreso_kit.glb` e `iconos.js`: hechos en Blender. Para rehacerlos: `python blender/kit_regreso.py regreso_kit.glb /tmp/ico` y `python blender/empaca.py /tmp/ico iconos.js`.
- Números: `cfg.js`, `economia.regreso` y `economia.retos`.
- Reglas: ningún premio da vidas ni corazones, todo es gratis y nada necesita servidor (usa la fecha del teléfono).
- Para probar otra fecha en la consola: `window.drAhora=()=>new Date(2027,8,15)` y después `drOpenMis("t")`. `window.drRegreso` tiene los ganchos de prueba.
