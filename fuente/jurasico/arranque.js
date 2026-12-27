/* Enciende el diseño jurásico cuando el juego ya terminó de cargar. Si algo falla (o el celular no puede con el lienzo del inicio), vuelven solas las pantallas anteriores. */
const listo = () => window.drJ && window.drSV && window.drRegreso && window.drExp && window.drRopa && window.drM100 && window.drMontar && window.drAtras && window.drKit && window.drPlaySaved && document.getElementById("drHome");
const espera = ms => new Promise(f => setTimeout(f, ms));
import("./cuento.js").catch(e => console.warn("cuento", e));   // la historia animada también sirve con las pantallas anteriores
(async () => {
  try {
    if (!CSS.supports("width", "1cqw")) throw new Error("este navegador no dibuja el diseño nuevo");
    const t0 = performance.now(); while (!listo()) { if (performance.now() - t0 > 60000) throw new Error("el juego tardó demasiado en cargar"); await espera(60) }
    const m = await import("./escena.js"); await Promise.race([m.arranca(), espera(45000).then(() => { throw new Error("el inicio tardó demasiado") })]);
    document.body.classList.add("drJurOn"); window.drBootUI && window.drBootUI();
  } catch (e) { console.warn("inicio jurásico:", e); window.drJur.falla() }
})();
