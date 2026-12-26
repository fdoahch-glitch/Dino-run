/* Los dibujos del diseño jurásico en lugar de los emojis que trae el texto del juego. */
export const I = (n, c = "", a = "") => `<img class="${c}" src="jur/img/${n}.webp" alt="${a}">`;
export const fmt = n => Math.round(+n || 0).toLocaleString("es-CL");
export const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const MAPA = {"🪙": "i_moneda", "🥚": "i_huevo", "🌟": "i_oro", "🟡": "i_oro", "🦴": "i_fosil", "🏆": "i_copa", "⚔️": "i_copa", "🏁": "i_copa", "🔥": "i_fuego", "🌋": "i_volcan", "🏃": "i_metros", "📏": "i_metros", "🗺️": "i_metros", "🦖": "i_huella", "👣": "i_huella", "🐾": "i_huella", "💎": "i_cristal", "🧩": "i_cristal", "🌳": "i_hoja", "🌿": "i_hoja", "🗿": "i_pum", "🪨": "i_pum", "😡": "i_pum", "⚠️": "i_pum", "🌊": "i_nube", "💦": "i_nube", "🌬️": "i_nube", "⛈️": "i_nube", "⚡": "i_nube", "🛡️": "m_shield", "🎁": "cof1", "📅": "i_fuego", "📜": "i_libro", "📖": "i_libro", "🏕️": "i_ambar", "🟠": "i_ambar", "⤴️": "i_flecha", "💨": "i_pum", "🏷️": "i_medalla", "☠️": "i_medalla", "🎖️": "i_medalla", "🏅": "i_medalla", "🍎": "i_fruta", "❤️": "i_cora", "🔒": "i_candado", "✅": "i_check", "✨": "i_ambar", "🎯": "i_copa", "🦷": "i_fosil", "❓": "i_duda"};
const PIC = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator})[\uFE0F\u200D\p{Emoji_Modifier}\p{Extended_Pictographic}]*/gu;
const busca = e => MAPA[e] || MAPA[e + "\uFE0F"] || MAPA[e.replace(/\uFE0F/g, "")];
/* dibujo para el primer emoji de un texto */
export const icoDe = (t, otro = "i_huella") => { const m = String(t || "").match(PIC); return m && m.map(busca).find(Boolean) || otro };
/* el texto sin emojis, listo para una letra grande */
export const limpio = t => String(t || "").replace(PIC, "").replace(/\s+([.,:;!?])/g, "$1").replace(/\s{2,}/g, " ").trim();
/* cambia cada emoji conocido por su dibujo; h puede traer etiquetas del propio juego */
export const dibuja = h => String(h || "").replace(PIC, e => { const n = busca(e); return n ? I(n, "em") : "" });
export const IMOD = {magnet: "m_magnet", x2: "m_x2", dj: "m_dj", shield: "m_shield", palas: "m_palas", pfuego: "m_pfuego", ptorm: "m_ptorm", plento: "m_plento", proca: "m_proca"};
