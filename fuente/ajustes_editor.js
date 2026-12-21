
/* ---------- AJUSTES GLOBALES: "Guardar ajustes" del ⚙ genera el archivo completo ---------- */
(function(){
const KEYS=/^(dr2GraphicsSettings|drQual|drQualAuto|drTest|dr2cam|dr2snd|drDinoSizeUser|dr2WorldCfg|dr2WorldPresets|dr2Difficulty|drCfgUser|drEdUI|drPlayerName)$/;
function claves(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!KEYS.test(k))continue;let v=localStorage.getItem(k);try{v=JSON.parse(v)}catch(e){}o[k]=v}}catch(e){}return o}
window.drAjustes=function(){return{tipo:"dinorun-ajustes-globales",version:1,fecha:new Date().toISOString(),
 nota:"Sube este archivo al proyecto para aplicarlo al empaquetar (web, Windows y APK).",
 equipo:{gpu:window.DR_GPU||null,pantalla:{ancho:innerWidth,alto:innerHeight,dpr:devicePixelRatio},agente:navigator.userAgent},
 config:window.DR_CFG,cambiosUsuario:window.drCfgUser?window.drCfgUser():{},claves:claves(),assets:window.drEdAssets?window.drEdAssets.all():{}}};
function nombre(){const d=new Date(),p=n=>String(n).padStart(2,"0");return"dinorun-ajustes-"+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+"-"+p(d.getHours())+p(d.getMinutes())+".json"}
const css=document.createElement("style");css.textContent=`#drAjBox{position:fixed;inset:0;z-index:2147483300;display:none;align-items:center;justify-content:center;background:#0b1a10d9;padding:12px}#drAjBox.on{display:flex}
#drAjBox .c{width:min(620px,100%);max-height:92dvh;display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:18px;background:#f6ead0;border:4px solid #7a4a1e;color:#3a220e;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 10px 30px #000a}
#drAjBox b{all:unset;font-weight:900;color:#54230d}#drAjBox h3{margin:0;font:900 19px system-ui;color:#54230d}#drAjBox textarea{flex:1;min-height:160px;width:100%;font:12px ui-monospace,monospace;border:2px solid #c9a46a;border-radius:10px;padding:8px;background:#fffaf0}
#drAjBox .r{display:flex;flex-wrap:wrap;gap:6px}#drAjBox button{flex:1;min-width:120px;border:0;border-radius:12px;padding:10px;font:900 14px system-ui;color:#fff;background:#4f9a14;box-shadow:0 3px 0 #2f5e0a;cursor:pointer}#drAjBox button.g{background:#8a6a4a;box-shadow:0 3px 0 #54391f}
#drAjBox .m{min-height:18px;color:#24510c;font-weight:800}
.drAjBtns{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.drAjBtns button{flex:1;min-width:130px;border:2px solid #fff6;border-radius:12px;padding:8px;font:800 13px system-ui;color:#fffbe6;background:#1d4f7a;cursor:pointer}
.drGpuL{margin-top:6px;font:600 12px system-ui;color:#e8f5d0;opacity:.9}`;document.head.appendChild(css);
const box=document.createElement("div");box.id="drAjBox";box.innerHTML=`<div class="c"><h3>💾 Ajustes globales del juego</h3><div>Se descargó <b class="fn"></b>. Si tu navegador no descarga archivos (por ejemplo dentro de la app de Claude), toca <b>Copiar</b> y pégalo en el chat del proyecto.</div><textarea readonly></textarea><div class="m"></div><div class="r"><button data-a="dl">⬇ Descargar de nuevo</button><button data-a="cp">📋 Copiar</button><button class="g" data-a="x">Cerrar</button></div></div>`;
for(const ev of["pointerdown","pointerup","touchstart","touchend","click"])box.addEventListener(ev,e=>e.stopPropagation());
document.body.appendChild(box);
let txt="",fn="";
let DL=null;try{if(window.claude&&window.claude.use)window.claude.use("downloads").then(d=>{DL=d}).catch(()=>{})}catch(e){}
function descargar(){if(DL){DL.save({filename:fn,data:txt}).then(()=>{box.querySelector(".m").textContent="✓ Archivo guardado."}).catch(()=>{box.querySelector(".m").textContent="No se guardó. Usa Copiar."});return}try{const b=new Blob([txt],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}catch(e){}}
window.drGuardarAjustes=function(){txt=JSON.stringify(window.drAjustes(),null,1);fn=nombre();box.querySelector(".fn").textContent=fn;box.querySelector("textarea").value=txt;box.querySelector(".m").textContent="";box.classList.add("on");descargar()};
box.addEventListener("click",e=>{const a=e.target.closest("[data-a]");if(!a)return;const k=a.dataset.a;
 if(k==="x")box.classList.remove("on");else if(k==="dl")descargar();
 else if(k==="cp"){const t=box.querySelector("textarea");const ok=()=>box.querySelector(".m").textContent="✓ Copiado. Pégalo en el chat del proyecto.";
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,()=>{t.select();try{document.execCommand("copy");ok()}catch(_){}});else{t.select();try{document.execCommand("copy");ok()}catch(_){}}}});
window.drCargarAjustes=function(file){const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);if(!j||j.tipo!=="dinorun-ajustes-globales")throw new Error("No es un archivo de ajustes de Dino Run");
  for(const k in (j.claves||{})){if(!KEYS.test(k))continue;const v=j.claves[k];localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v))}
  if(j.cambiosUsuario)localStorage.setItem("drCfgUser",JSON.stringify(j.cambiosUsuario));
  const A=j.assets||{},ps=[];if(window.drEdAssets)for(const k in A)ps.push(window.drEdAssets.put(k,A[k]));
  Promise.all(ps).then(()=>location.reload())}catch(e){alert("No se pudo cargar: "+e.message)}};r.readAsText(file)};
})();
