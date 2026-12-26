/* Lo que las pantallas necesitan saber de la partida, leído siempre en vivo del juego. */
export const MU = [["arackar", "Arackar", 1993, "Humedal de Hornitos", 2], ["ata", "Atacamatitán", 2001, "Quebrada del Tolar", 1], ["chile", "Chilesaurus", 2004, "Valle del Toqui", 4], ["gonk", "Gonkoken", 2013, "Loma Koken", 5], ["stego", "Stegouros", 2018, "Cerro Guido", 3]];   // clave, nombre, año, lugar, número de dinosaurio en el juego
/* el juego llama «atacama» y «gonkoken» a dos monturas que aquí (dibujos y pantallas) son «ata» y «gonk» */
const ALIAS = {ata: "atacama", gonk: "gonkoken"}; export const alJuego = k => ALIAS[k] || k, deJuego = k => Object.keys(ALIAS).find(x => ALIAS[x] === k) || k;
export const SV = () => window.drSV, ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ""; localStorage.setItem(k, v) } catch (e) {} return "" };
export const MON = {c: ["coins", "i_moneda", "monedas", "moneda"], g: ["gold", "i_oro", "huevos dorados", "huevo dorado"], f: ["fos", "i_fosil", "fósiles", "fósil"]};
export const saldo = k => { const s = SV(); return k === "c" ? s.coins | 0 : k === "g" ? s.gold | 0 : Math.max(0, (s.fos | 0) - (s.fosSp | 0)) };
export const paga = (k, n) => { const s = SV(); if (saldo(k) < n) return false; if (k === "c") s.coins -= n; else if (k === "g") s.gold -= n; else s.fosSp = (s.fosSp | 0) + n; return true };
export const guarda = () => { window.drSave(); try { window.drShopChanged && window.drShopChanged() } catch (e) {} };
export const abiertos = () => Math.max(1, Math.min(5, SV().story | 0)), rescatado = i => window.drDinoLibre(MU[i][4]), cap = () => window.drCap();
export const nombre = () => ls("drPlayerName") || "Alan";
export const DIF = {easy: "Fácil", medium: "Medio", hard: "Difícil", extreme: "Extremo"};
export const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"], hoyTxt = () => { const d = new Date; return d.getDate() + " de " + MES[d.getMonth()] };
/* ---------- tienda ---------- */
const NOM = {m3: "Velocirráptor", m7: "Parasaurolofo", m8: "Paquicefalosaurio", m12: "Tiranosaurio Rex", z6: "Garra de Raptor", z7: "Cristal de Poder", z8: "Hoja Ancestral", z9: "Hueso Tallado", z10: "Araucaria Fósil"};   // nombres largos o en inglés que no cabían en su placa
const tx = t => String(t).replace(/\+(\d+)%/g, "$1 % más").replace(/(\d)%/g, "$1 %");
export const mios = () => SV().shopOwn || (SV().shopOwn = []);
export const cosas = t => (window.drShopIT || []).filter(i => i[1] === t).map(i => ({id: i[0], n: NOM[i[0]] || i[2], p: +i[3] || 0, m: i[4] || "c", w: i[4] === "c" ? i[5] | 0 : 0, tx: tx(i[6]), mio: mios().includes(i[0])}));
export const mundoOK = q => !q.w || SV().story - 1 >= q.w || q.mio;
const R = () => window.drRopa;
export const ropa = () => R().R.filter(r => r.w == null || R().mio(r) || window.drM100.cayo(r.w)).map(r => ({id: r.id, l: r.l, n: r.n, p: r.p, m: r.m || "c", w: 0, tx: r.tx, mio: R().mio(r), sale: r.p ? "" : R().saleDe(r)}));
export const puesto = () => ({...R().puesto()});
export const MEJ = [["iman", "magnet", "Imán", "Dura más tiempo"], ["x2", "x2", "Todo ×2", "Dura más tiempo"], ["salto", "dj", "Doble salto", "Dura más tiempo"], ["escudo", "shield", "Escudo", "Aguanta un golpe más por nivel"], ["suerte", "trebol", "Suerte", "Salen más poderes en la pista"], ["alas", "palas", "Alas", "Vuelas más tiempo"], ["poder", "pfuego", "Poderes", "Duran más los poderes de los guardianes"]];
export const mejoras = () => MEJ.filter(m => m[0] === "alas" ? window.drPoderTiene(1) : m[0] === "poder" ? [0, 2, 3, 4].some(window.drPoderTiene) : true).map(m => { const lv = window.drUpgLv(m[0]), C = ((window.DR_CFG.economia.mejoras || window.DR_CFG.economia).costosPor || {})[m[0]] || []; return {id: m[0], ic: "m_" + m[1], n: m[2], tx: m[3], lv, max: Math.max(C.length, lv) || 5, costo: window.drUpgCost(m[0])} });
