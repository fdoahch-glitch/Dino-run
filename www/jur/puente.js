/* ===== PUENTE ENTRE EL DISEÑO JURÁSICO Y EL JUEGO =====
   El juego manda y aquí se mira en qué está (carga, carrera, pausa, derrota, récord, premio, duelo)
   para mostrar la pantalla nueva que corresponde. Los botones nuevos llaman a las mismas funciones o tocan los botones internos del juego (pausa, derrota, récord), que no se dibujan.
   MENÚ: #jur tapa todo y dibuja el inicio en 3D. CARRERA: #jur es transparente, no recibe toques y su dibujante 3D no existe. */
import {creaCarrera} from "./carrera.js";
import {abre, cierra, refresca, premio, ventana, atras, S, esperaRed} from "./pantallas.js";
import {limpio} from "./iconos.js";
import {MU, SV, abiertos, alJuego, deJuego} from "./datos.js";
const $d = i => document.getElementById(i);
export function creaPuente(E3) {
  const jur = $d("jur"), marco = $d("j-marco"), CA = creaCarrera({marco}), J = window.drJur;
  let modo = "menu", saliendo = 0, tc = 0, iv = 0, fuera = false;
  const est = () => window.drGameState ? window.drGameState() : {}, cargando = () => { const e = $d("drLoading"); return !!e && !e.hidden }, casa = () => { const e = $d("drHome"); return !!e && e.style.display !== "none" }, prende = i => { const e = $d(i); return !!e && e.classList.contains("on") }, abierto = i => { const e = $d(i); return !!e && !e.hidden }, flex = i => { const e = $d(i); return !!e && e.style.display === "flex" };
  const pone = m => { modo = m; jur.dataset.modo = m; document.body.classList.toggle("drJurMenu", m === "menu") };
  for (const n of ["pointerdown", "pointermove", "pointerup", "touchstart", "touchmove", "touchend", "click"]) jur.addEventListener(n, e => e.stopPropagation());   // el juego escucha toda la ventana

  /* quién corre: lo elegido en «Correr con» */
  const quien = () => { const sp = window.drGet ? window.drGet().spI | 0 : 0, q = sp ? MU.find(m => m[4] === sp) : null; if (q) return {k: q[0], solo: true}; const h = window.drMonta ? deJuego(window.drMonta()) : ""; return {k: h, solo: false} };
  function elige(k, solo) { const m = MU.find(x => x[0] === k); if (k && solo) window.drSetSp(m[4]); else window.drCorrerCon(alJuego(k) || "alan"); return E3.ponMonta(k, !!(k && solo)) }

  /* ---------- partir ---------- */
  const mundoActual = () => { const s = SV(), n = abiertos(); return Number.isInteger(s.worldSel) && s.worldSel >= 0 && s.worldSel < n ? s.worldSel : n - 1 };
  /* botón JUGAR: la primera vez lleva a la bienvenida de la historia; después repite el último lugar en Carrera rápida */
  function corre() { const s = SV(); if (!s.hi && !(s.tot && s.tot.runs) && !window.DR_MODO_PRUEBA) return abre("historia"); S.ir = {t: "rapida", p: mundoActual()}; abre("dificultad") }
  function lanza(ir, niv) {
    const p = ir.t === "diario" ? window.drHoy() % Math.min(5, window.drCap() + 1) : ir.p, q = quien(), dif = () => window.drJ.dif(niv); let ok = true;
    CA.viaje({cor: ir.red ? "mo_alan" : q.solo ? "d_" + q.k : "mo_" + (q.k || "alan"), lugar: MU[p][3]}); tc = performance.now(); saliendo = 1; E3.apaga();
    setTimeout(() => {
      try {
        if (ir.f) ok = ir.f() !== false;
        else if (ir.t === "historia") { if (ir.nueva && window.drTuto) window.drTuto.repetir(); ok = window.drCapituloIr(p, null, ir.fin); if (ok) dif() }
        else if (ir.t === "diario") { ok = window.drDiarioIr(); if (ok) dif() }
        else { window.drHist = false; window.drDiario = null; SV().worldSel = p; window.drSave(); ok = window.drPlaySaved(); if (ok) dif() }
      } catch (e) { console.error("partida", e); ok = false }
      if (!ok) aCasa(); E3.luz(0, .5)
    }, 60);
  }
  function parte(ir, niv) {
    S.nv = niv; const va = () => { cierra(true); setTimeout(() => E3.jugar(() => lanza(ir, niv)), 420) }, q = quien();
    /* los capítulos de la historia son de Alan: si había un dinosaurio solo, Alan se sube antes de salir */
    if (ir.t === "historia" && q.solo) { window.drCorrerCon(alJuego(q.k)); E3.ponMonta(q.k, false).then(va, va) } else va();
  }
  /* duelos y salas: el juego ya sabe partir; aquí solo se cruza el portal antes */
  const parteRed = (p, f) => { cierra(true); setTimeout(() => E3.jugar(() => lanza({t: "red", p, f, red: 1})), 420) };

  function aCasa() { saliendo = 0; CA.llega(); CA.para(); if (!S.premio) cierra(true); pone("menu"); const h = $d("drHome"); if (h && h.style.display === "none") h.style.display = "flex"; const q = quien(); E3.volver(); E3.ponMonta(q.k, q.solo).catch(() => {}); E3.enciende(); E3.luz(0, .4); refresca(); const f = S.luego; S.luego = null; setTimeout(f || hallazgos, 500) }
  /* fósiles descubiertos en la carrera: se avisan una vez, ya en el inicio, y el botón abre la Bitácora */
  function hallazgos() {
    const s = SV(), ya = (localStorage.getItem("drFzSeen") || "").split(","), L = (Array.isArray(s.fosNew) ? s.fosNew : []).filter(i => window.DR_FOSILES[i] && !ya.includes(String(i)));   // drFzSeen: los que ya había avisado la versión anterior if (!L.length || modo !== "menu" || fuera || S.cual || saliendo || window.drCuentoOn) return;
    s.fosNew = []; window.drSave(); localStorage.removeItem("drFzSeen"); const n = L.length, v = L.slice(0, 3);
    ventana(n > 1 ? "¡Hallazgos nuevos!" : "¡Hallazgo nuevo!", "i_fosil", `<div class="hal">${v.map(i => `<img src="jur/img/fo_${i}.webp" alt="">`).join("")}</div><p>${v.map(i => window.DR_FOSILES[i].n).join(", ")}${n > 3 ? ` y ${n - 3} más` : ""}</p>`, [["Ver en la Bitácora", "g_ver", () => { S.bit = "fos"; S.ficha = null; abre("bitacora") }], ["Después", "g_azul"]]);
  }
  const aCarrera = () => { saliendo = 0; if (S.cual) cierra(true); if (modo !== "juego") { pone("juego"); E3.apaga() } CA.empieza(); E3.luz(0, .5); CA.llega() };

  /* ---------- en qué está el juego ---------- */
  let auto = "", nt = "";   // pantalla que abrió el juego (no la persona)
  const pide = (k, f) => { if (auto === k) return; auto = k; f() };
  function mira() {
    const g = est(), car = cargando(), jugando = g.state === "play" && !g.inMenu;
    { const n = $d("drNotice"), a = n && n.style.display === "flex" ? $d("drNoticeTitle").textContent + "|" + $d("drNoticeText").textContent : ""; if (a !== nt) { nt = a; if (a) ventana(limpio($d("drNoticeTitle").textContent), "i_huella", `<p></p>`, [["Entendido", "g_ver", () => $d("drNoticeClose").click()]], limpio($d("drNoticeText").textContent)) } }
    if (fuera) { if (!prende("drTmP")) J.fuera(false); return }
    if (car) { if (!CA.viajando) { if (S.cual) cierra(true); const q = quien(); CA.viaje({cor: q.solo ? "d_" + q.k : "mo_" + (q.k || "alan"), lugar: MU[window.drPos | 0][3]}) } CA.carga(); return }
    if (saliendo) { if (jugando) aCarrera(); else if (performance.now() - tc > 6000 && !flex("drLanN")) aCasa(); return }
    if (jugando && modo === "menu") { aCarrera(); return }
    if (modo !== "juego") return;
    if (CA.viajando) CA.llega();
    const pz = $d("pz");
    /* si el juego ya volvió al inicio, el inicio manda aunque quede un premio abierto (si no, el marcador de la carrera quedaba encima) */
    const duelo = prende("drCompResult") || flex("drL2Res");
    if (casa() && !jugando && !duelo) { auto = ""; return aCasa() }
    if (S.premio) return;
    const rec = abierto("drRecord") && $d("drRecord").dataset.mode === "new";
    if (rec || abierto("drDefeat")) return pide("fin", () => { S.fin = rec ? "rec" : "int"; CA.para(); if (rec) E3.sonido("premio"); abre("fin", 2) });
    if (duelo) return pide("duelo", () => { CA.para(); esperaRed() });
    if (pz && !pz.hidden && !pz.classList.contains("cd")) return pide("pausa", () => abre("pausa", 2));
    if (window.drJ.eligiendo()) return pide("dificultad", () => { S.ir = {t: "motor"}; abre("dificultad", 2) });
    if (auto) { const k = auto; auto = ""; if (S.cual && k !== "duelo" || S.duelo) { S.duelo = 0; cierra(true) } }
    if (jugando && !CA.activo) CA.empieza();
    CA.paso();
  }
  const lazo = () => { try { mira() } catch (e) { if (!J.err || J.err < 5) { J.err = (J.err || 0) + 1; console.warn("puente", e) } } iv = setTimeout(lazo, modo === "juego" ? 125 : 90) };

  /* premios y victoria: los pide progreso_ui.js. sigue() devuelve el control a la carrera */
  J.premio = (o, sigue) => { CA.para(); premio(o, () => { auto = ""; sigue && sigue(); if (modo === "menu") setTimeout(hallazgos, 700) }) };
  J.tapa = () => modo === "menu" && !fuera; J.modo = () => modo; J.refresca = () => { if (modo === "menu") refresca() };
  /* «Ajustar tamaños» usa la pista de verdad: mientras está abierto, el diseño nuevo se hace a un lado */
  J.fuera = si => { fuera = si; jur.classList.toggle("fuera", si); document.body.classList.toggle("drJurMenu", !si); if (si) E3.apaga(); else { const q = quien(); E3.volver(); E3.enciende(); E3.ponMonta(q.k, q.solo).catch(() => {}) } };

  /* botón Atrás de Android */
  const antes = window.drAtras;
  window.drAtras = () => { try { if (window.drBaila && window.drBaila.salta()) return true; if (fuera) return antes ? antes() : false; if (saliendo || CA.viajando || E3.modo === "va") return true; if (atras()) return true; if (modo === "menu") return false } catch (e) { console.warn(e) } return antes ? antes() : false };

  pone("menu");
  return {MU, CA, corre, parte, parteRed, quien, elige, mundoActual, aCasa, get modo() { return modo }, suelta: k => { if (auto === k || !k) auto = "" },
    async listo() { const q = quien(); jur.classList.add("si"); lazo(); if (q.k) await Promise.race([E3.ponMonta(q.k, q.solo).catch(() => {}), new Promise(f => setTimeout(f, 6000))]) }};
}
