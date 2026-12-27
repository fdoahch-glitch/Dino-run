/* ===== EL CUENTO DE ALAN (27-dic) =====
   La historia animada del Libro Huellas, con música y sin narración (la voz se agregará más adelante).
   Partes (cuento/*.mp4, 1080x1920 a 60 cuadros): apertura, libre0..libre4 (Alan y el dinosaurio que libera en cada mundo) y final (los cinco libres y agradecimientos).
   - ver(["apertura", …], sigue): las muestra seguidas a pantalla completa y llama a sigue() una sola vez, al terminar, al omitir o si algo falla. Nunca deja el juego detenido.
   - Cuándo salen solas: la apertura, la primera vez que se toca «Comenzar historia» (o, si no pasó por ahí, al terminar el tutorial en Modo Historia); libreN, al vencer por primera vez a cada guardián; el final, al vencer al T-Rex
     (tutorial_inmodule.js y progreso_ui.js). SV.cv guarda lo ya visto (ap = apertura; la «a» de build-177 no cuenta, porque desde el menú se oía sin verse). Se repiten desde Modo Historia con «Ver historia».
   - Mientras se ve, window.drCuentoOn=1: el juego no dibuja (los 60 cuadros son para el video), no suena ni se pone en pausa.
   - Al salir de la app el video se detiene en el acto y sigue donde iba al volver. */
(() => {
  const css = document.createElement("style"); css.textContent =
    "#drCuento{position:fixed;inset:0;z-index:2147483500;background:#070b1c;opacity:0;transition:opacity .45s;touch-action:none;user-select:none;-webkit-user-select:none}#drCuento.si{opacity:1}" +
    "#drCuento video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s}#drCuento video.si{opacity:1}@media (min-aspect-ratio:9/16){#drCuento video{object-fit:contain}}" +
    "#drCuento button{position:absolute;right:14px;top:calc(env(safe-area-inset-top,0px) + 16px);min-width:104px;min-height:48px;padding:0 18px;border:0;border-radius:24px;background:#1a1208b8;box-shadow:0 0 0 2px #d9a441;color:#fff8e0;font:400 18px Lilita,DRLilita,'Trebuchet MS',sans-serif}";
  document.head.appendChild(css);
  const base = new URL("cuento/", import.meta.url).href, espera = ms => new Promise(f => setTimeout(f, ms));
  let salta = null;
  const suena = () => { try { return window.drJ.snd() } catch (e) { return true } };
  /* el video se lee entero antes de empezar: el WebView no sirve archivos por partes y así tampoco se corta */
  const trae = n => { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); return fetch(base + n + ".mp4", {signal: c.signal}).then(r => { if (!r.ok) throw new Error(n + " " + r.status); return r.arrayBuffer() }).then(b => URL.createObjectURL(new Blob([b], {type: "video/mp4"}))).finally(() => clearTimeout(t)) };
  /* termina al acabar el video, al omitir, o si se queda pegado 6 s sin avanzar con la app a la vista */
  const pasa = (v, url, fuera) => new Promise(fin => {
    if (fuera()) return fin();
    let ult = -1, quieto = 0; const calla = () => { if (document.hidden) v.pause() }; document.addEventListener("visibilitychange", calla);
    const sale = () => { clearInterval(iv); document.removeEventListener("visibilitychange", calla); v.pause(); v.onended = v.onerror = v.onplaying = null; fin() };
    const toca = () => { const p = v.play(); if (p) p.catch(() => { if (!v.muted && !document.hidden) { v.muted = true; v.play().catch(() => {}) } }) };
    const iv = setInterval(() => { if (fuera()) return sale(); if (document.hidden) { if (!v.paused) v.pause(); return } if (v.paused && !v.ended) toca(); if (v.currentTime !== ult) { ult = v.currentTime; quieto = 0 } else if (++quieto > 24) { console.warn("cuento: el video no avanza"); sale() } }, 250);
    v.onended = sale; v.onerror = () => { console.warn("cuento: no se pudo ver"); sale() }; v.onplaying = () => v.classList.add("si"); v.muted = !suena(); v.src = url; toca();
  });
  async function ver(partes, sigue) {
    if (window.drCuentoOn) return; window.drCuentoOn = 1;
    const d = document.createElement("div"); d.id = "drCuento"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "El cuento de Alan");
    const v = document.createElement("video"); v.playsInline = true; v.disablePictureInPicture = true; const b = document.createElement("button"); b.type = "button"; b.textContent = "Omitir ›"; d.append(v, b);
    let fuera = false; const antes = window.drAtras; salta = () => { fuera = true }; window.drAtras = () => { salta(); return true };
    for (const n of ["pointerdown", "pointermove", "pointerup", "touchstart", "touchmove", "touchend", "click", "keydown"]) d.addEventListener(n, e => e.stopPropagation());
    b.addEventListener("click", () => salta());
    document.body.appendChild(d); void d.offsetWidth; d.classList.add("si");
    try {
      let sig = trae(partes[0]);
      for (let i = 0; i < partes.length && !fuera; i++) {
        const url = await sig; sig = i + 1 < partes.length ? trae(partes[i + 1]) : null; if (sig) sig.catch(() => {});
        await pasa(v, url, () => fuera); v.classList.remove("si"); await espera(fuera ? 0 : 300); v.pause(); URL.revokeObjectURL(url);
      }
      if (sig) sig.then(u => URL.revokeObjectURL(u), () => {});
    } catch (e) { console.warn("cuento", e) }
    v.removeAttribute("src"); v.load(); window.drAtras = antes; window.drCuentoOn = 0; salta = null;
    try { sigue && sigue() } catch (e) { console.warn("cuento", e) }
    d.classList.remove("si"); d.style.pointerEvents = "none"; setTimeout(() => d.remove(), 500);
  }
  const ya = k => { const s = window.drSV; return !s || !!(s.cv && s.cv[k]) };   // solo pregunta; visto() además lo anota
  const visto = k => { const s = window.drSV; if (!s) return true; s.cv = s.cv || {}; if (s.cv[k]) return true; s.cv[k] = 1; try { window.drSave() } catch (e) {} return false };
  window.drCuento = {ver, visto, ya,
    /* al vencer a un guardián en Modo Historia, solo la primera vez */
    libera(p, sigue) { if (!window.drHist || !window.drCarreraSolo() || !(p >= 0 && p < 5) || visto("l" + p)) return false; ver(["libre" + p], sigue); return true },
    /* lo que ya vivió el jugador, en orden (el modo prueba lo muestra completo) */
    partes() { const s = window.drSV || {}, t = !!window.DR_MODO_PRUEBA, hj = s.hj || {}; return [...(t || ya("ap") ? ["apertura"] : []), ...[0, 1, 2, 3, 4].filter(p => t || hj[p]).map(p => "libre" + p), ...(t || s.rexFinal ? ["final"] : [])] }};
  window.drHistoriaIntro = sigue => { if (visto("ap")) sigue && sigue(); else ver(["apertura"], sigue) };
})();
