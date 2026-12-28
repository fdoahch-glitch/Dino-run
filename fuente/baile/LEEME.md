# Bailes de victoria (28-dic, pedido del dueño)

Al vencer al guardián de un mundo o lograr un nuevo récord bailan Alan y su dinosaurio, 8,5 segundos, y se salta con un toque o con Atrás.
Montado bailan los dos; a pie llega el dinosaurio de ese mundo; con un dinosaurio solo llega Alan. En los duelos no hay baile: la carrera del otro sigue.

- `baile.js`: los pasos, escritos con ángulos de articulaciones de verdad y con topes (`LIM`). No hay modelos ni animaciones nuevas.
- `baile_inmodule.js`: cuándo se baila, quién llega, la cámara, el cartel, los papelitos y la música (`../sonidos/baile.ogg`, 120 pulsos por minuto).
- Prueba: `node fuente/pruebas/baile.js <carpeta www> <puerto> <alan|chile|atacama|arackar|stego|gonkoken> <solo 0|1> <mundo 0-4>`. Mide codos, rodillas,
  hombros, cuello, manos y pies en cada cuadro, con el modelo ya posado. **Si cambias un paso, vuelve a pasarla para Alan a pie y para los cinco dinos.**

Cuidados: el reposo de Alan se toma al cargarlo (`gestos.js`, `g.baile`) y el de los dinos sale de la piel más la altura que anota `dinos/agacha.js`
(`userData.cadera`). Mientras bailan, `D.anim` queda en pausa para que nadie más mueva esos huesos.
