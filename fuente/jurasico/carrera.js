/* ===== MARCADOR DE LA CARRERA =====
   Todo lo que se ve encima de la pista con el diseño jurásico: carga, puntos, corazones, metas, poderes, avisos, tutorial, cuenta 3-2-1 y carteles de jefes.
   No calcula nada: copia lo que ya sabe el juego (window.drJ, drMetaJ, drPodEstado y los carteles de siempre, que quedan ocultos).
   Los números se leen 8 veces por segundo y solo se escribe lo que cambió; las animaciones son transform y opacity. */
import {I, fmt, icoDe, limpio, IMOD} from "./iconos.js";
export function creaCarrera({marco, abre}) {
  const D = document, H = D.createElement("div"); H.id = "j-car3";
  H.innerHTML = `<div id="j-hud"><div class="hp h1">${I("i_copa")}<b class="t" id="j-hpt">0</b></div><div class="hp h2" id="j-hco"></div><div class="hp h3">${I("i_huevo")}<b class="t" id="j-hhu">0</b></div><div class="hp h4">${I("i_moneda")}<b class="t" id="j-hmo">0</b></div>
<button id="j-hpa" aria-label="Pausa">${I("pausa")}</button><button id="j-hca" aria-label="Cambiar la cámara">${I("camara")}</button>
<div id="j-hme">${["i_metros", "i_huevo", "i_flecha", "i_pum"].map(m => `<span>${I(m)}<b class="t"></b></span>`).join("")}</div><div id="j-hpo"></div></div>
<div id="j-jba"><b class="t"></b><div class="bar"><i></i><u></u><u></u></div></div>
<div id="j-avi" role="status"></div>
<div id="j-tut"><div class="ca f"><h3 class="t"></h3><p class="t"></p><div class="pu">${"<i></i>".repeat(6)}</div></div><div class="ma">${I("i_flecha", "fl")}${I("i_mano", "de")}</div><button id="j-tutx" class="bo g">Omitir</button></div>
<div id="j-cue"></div>
<div id="j-jef"><i class="a"></i><i class="b"></i><div class="tm t">¡La tierra tiembla!</div><div class="nm f"><b class="t"></b><small class="t"></small></div><div class="sk t">Toca para seguir</div></div>
<div id="j-via3"><div class="gir"></div><div class="cen"><img class="cor" alt=""></div><div class="lug"><img src="jur/img/t_vacio.webp" alt=""><b class="t"></b></div><div class="pap"><b>¿Sabías que…?</b><span></span></div><div class="bar"><i></i><b>0 %</b></div><p class="t"></p></div>`;
  marco.append(H);
  const $ = q => H.querySelector(q), $d = i => D.getElementById(i), hud = $("#j-hud"), cl = (e, c, v) => { if (e.classList.contains(c) !== !!v) e.classList.toggle(c, !!v) };
  const pon = (e, t) => { if (e.textContent !== t) e.textContent = t };
  const N = {p: $("#j-hpt"), h: $("#j-hhu"), c: $("#j-hmo"), v: $("#j-hco"), me: $("#j-hme"), po: $("#j-hpo"), jb: $("#j-jba"), av: $("#j-avi"), tu: $("#j-tut"), cu: $("#j-cue"), je: $("#j-jef"), vi: $("#j-via3")};
  const metas = [...N.me.children].map(e => [e, e.lastChild]);
  let vm = 3, lv = -1, on = false;

  /* ---------- números ---------- */
  function numeros() {
    const h = window.drJ.hud(); pon(N.p, fmt(h.p)); pon(N.h, fmt(h.h)); pon(N.c, fmt(h.c)); if (h.m < 3) vm = Math.max(1, h.v); else if (h.v > vm) vm = h.v; vm = Math.min(5, vm);
    if (h.v + "/" + vm !== lv) { const baja = lv !== -1 && h.v < parseInt(lv); lv = h.v + "/" + vm; N.v.innerHTML = Array.from({length: vm}, (_, i) => I(i < h.v ? "i_cora" : "i_cora0")).join(""); cl(N.v, "c4", vm > 3); cl(N.v, "c5", vm > 4); if (baja) { N.v.classList.remove("pam"); void N.v.offsetWidth; N.v.classList.add("pam") } }
    const M = window.drMetaJ, hay = D.body.classList.contains("drMjOn") && M; cl(N.me, "no", !hay);
    if (hay) { const f = M.estado().falta, v = [f.m, f.h, f.s, f.e]; metas.forEach(([e, b], i) => { cl(e, "ok", !v[i]); pon(b, v[i] ? i ? fmt(v[i]) : fmt(Math.ceil(v[i] / 10) * 10) + " m" : "✓") }) }
  }
  /* ---------- poderes, fruta y racha ---------- */
  const pods = {};
  function poderes() {
    const d = window.drPodEstado && window.drPodEstado(), ya = {}, hay = (k, ic, p, t, fin) => { ya[k] = 1; let e = pods[k]; if (!e) { e = pods[k] = D.createElement("div"); e.className = "pod"; e.innerHTML = I(ic) + '<b class="t"></b>'; N.po.append(e) } const q = p.toFixed(2); if (e.p !== q) { e.p = q; e.style.setProperty("--p", q) } pon(e.lastChild, t); cl(e, "fin", fin) };
    if (d) { for (const x of d.L) hay(x.k, IMOD[x.k] || "m_shield", x.p, x.s ? x.s + " s" : "", x.s > 0 && x.s <= 2); if (d.fr > 0) hay("fruta", "i_fruta", d.fr / d.meta, d.fr + "/" + d.meta); if (d.racha > 1) hay("racha", "i_fuego", 1, "×" + d.racha) }
    for (const k in pods) if (!ya[k]) { pods[k].remove(); delete pods[k] }
  }
  /* ---------- barra del guardián: sirve para cualquiera de los jefes ---------- */
  const BAR = ["drCLBar", "drGABar", "drABar", "drGBar", "drJFBar", "drTFBar", "drVgBar", "drBossBar"], bi = N.jb.querySelector("i"); let bt = "", bw = -1;
  const trex = () => { const e = $d("drTFBar"); return !!e && e.style.display === "block" };   // pelea final: la cabeza del T-Rex llega hasta arriba, así que la barra y los avisos van abajo
  function jefe() {
    let q = null; for (const k of BAR) { const e = $d(k); if (e && e.style.display === "block") { q = e; break } } const cine = N.je.classList.contains("cine"); cl(N.jb, "si", q && !cine); cl(hud, "jefe", q || D.body.classList.contains("drEntCine")); if (!q) return; cl(N.jb, "baja", trex());
    const t = limpio((q.firstElementChild.querySelector(".t") || q.firstElementChild).textContent).split("·").map(x => x.trim()).filter(x => x && !/jefe final/i.test(x))[0] || "Guardián"; if (t !== bt) { bt = t; pon(N.jb.querySelector("b"), t) }
    const f = q.querySelector(".bf"), w = f ? /%/.test(f.style.width) ? parseFloat(f.style.width) : (m => m ? m[1] * 100 : 100)((f.style.transform || "").match(/scaleX\(([\d.]+)/)) : 100; if (w !== bw) { bw = w; bi.style.transform = `translateX(${Math.max(0, Math.min(100, w)) - 100}%)` }
  }
  /* ---------- avisos: un solo cartel para todos los mensajes ---------- */
  let ta = 0;
  function aviso(ic, a, b, s = 2.6) { if (N.tu.classList.contains("si") || /^\W*Venciste a/.test(a)) return; N.av.innerHTML = `${I(ic)}<span class="t"></span>`; const e = N.av.lastChild; e.textContent = a; cl(N.av, "baja", trex()); cl(N.av, "lar", a.length + (b || "").length > (b ? 44 : 62)); if (b) { const m = D.createElement("small"); m.textContent = b; e.append(m) } cl(N.av, "si", false); void N.av.offsetWidth; cl(N.av, "si", true); clearTimeout(ta); ta = setTimeout(() => cl(N.av, "si", false), s * 1000) }
  const mensaje = (t, s) => { if (!on || !t.trim()) return; const x = limpio(t), i = x.search(/[.:!] /); i > 5 && i < 44 && x.length > 30 ? aviso(icoDe(t), x.slice(0, i + 1).replace(/\.$/, ""), x.slice(i + 2), s) : aviso(icoDe(t), x, "", s) };
  const mira = (id, f, x) => { const e = $d(id); if (e) new MutationObserver(() => { try { f(e) } catch (er) { console.warn("marcador", er) } }).observe(e, x || {childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class", "style"]}); return e };
  mira("drTT", e => mensaje(e.textContent, 2.8), {childList: true});
  mira("drMeta", e => { if (e.classList.contains("on") && e.children.length) { const b = e.querySelector("b"), m = e.querySelector("small"); on && aviso(icoDe(e.textContent, "i_copa"), limpio(b.textContent), limpio(m.textContent), 3.4) } }, {childList: true});
  mira("drPorque", e => { const b = e.querySelector("b"), m = e.querySelector("small"); if (on && b) aviso(icoDe(e.textContent, "i_pum"), limpio(b.textContent), m ? limpio(m.textContent) : "", 2.8); else mensaje(e.textContent, 2.8) }, {childList: true});
  /* ---------- entrada, fases y derrota de los jefes ---------- */
  let tj = 0; const je = c => { N.je.className = c }, nombre = (a, b, c) => { const n = N.je.querySelector(".nm"); n.className = "nm f " + (c || ""); n.children[0].textContent = a; n.children[0].style.fontSize = `calc(var(--u)*${Math.min(11.5, 118 / Math.max(6, a.length * .58, ...a.split(" ").map(x => x.length))).toFixed(2)})`; n.children[1].textContent = b };
  mira("drEntr", e => { clearTimeout(tj); if (!e.classList.contains("on")) return je(""); const b = e.querySelector(".nm b").textContent, s = e.querySelector(".nm small").textContent; if (e.classList.contains("nombre")) nombre(limpio(b), limpio(s), /derrot/i.test(b + s) ? "ganado" : ""); pon(N.je.querySelector(".tm"), limpio(e.querySelector(".tm").textContent)); je("si " + [...e.classList].filter(x => x !== "on").join(" ")) });
  const corto = (a, b, c, s) => { if ($d("drEntr") && $d("drEntr").classList.contains("on")) return; nombre(a, b, c); je("si nombre libre"); clearTimeout(tj); tj = setTimeout(() => je(""), s) };
  mira("drMiniB", e => { if (e.className === "on") corto(e.querySelector("b").textContent, limpio(e.querySelector("small").textContent).replace(/^MINI JEFE/, "Mini jefe").replace("DE", "de"), "mini", 2300) });
  mira("drFaseBan", e => { if (e.classList.contains("on")) { const m = e.querySelector("small"); corto(e.firstChild.textContent.replace("FASE", "Fase"), m ? m.textContent.replace(/^[^:]*:\s*/, "").replace(/^./, x => x.toUpperCase()) : "", "fase" + (e.classList.contains("f3") ? " f3" : " f2"), 2600) } });
  /* ---------- tutorial ---------- */
  const GI = {"180": "l", "0": "r", "-90": "u", "90": "d"};
  mira("drTut", e => { const o = e.classList.contains("on"); cl(N.tu, "si", o); if (!o) return; pon(N.tu.querySelector("h3"), e.querySelector("h3").textContent); pon(N.tu.querySelector("p"), e.querySelector("p").textContent); const a = e.querySelectorAll(".pu i"); N.tu.querySelectorAll(".pu i").forEach((x, i) => { if (a[i] && x.className !== a[i].className) x.className = a[i].className }); const m = e.querySelector(".ma"), g = (e.querySelector(".gi").style.transform.match(/-?\d+/) || ["0"])[0], c = "ma" + (m.classList.contains("on") ? " si g" + GI[g] : ""), q = N.tu.querySelector(".ma"); if (q.className !== c) q.className = c });
  $("#j-tutx").addEventListener("click", () => $d("drTutX").click());
  /* ---------- cuenta 3, 2, 1: al volver de la pausa y al partir un duelo ---------- */
  let nc = ""; const cuenta = t => { if (t === nc) return; nc = t; N.cu.innerHTML = /^[123]$/.test(t) ? I("n" + t) : "" };
  mira("pz", e => cuenta(!e.hidden && e.classList.contains("cd") ? $d("pzc").textContent.trim() : ""), {childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden"]});
  mira("drDueloIni", e => { const t = e.style.display === "none" ? "" : e.textContent.trim(); if (/^\d?$/.test(t)) cuenta(t); else { cuenta(""); aviso("i_wifi", limpio(t), "", 4) } });
  /* ---------- botones ---------- */
  $("#j-hpa").addEventListener("click", () => { window.drPausaYa && window.drPausaYa() });
  $("#j-hca").addEventListener("click", () => { const b = $d("cb2"); b && b.click(); aviso("i_camara", b && /alta/i.test(b.textContent) ? "Cámara alta" : "Cámara clásica", "", 1.6) });

  /* ---------- carga: une el portal con la carrera ---------- */
  let pv = 0;
  function viaje({cor, lugar}) { pv = 0; N.vi.querySelector(".cor").src = `jur/img/${cor}.webp`; N.vi.querySelector(".lug b").textContent = lugar; N.vi.querySelector(".pap span").textContent = window.drDato ? window.drDato().replace(/^¿Sabías que /, "¿Sabías que ") : ""; avance(4, "Cruzando el portal…"); cl(N.vi, "si", true) }
  function avance(p, t) { pv = Math.max(pv, p); N.vi.querySelector(".bar i").style.transform = `translateX(${pv - 100}%)`; pon(N.vi.querySelector(".bar b"), Math.round(pv) + " %"); if (t) pon(N.vi.querySelector("p"), t) }
  function carga() { const p = parseFloat(($d("drLoadPct") || {}).textContent) || 0; avance(4 + p * .95, p < 25 ? "Cruzando el portal…" : p < 55 ? "Despertando a los dinosaurios…" : p < 85 ? "Escondiendo huevos en la pista…" : "¡Casi listo!") }

  return {viaje, carga, get activo() { return on }, llega: () => { avance(100, "¡A correr!"); cl(N.vi, "si", false) }, get viajando() { return N.vi.classList.contains("si") }, aviso, metas: () => window.drMetaJ,
    empieza() { on = true; vm = 3; lv = -1; cl(hud, "si", true); cl(hud, "du", !!(window.drL2 && window.drL2.on)) },
    paso() { if (!on) return; numeros(); poderes(); jefe() },
    para() { on = false; hud.className = ""; cl(N.jb, "si", false); cl(N.av, "si", false); je(""); cl(N.tu, "si", false); cuenta("") }};
}
