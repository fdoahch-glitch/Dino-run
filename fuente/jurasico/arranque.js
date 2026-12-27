/* Enciende el juego cuando terminó de cargar: dibuja el inicio y quita la pantalla del logo (#drBoot).
   Si algo falla, esa misma pantalla lo dice y ofrece «Reintentar» (drJur.falla). */
const listo = () => window.drJ && window.drSV && window.drRegreso && window.drExp && window.drRopa && window.drM100 && window.drMontar && window.drAtras && window.drPlaySaved && document.getElementById("drHome");
const espera = ms => new Promise(f => setTimeout(f, ms));
import("./cuento.js").catch(e => console.warn("cuento", e));
(async () => {
  try {
    if (!CSS.supports("width", "1cqw")) throw new Error("Falta actualizar «Android System WebView» en Play Store");
    const t0 = performance.now(); while (!listo()) { if (performance.now() - t0 > 60000) throw new Error("El juego tardó demasiado en cargar"); await espera(60) }
    const m = await import("./escena.js"); await Promise.race([m.arranca(), espera(45000).then(() => { throw new Error("El inicio tardó demasiado en cargar") })]);
    window.drBootUI();
  } catch (e) { console.error("arranque:", e); window.drJur.falla(e instanceof TypeError ? "" : e.message) }
})();
