/* ===== CORRECCIONES PC (diciembre 2026) =====
   1. Fósiles con nombre en la pista (icono flotante), aviso al recogerlos, resumen al final y aviso en el inicio.
   2. Bitácora y Piezas especiales: tocar una ficha la amplía; tocar fuera la devuelve a su lugar.
   3. Piezas especiales: ya no abren la Tienda; también se ganan con puntaje en una carrera.
   4. Aviso visible de "Modo prueba".
   5. PC: HUD a todo el ancho, menús sin bandas negras (se ve el mundo 3D detrás), contador de monedas.
   6. Pterodáctilo que lanza los meteoritos de lava. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const SV=()=>window.drSV||null;
const save=()=>{try{window.drSave&&window.drSave()}catch(e){}};
const FOS=window.DR_FOSILES||[];
const FX=[10.2,27.0,43.9,60.5,77.2],FY=[62.9,74.5];
const PIE=[["z1","Cristal Cristalino",1500],["z2","Gema Ancestral",2500],["z3","Esquirla de Meteorito",3500],["z4","Diente de T-Rex",5000],["z5","Huevo Ámbar",6500],["z6","Garra de Raptor Pulida",8000],["z7","Cristal de Poder Geológico",10000],["z8","Fósil de Hoja Ancestral",12500],["z9","Hueso de Dinosaurio Tallado",15000],["z10","Núcleo de Araucaria Fósil",20000]];
const PIE_F={z1:3,z2:5,z3:8,z4:10,z5:12,z6:15,z7:20,z8:25,z9:30,z10:40};
const fmt=n=>Number(n).toLocaleString("es-CL");
try{if(!localStorage.getItem("drAlanV1")){localStorage.setItem("dr2sp","0");localStorage.setItem("drAlanV1","1")}}catch(e){}
const isPC=()=>false;/* solo móvil: se quitaron los ajustes de PC */

/* ---------- estilos ---------- */
const css=`
#drFzT{position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 96px);z-index:2147483600;transform:translate(-14px,0) scale(.62);transform-origin:0 0;opacity:0;pointer-events:none;transition:.28s;display:flex;align-items:center;gap:12px;padding:10px 20px 10px 10px;border-radius:18px;background:linear-gradient(#fff8e1,#f1dfb0);border:4px solid #7a4a1e;box-shadow:0 6px 18px #0008;font:900 20px 'Trebuchet MS',system-ui,sans-serif;color:#54230d}
#drFzT.on{opacity:.82;transform:translate(0,0) scale(.62)}#drFzT img{width:64px;height:64px;border-radius:12px;background:#e9d29a;box-shadow:inset 0 0 0 2px #b98a3e}#drFzT small{display:block;font-size:13px;color:#2f7a2a;letter-spacing:.5px;text-transform:uppercase}
.drRunFz{position:absolute;left:5%;right:5%;top:1.6%;z-index:6;padding:1.6cqw 2.4cqw;border-radius:3cqw;background:linear-gradient(#fff8e1f2,#f1dfb0f2);border:.8cqw solid #7a4a1e;box-shadow:0 1cqw 2.5cqw #0007;font:900 3.6cqw/1.2 'Trebuchet MS',system-ui,sans-serif;color:#54230d;pointer-events:none}
.drRunFz h4{margin:0 0 1cqw;font-size:3.9cqw;color:#2f7a2a}.drRunFz .ch{display:inline-flex;align-items:center;gap:1cqw;margin:.6cqw 1.2cqw .6cqw 0;padding:.6cqw 1.6cqw .6cqw .6cqw;border-radius:5cqw;background:#fff;border:.4cqw solid #c9a46a}.drRunFz .ch img{width:6.5cqw;height:6.5cqw;border-radius:1.4cqw}.drRunFz .ch.nw{border-color:#4f9a14;box-shadow:0 0 0 .4cqw #9be03a88}.drRunFz .pz{margin-top:1cqw;color:#1d4f7a}
#drFzInv{position:fixed;z-index:2147483300;display:none;width:min(360px,80vw);padding:14px 16px;border-radius:18px;background:linear-gradient(#fff8e1,#f1dfb0);border:4px solid #7a4a1e;box-shadow:0 8px 24px #0009;font:800 15px/1.3 'Trebuchet MS',system-ui,sans-serif;color:#54230d;text-align:center}
#drFzInv.on{display:block;animation:drFzIn .4s ease-out}@keyframes drFzIn{from{transform:translateY(16px);opacity:0}}
#drFzInv h3{margin:0 0 6px;font-size:19px;color:#2f7a2a}#drFzInv .ic{display:flex;justify-content:center;gap:6px;margin:8px 0;flex-wrap:wrap}#drFzInv .ic img{width:52px;height:52px;border-radius:10px;background:#e9d29a;box-shadow:inset 0 0 0 2px #b98a3e}
#drFzInv button{margin-top:6px;border:0;border-radius:14px;padding:10px 16px;font:900 16px 'Trebuchet MS',system-ui;color:#fff;background:linear-gradient(#9be03a,#4f9a14);box-shadow:0 4px 0 #2f5e0a;cursor:pointer}#drFzInv button.x{background:linear-gradient(#a07a50,#6b4a2a);box-shadow:0 4px 0 #3a2410;margin-left:6px}
.drZBd{position:absolute;inset:0;z-index:20;background:rgba(10,20,6,0);transition:background .3s;cursor:pointer}.drZBd.on{background:rgba(10,20,6,.5)}
.drZ{position:absolute;z-index:21;border-radius:8%;background-repeat:no-repeat;transition:transform .32s cubic-bezier(.2,.9,.3,1.2),box-shadow .32s;transform-origin:50% 50%;pointer-events:none}.drZ.on{box-shadow:0 0 0 .6cqw #ffd84b,0 2cqw 6cqw #000a}.drZ.lk{filter:grayscale(.85) brightness(.55)}
.drZC{position:absolute;z-index:22;left:8%;right:8%;padding:2.2cqw 3cqw;border-radius:3cqw;background:linear-gradient(#fff8e1,#f1dfb0);border:.8cqw solid #7a4a1e;box-shadow:0 1.5cqw 4cqw #0009;font:800 3.6cqw/1.3 'Trebuchet MS',system-ui,sans-serif;color:#54230d;text-align:center;opacity:0;transition:opacity .25s .12s;pointer-events:none}.drZC.on{opacity:1}.drZC b{display:block;font-size:5cqw;color:#2f7a2a;margin-bottom:1cqw}.drZC i{display:block;margin-top:1.2cqw;font-style:normal;color:#1d4f7a}
.drNewB{position:absolute;z-index:5;transform:translate(-50%,-50%) rotate(-12deg);padding:.4cqw 1.4cqw;border-radius:2cqw;background:#e8352b;color:#fff;font:900 2.6cqw 'Trebuchet MS',sans-serif;box-shadow:0 .5cqw 1cqw #0007;pointer-events:none;animation:drNb 1s ease-in-out infinite}@keyframes drNb{50%{transform:translate(-50%,-50%) rotate(-12deg) scale(1.15)}}
#drTestBadge{position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:2147483150;padding:5px 12px;border-radius:12px;background:#7a1d6bdd;border:2px solid #ffd1f4;color:#fff;font:800 13px system-ui,sans-serif;box-shadow:0 3px 10px #0006;pointer-events:none;white-space:nowrap}
#drFzInv{left:50%;bottom:14%;transform:translateX(-50%)}
`;
const st=document.createElement("style");st.id="drFixesPC";st.textContent=css;document.head.appendChild(st);

/* ---------- iconos de fósiles recortados de la bitácora pintada ---------- */
let ICON=[];function bitImg(){const i=document.querySelector("#aBitacora .aStage>img");return i&&i.complete&&i.naturalWidth?i:null}
function icons(){if(ICON.length)return ICON;const im=bitImg();if(!im)return ICON;const W=im.naturalWidth,H=im.naturalHeight;
 ICON=FOS.map((f,i)=>{const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");
  const x=FX[i%5]/100*W,y=FY[(i/5)|0]/100*H,w=.149*W,h=.105*H*.74;
  g.drawImage(im,x+w*.06,y+h*.06,w*.88,h*.94,4,4,120,120);return c});return ICON}
const iconURL=i=>{const c=icons()[i];return c?c.toDataURL("image/png"):""};

/* ---------- elección de fósil (los no descubiertos salen más) ---------- */
function found(){const s=SV();if(!s)return [];if(!Array.isArray(s.fosFound)||s.fosFound.length!==FOS.length)s.fosFound=FOS.map((_,i)=>(s.fosFound&&s.fosFound[i])|0);return s.fosFound}
function pick(){const F=found();let tot=0;const w=FOS.map((f,i)=>{const v=(1/Math.max(1,f.r))*(F[i]?1:3);tot+=v;return v});let r=Math.random()*tot;for(let i=0;i<w.length;i++){r-=w[i];if(r<=0)return i}return 0}
window.drFosHas=i=>!!window.DR_MODO_PRUEBA||((found()[i]|0)>0);
window.drFosCount=i=>found()[i]|0;window.drPieInfo=id=>{const p=PIE.find(x=>x[0]===id);return p?{name:p[1],pts:p[2],fos:PIE_F[id]}:null};
/* Mi Perfil: "Huellas fósiles" = huellas encontradas en la pista; "Minerales prehistóricos" = piezas minerales que tienes (antes siempre 0) */
setInterval(()=>{const s=SV();if(!s)return;const F=found(),hi=FOS.findIndex(f=>f.n==="Huella");const tr=hi>=0?(F[hi]|0):0;
 const own=Array.isArray(s.shopOwn)?s.shopOwn:[],IT=window.drShopIT||[];const mi=IT.filter(i=>i[1]==="pie"&&own.indexOf(i[0])>=0&&/Crist|Crisal|Gema|Esquirla|Ámbar|Núcleo|Meteor/i.test(i[2])).length;
 if(s.tracks!==tr||s.minerals!==mi){s.tracks=tr;s.minerals=mi;try{window.drSave&&window.drSave()}catch(e){}}},3000);

/* ---------- carrera: inicio, fósil recogido, final ---------- */
let run={fz:[],nw:[],pz:[]},shown=false;
window.drOnStart=function(){run={fz:[],nw:[],pz:[]};shown=false;document.querySelectorAll(".drRunFz").forEach(e=>e.remove())};
window.drOnFossil=function(o){const s=SV();if(!s)return;const i=(o&&o.fzT!=null)?o.fzT:pick();const F=found();const first=!F[i];F[i]=(F[i]|0)+1;
 run.fz.push(i);if(first){run.nw.push(i);s.fosNew=Array.isArray(s.fosNew)?s.fosNew:[];if(s.fosNew.indexOf(i)<0)s.fosNew.push(i)}
 const f=FOS[i];let t=$("drFzT");if(!t){t=document.createElement("div");t.id="drFzT";document.body.appendChild(t)}
 t.innerHTML=(iconURL(i)?'<img alt="" src="'+iconURL(i)+'">':"")+'<div><small>'+(first?"¡Nuevo fósil para tu bitácora!":"Fósil encontrado")+'</small>'+f.n+'</div>';
 t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("on"),2200)};
window.drOnEnd=function(score){const s=SV();if(!s)return;s.shopOwn=s.shopOwn||[];
 for(const p of PIE)if(score>=p[2]&&s.shopOwn.indexOf(p[0])<0){s.shopOwn.push(p[0]);run.pz.push(p[1])}
 if(run.pz.length&&window.drShopChanged)try{window.drShopChanged()}catch(e){}};

function runPanel(){if(!run.fz.length&&!run.pz.length)return null;const cnt={};run.fz.forEach(i=>cnt[i]=(cnt[i]|0)+1);
 let h="<h4>🦴 Hallazgos de esta carrera</h4>";
 if(run.fz.length)h+=Object.keys(cnt).map(i=>'<span class="ch'+(run.nw.indexOf(+i)>=0?" nw":"")+'">'+(iconURL(+i)?'<img alt="" src="'+iconURL(+i)+'">':"")+FOS[i].n+(cnt[i]>1?" ×"+cnt[i]:"")+(run.nw.indexOf(+i)>=0?" · ¡nuevo!":"")+"</span>").join("");
 else h+="<span>No encontraste fósiles esta vez.</span>";
 if(run.pz.length)h+='<div class="pz">💎 Pieza especial ganada por puntaje: '+run.pz.join(", ")+"</div>";
 const d=document.createElement("div");d.className="drRunFz";d.innerHTML=h;return d}
setInterval(()=>{for(const id of["aRecord","aDefeat"]){const sc=$(id);if(!sc)continue;const stg=sc.querySelector(".aStage");if(!stg)continue;
 const on=sc.classList.contains("on");const ex=stg.querySelector(".drRunFz");/* el panel de hallazgos tapaba la ilustración y repetía los fósiles del resultado: ya no se muestra */if(ex)ex.remove()}},300);

/* ---------- inicio: invitación a ver la bitácora ---------- */
let inv=null;function invite(){const s=SV(),h=$("drHome");const homeOn=h&&getComputedStyle(h).display!=="none"&&!document.querySelector(".aScr.on");
 const nw=s&&Array.isArray(s.fosNew)?s.fosNew:[];
 if(!inv){inv=document.createElement("div");inv.id="drFzInv";document.body.appendChild(inv);
  inv.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("button");if(!b)return;/* al tocar cualquiera de los dos botones el aviso queda visto y no vuelve (se guarda) */try{localStorage.setItem("drFzSeen",inv.dataset.k||"")}catch(_){}inv.classList.remove("on");if(b.dataset.a==="go")openBitacora()});
  for(const ev of["pointerdown","pointerup","touchstart","touchend"])inv.addEventListener(ev,e=>e.stopPropagation())}
 let seen="";try{seen=localStorage.getItem("drFzSeen")||""}catch(_){}const want=homeOn&&nw.length>0&&nw.join(",")!==seen;
 if(want){const k=nw.join(",");if(inv.dataset.k!==k){inv.dataset.k=k;inv.innerHTML='<h3>¡Hallazgos nuevos!</h3><div>Encontraste '+(nw.length===1?"un fósil nuevo":nw.length+" fósiles nuevos")+'. Míralos en tu Bitácora del Paleontólogo.</div><div class="ic">'+nw.map(i=>iconURL(i)?'<img alt="'+FOS[i].n+'" title="'+FOS[i].n+'" src="'+iconURL(i)+'">':"").join("")+'</div><div><b>'+nw.map(i=>FOS[i].n).join(", ")+'</b></div><button data-a="go">📖 Ver mi bitácora</button><button class="x" data-a="x">Luego</button>'}inv.classList.add("on")}
 else inv.classList.remove("on")}
setInterval(()=>{if(!(window.drRunning&&window.drRunning()))invite()},500);
function openBitacora(){inv.classList.remove("on");const p=document.querySelector('#drStage .dr-perfil,[data-p="perfil"],[data-a="perfil"]');if(p)p.click();
 setTimeout(()=>{const b=document.querySelector('#aPerfil [data-h="bita"]');if(b)b.click()},250)}

/* ---------- bitácora: marcas "¡nuevo!" y limpiar al salir ---------- */
setInterval(()=>{const sc=$("aBitacora"),s=SV();if(!sc||!s)return;const stg=sc.querySelector(".aStage");if(!stg)return;const on=sc.classList.contains("on");const nw=Array.isArray(s.fosNew)?s.fosNew:[];
 stg.querySelectorAll(".drNewB").forEach(e=>{if(!on||nw.indexOf(+e.dataset.i)<0)e.remove()});
 if(on){sc.dataset.seen="1";nw.forEach(i=>{if(!stg.querySelector('.drNewB[data-i="'+i+'"]')){const b=document.createElement("span");b.className="drNewB";b.dataset.i=i;b.textContent="¡NUEVO!";b.style.left=(FX[i%5]+12.5)+"%";b.style.top=(FY[(i/5)|0]+1)+"%";stg.appendChild(b)}})}
 else if(sc.dataset.seen==="1"){sc.dataset.seen="";if(nw.length){s.fosNew=[];save()}}},400);

/* ---------- ampliar ficha (bitácora y piezas) ---------- */
let Z=null;
function zclose(){if(!Z)return;const z=Z;Z=null;z.el.style.transform="";z.el.classList.remove("on");z.bd.classList.remove("on");z.cap.classList.remove("on");setTimeout(()=>{z.el.remove();z.bd.remove();z.cap.remove()},330)}
function zopen(stg,src,L,T,W,H,html,locked){zclose();const img=stg.querySelector(":scope>img");if(!img)return;
 const bd=document.createElement("div");bd.className="drZBd";const el=document.createElement("div");el.className="drZ"+(locked?" lk":"");
 el.style.cssText="left:"+L+"%;top:"+T+"%;width:"+W+"%;height:"+H+"%;background-image:url("+img.src+");background-size:"+(10000/W)+"% "+(10000/H)+"%;background-position:"+(L/(100-W)*100)+"% "+(T/(100-H)*100)+"%";
 const cap=document.createElement("div");cap.className="drZC";cap.innerHTML=html;
 stg.appendChild(bd);stg.appendChild(el);stg.appendChild(cap);bd.addEventListener("click",e=>{e.stopPropagation();zclose()});
 const sw=stg.clientWidth,sh=stg.clientHeight,tw=W/100*sw,th=H/100*sh,s=Math.min(2.7,(.46*sw)/tw,(.34*sh)/th);
 const cx=sw*.5,cy=sh*.36,ox=(L/100*sw+tw/2),oy=(T/100*sh+th/2);
 cap.style.top=((cy+th*s/2)/sh*100+2)+"%";
 requestAnimationFrame(()=>{bd.classList.add("on");el.classList.add("on");cap.classList.add("on");el.style.transform="translate("+(cx-ox)+"px,"+(cy-oy)+"px) scale("+s+")"});
 Z={el,bd,cap}}
addEventListener("keydown",e=>{if(Z&&e.key==="Escape"){e.stopImmediatePropagation();zclose()}},true);
function hookStage(id,sel,fn){const sc=$(id),stg=sc&&sc.querySelector(".aStage");if(!stg||stg.dataset.zh)return;stg.dataset.zh="1";
 stg.addEventListener("click",e=>{const t=e.target.closest(sel);if(!t||!stg.contains(t))return;e.stopPropagation();e.preventDefault();fn(stg,t)},true)}
function pctOf(el){return[parseFloat(el.style.left),parseFloat(el.style.top),parseFloat(el.style.width),parseFloat(el.style.height)]}
setInterval(()=>{
 hookStage("aBitacora",".drQ[data-qf]",(stg,t)=>{const i=+t.dataset.qf,f=FOS[i],has=window.drFosHas(i),n=found()[i]|0;const r=pctOf(t);
  zopen(stg,null,r[0],r[1],r[2],r[3],"<b>"+f.n+"</b>"+(has?f.t+(n?"<i>Lo has encontrado "+n+(n===1?" vez":" veces")+" en la pista.</i>":"<i>Desbloqueado por el modo prueba.</i>"):"Aún no lo encuentras.<i>Búscalo en la pista: los fósiles brillan sobre el camino.</i>"),!has)});
 hookStage("aPiezas",".drT",(stg,t)=>{const id=t.dataset.id,p=PIE.find(x=>x[0]===id);if(!p)return;const s=SV(),own=s&&s.shopOwn&&s.shopOwn.indexOf(id)>=0;const r=pctOf(t);
  zopen(stg,null,r[0],r[1],r[2],r[3],"<b>"+p[1]+"</b>"+(own?"¡Ya es parte de tu colección!":"Cómo conseguirla:")+"<i>🛒 En la Tienda por "+PIE_F[id]+" 🦴 fósiles<br>🏆 o haciendo "+fmt(p[2])+" puntos en una carrera</i>",!own)});
},500);

/* ---------- Perfil: volver a correr con Alan ---------- */
setInterval(()=>{const pf=$("aPerfil");let b=$("drAlanBtn");const on=pf&&pf.classList.contains("on");
 if(!b){b=document.createElement("button");b.id="drAlanBtn";b.type="button";b.textContent="🧒 Correr con Alan";b.style.cssText="position:fixed;z-index:2147483642;left:50%;bottom:12px;transform:translateX(-50%);border:3px solid #2f5e0a;border-radius:16px;padding:10px 18px;font:900 17px 'Trebuchet MS',system-ui;color:#fff;background:linear-gradient(#9be03a,#4f9a14);box-shadow:0 4px 0 #2f5e0a,0 6px 14px #0007;cursor:pointer;display:none";
  b.addEventListener("click",e=>{e.stopPropagation();if(window.drSetSp){window.drSetSp(0);b.textContent="✓ Corres con Alan"}else{const c=document.querySelector('#pn .ct[data-d="0"]');if(c){c.click();b.textContent="✓ Corres con Alan"}}});for(const ev of["pointerdown","pointerup","touchstart","touchend"])b.addEventListener(ev,e=>e.stopPropagation());document.body.appendChild(b)}
 const G=window.drGet&&window.drGet();if(on&&G)b.textContent=G.spI===0?"✓ Corres con Alan":"🧒 Correr con Alan";b.style.display=on&&!document.querySelector("#aBitacora.on,#aColeccion.on,#aPiezas.on,#aMascotas.on,#aAccesorios.on")?"block":"none"},400);

/* ---------- aviso de modo prueba ---------- */
setInterval(()=>{let b=$("drTestBadge");if(!window.DR_MODO_PRUEBA){if(b)b.remove();return}
 if(!b){b=document.createElement("div");b.id="drTestBadge";b.textContent="🧪 MODO PRUEBA · todo desbloqueado para hacer pruebas";document.body.appendChild(b)}
 const hud=$("hud");const playing=hud&&hud.style.visibility==="visible"&&!($("drHome")&&getComputedStyle($("drHome")).display!=="none");b.style.display=playing?"none":""},500);

/* ---------- iconos flotantes sobre los fósiles de la pista + pterodáctilo ---------- */
let TEX=[],ptero=null,pteroP=null;
function tex(T,i){if(TEX[i])return TEX[i];const c=icons()[i];if(!c)return null;const cv=document.createElement("canvas");cv.width=cv.height=160;const g=cv.getContext("2d");
 const gr=g.createRadialGradient(80,80,30,80,80,80);gr.addColorStop(0,"rgba(255,246,200,.95)");gr.addColorStop(.7,"rgba(255,216,75,.55)");gr.addColorStop(1,"rgba(255,216,75,0)");g.fillStyle=gr;g.fillRect(0,0,160,160);
 g.save();g.beginPath();g.arc(80,80,54,0,Math.PI*2);g.clip();g.drawImage(c,22,22,116,116);g.restore();g.lineWidth=6;g.strokeStyle="#7a4a1e";g.beginPath();g.arc(80,80,54,0,Math.PI*2);g.stroke();
 const t=new T.CanvasTexture(cv);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return TEX[i]=t}
/* varios pterodáctilos: uno por cada meteorito que cae */
const PTS=[];window.drPteros=PTS;
function loadPtero(T,np){const el=$("drChi_ptero"),GL=window.GLTFLoaderLocal;if(!el||!GL)return Promise.reject("sin ptero");
 return new Promise((res,rej)=>{try{const bin=loadPtero.buf||(loadPtero.buf=Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer);new GL().parse(bin,"",res,rej)}catch(e){rej(e)}}).then(gl=>{
  const m=gl.scene;m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false}});m.updateMatrixWorld(true);
  const bx=new T.Box3().setFromObject(m),sz=bx.getSize(new T.Vector3()),ctr=bx.getCenter(new T.Vector3());
  const wings=[];const inv=new T.Matrix4().copy(m.matrixWorld).invert(),v=new T.Vector3();
  m.traverse(o=>{if(!o.isBone||!o.parent)return;v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);const pv=new T.Vector3().setFromMatrixPosition(o.parent.matrixWorld).applyMatrix4(inv);
   const lim=sz.x*.12;if(Math.abs(v.x-ctr.x)>lim&&!(o.parent.isBone&&Math.abs(pv.x-ctr.x)>lim)){const pq=new T.Quaternion();o.parent.getWorldQuaternion(pq);const mq=new T.Quaternion();m.getWorldQuaternion(mq);pq.premultiply(mq.invert());wings.push({b:o,q0:o.quaternion.clone(),pq,side:Math.sign(v.x-ctr.x)})}});
  const g=new T.Group,piv=new T.Group;piv.add(m);m.position.set(-ctr.x,-bx.min.y,-ctr.z);g.add(piv);piv.scale.setScalar(7/Math.max(sz.x,.01));piv.rotation.y=Math.PI;
  const P={g,wings,t:0,o:null,on:false};if(!np)PTS.push(P);return P})}
/* mundo 1: el que viene de frente por la pista (en vez del T-Rex) es un pterodáctilo a nivel de suelo (patch paso 22) */
window.drPteroModel=()=>{const G=window.drGet&&window.drGet();return G?loadPtero(G.T,true):Promise.reject("sin juego")};
window.drPteroFlap=(P,t)=>{const G=window.drGet&&window.drGet();if(G)flap(G.T,P,t)};
let ambT=4,ptBusy=0,swT=9;function getPtero(T){const f=PTS.find(P=>!P.on&&!P.res);if(f)return Promise.resolve(f);if(PTS.length+ptBusy>=5)return Promise.reject("max");ptBusy++;return loadPtero(T).finally(()=>ptBusy--)}
window.drGetPtero=getPtero;
const _q=[0,0,0,0];
function flap(T,P,tm){const ax=new T.Vector3(0,0,1),dq=new T.Quaternion(),pi=new T.Quaternion();
 for(const w of P.wings){const a=Math.sin(tm*9)*.75*w.side;dq.setFromAxisAngle(ax,a);pi.copy(w.pq).invert();w.b.quaternion.copy(pi).multiply(dq).multiply(w.pq).multiply(w.q0)}}
window.drOnMeteor=function(o){if(window.drPteroBoss&&window.drPteroBoss.on||window.drArbolBoss&&window.drArbolBoss.act||window.drGolemBoss&&window.drGolemBoss.act)return;const G=window.drGet&&window.drGet();if(!G)return;getPtero(G.T).then(P=>{if(!P.g.parent)G.sc.add(P.g);P.o=o;P.t=0;P.on=true;P.amb=false;P.swoop=false;P.g.scale.setScalar(1);P.g.visible=true;P.rel=false;P.g.rotation.set(0,0,0);if(P.rock)P.rock.visible=false}).catch(()=>{})};
let lastT=performance.now();
function frame(){requestAnimationFrame(frame);const now=performance.now(),dt=Math.min(.1,(now-lastT)/1000);lastT=now;const G=window.drGet&&window.drGet();if(!G)return;const T=G.T;
 {const tt=document.getElementById("drTT");if(tt){const v=G.paused?"hidden":"";if(tt.style.visibility!==v)tt.style.visibility=v}}
 const pool=G.pools&&G.pools.fossil;if(pool)for(const o of pool){if(o.on&&o.fzT==null){o.fzT=pick();const tx=tex(T,o.fzT);if(tx){if(!o._spr){o._spr=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));o.m.add(o._spr)}o._spr.material.map=tx;o._spr.material.needsUpdate=true;const k=1/Math.max(.05,o.m.scale.x);o._spr.scale.set(2.4*k,2.4*k,1);o._spr.position.set(0,1.9*k,0);o._spr.visible=true}}
  else if(!o.on&&o.fzT!=null){o.fzT=null;if(o._spr)o._spr.visible=false}
  if(o.on&&o._spr&&o._spr.visible)o._spr.material.rotation=Math.sin(now/600+o.z)*.12}
 if(false&&G.state==="play"&&!G.paused&&!(window.drPteroBoss&&(window.drPteroBoss.on))){swT-=dt;if(swT<=0&&G.WIN>=0){swT=14+Math.random()*10;getPtero(T).then(P=>{if(!P.g.parent)G.sc.add(P.g);const ln=Math.floor(Math.random()*3);P.o=null;P.t=0;P.on=true;P.rel=true;P.amb=false;P.swoop=true;P.punch=false;P.g.visible=true;P.g.scale.setScalar(1.6);if(P.rock)P.rock.visible=false;P.g.rotation.set(-.35,Math.PI,0);P.g.position.set([2.4,0,-2.4][ln],8,75)}).catch(()=>{})}}
 if(false&&G.state==="play"&&!G.paused){ambT-=dt;if(ambT<=0){ambT=5+Math.random()*5;getPtero(T).then(P=>{if(!P.g.parent)G.sc.add(P.g);const sd=Math.random()<.5?-1:1;P.o=null;P.t=0;P.on=true;P.rel=true;P.amb=true;P.swoop=false;P.g.scale.setScalar(1);P.sd=sd;P.vx=0;P.g.visible=true;P.g.rotation.set(0,0,sd*.12);P.g.position.set(sd*(6.8+Math.random()*1.2),5.2+Math.random()*1.6,70+Math.random()*15);
   if(!P.rock){P.rock=new T.Mesh(new T.DodecahedronGeometry(.42,0),new T.MeshLambertMaterial({color:0x7a5a3a,emissive:0x2a1608}))}P.rock.visible=true;P.rock.position.set(0,-.9,0);P.g.add(P.rock);P.drop=null;P.dropZ=18+Math.random()*22}).catch(()=>{})}}
 for(const P of PTS){if(!P.on)continue;if(!G.paused)P.t+=dt;const o=P.o;flap(T,P,P.t);const sp=(G.speed||10);
  if(P.boss){try{window.drPteroBoss.step(dt,G)}catch(e){}continue}
  if(P.swoop){const A=window.drBossAPI;if(!G.paused){if(P.punch){P.t2+=dt;P.g.position.x+=P.vx*dt;P.g.position.y+=P.vy*dt;P.vy-=6*dt;P.g.position.z+=4*dt;P.g.rotation.z+=dt*14;P.g.rotation.x+=dt*7;if(P.t2>1.6||P.g.position.y<-2){P.on=false;P.swoop=false;P.g.visible=false;P.g.rotation.set(0,0,0)}}
   else{P.g.position.z-=((G.speed||10)*.55+10)*dt;P.g.position.y=Math.max(1.5,P.g.position.y-dt*(5.2-P.g.position.z*.03));P.g.rotation.set(-.35,Math.PI,0);
    if(A&&Math.abs(P.g.position.z)<2.2&&Math.abs(P.g.position.x-A.px())<1.7){P.punch=true;P.t2=0;P.vx=(P.g.position.x>=A.px()?1:-1)*16;P.vy=9;try{window.drToast&&window.drToast("¡Golpeaste al pterodáctilo!",1.4)}catch(e){}}
    else if(P.g.position.z<-8){P.on=false;P.swoop=false;P.g.visible=false}}}
   continue}
  if(P.amb){ /* vuela por el costado de la pista hacia el jugador y suelta una roca al borde (no cae en los carriles) */
   if(!G.paused){P.g.position.z-=(sp*.45+6)*dt;P.g.position.y+=Math.sin(P.t*2.2)*.6*dt}
   if(!P.drop&&P.g.position.z<P.dropZ&&P.rock){P.drop=P.rock;P.g.remove(P.rock);G.sc.add(P.rock);P.rock.position.set(P.g.position.x-P.sd*1.2,P.g.position.y-.9,P.g.position.z);P.rock.userData.vy=0;P.rock.userData.vx=-P.sd*1.3;P.rock=null}
   const r=P.drop;if(r&&!G.paused){const u=r.userData;if(r.position.y>.42){u.vy-=18*dt;r.position.y=Math.max(.42,r.position.y+u.vy*dt);r.position.x+=u.vx*dt;r.rotation.x+=dt*6;r.rotation.z+=dt*4;if(r.position.y<=.42){u.vy=0;u.vx=0}}r.position.z-=sp*dt;if(r.position.z<-14){r.visible=false;G.sc.remove(r);P.rock=r;P.drop=null;r.position.set(0,-.9,0);r.rotation.set(0,0,0)}}
   if(P.g.position.z<-12&&!P.drop){P.on=false;P.amb=false;P.g.visible=false}continue}
  if(o&&o.on&&!P.rel){const u=o.m.userData,y=u&&u.orb?u.orb.position.y:o.alt||0;P.g.position.set(o.m.position.x,o.m.position.y+y+1.6,o.m.position.z+.3);P.g.rotation.set(-.25,0,0);if(y<8.5)P.rel=true;P.vx=(Math.random()<.5?-1:1)*6}
  else{P.rel=true;if(!G.paused){P.g.position.x+=P.vx*dt;P.g.position.y+=3*dt;P.g.position.z+=3*dt;P.g.rotation.x*=.95}}
  if(P.t>8||P.g.position.y>40||Math.abs(P.g.position.x)>45){P.on=false;P.g.visible=false}}}
requestAnimationFrame(frame);

/* ---------- MÓVIL (vertical): botones flotantes, monedas y aviso ---------- */
(function(){const st=document.createElement("style");st.textContent=`
#drTestBadge{font-size:11px;padding:3px 9px;top:calc(env(safe-area-inset-top,0px) + 4px)}
 body:not(.drHomeOn) #drLockBox{display:none!important}`;document.head.appendChild(st)})();
function mobFix(){const stg=$("drStage");const pc=isPC();
 const g=$("dr2Gear"),t=$("drTestBtn"),b=$("drTestBadge");
 if(b)b.textContent=pc?"🧪 MODO PRUEBA · todo desbloqueado para hacer pruebas":"🧪 MODO PRUEBA";
 if(!stg)return;const r=stg.getBoundingClientRect();const home=document.body.classList.contains("drHomeOn")&&!document.querySelector(".aScr.on");
 [[g,0],[t,1]].forEach(([e,i])=>{if(!e)return;
  if(pc||!home||!r.height){e.style.removeProperty("top");e.style.removeProperty("left");e.style.removeProperty("right");e.style.removeProperty("width");e.style.removeProperty("height");return}
  const s=Math.max(36,Math.min(44,r.width*.1));
  e.style.setProperty("left",(r.left+8)+"px","important");e.style.setProperty("right","auto","important");
  e.style.setProperty("top",(r.top+r.height*.30+i*(s+8))+"px","important");
  e.style.setProperty("width",s+"px","important");e.style.setProperty("height",s+"px","important")});
}
setInterval(mobFix,400);addEventListener("resize",mobFix);


})();
/* ---------- Competir local / Red / Online: fondo bien difuminado y sin botones encima ---------- */
(function(){const st=document.createElement("style");st.textContent=`
body #drL2Lobby .l2bg img{filter:blur(18px) brightness(.5) saturate(1.1)!important;transform:scale(1.2)!important}
body.drL2On #drLockBox,body.drL2On #drTestBadge,body.drL2On #drTestBtn,body.drL2On #drMejBtn,body.drL2On #drEdBtn{display:none!important}`;document.head.appendChild(st);
 setInterval(()=>{const on=["drL2Lobby","drL2Menu","drL2Res"].some(id=>{const e=document.getElementById(id);return e&&getComputedStyle(e).display!=="none"});document.body.classList.toggle("drL2On",on)},300)})();

/* ---------- Pantallas antiguas (estilo verde con letra Georgia): nunca se muestran ----------
   Siguen existiendo por dentro (sus botones los usan las pantallas pintadas), pero quedan invisibles,
   y si alguna vez la pantalla pintada no se activó a tiempo, se activa aquí. */
(function(){const $=id=>document.getElementById(id);const st=document.createElement("style");st.textContent=`
#drDefeat,#drRecord,#pn[data-k=perfil]{visibility:hidden!important;pointer-events:none!important}
#drDefeat *,#drRecord *,#pn[data-k=perfil] *{visibility:hidden!important}`;document.head.appendChild(st);
 const vis=e=>e&&getComputedStyle(e).display!=="none"&&!e.hidden;
 let oK=null,oT=0;setInterval(()=>{const dd=$("drDefeat"),rc=$("drRecord"),pn=$("pn");
  const rOn=rc&&!rc.hidden&&rc.dataset.mode==="new";
  let want=null;if(rOn)want="aRecord";else if(vis(dd))want="aDefeat";else if(vis(pn)&&pn.dataset.k==="perfil")want="aPerfil";
  if(!want||document.querySelector(".aScr.on")){oK=null;return}
  const now=performance.now();if(oK!==want){oK=want;oT=now;return}
  if(now-oT>450){const s=$(want);if(s)s.classList.add("on");oK=null}},150)})();
/* Mi Perfil: Alan saluda con la mano (webp animado sobre su mano; se mueve junto con el medallón) */
(function(){const t=setInterval(()=>{const ki=document.querySelector("#aPerfil .drLv.kid>i");if(!ki||!window.DR_HAND)return;if(ki.querySelector(".drHand")){clearInterval(t);return}
const im=new Image();im.className="drHand";im.alt="";im.src=window.DR_HAND;im.style.cssText="position:absolute;pointer-events:none;z-index:3;left:"+(318/941*100)+"%;top:"+(322/1672*100)+"%;width:"+(92/941*100)+"%;height:"+(124/1672*100)+"%";ki.appendChild(im)},700)})();
/* Datos "¿Sabías que…?" al empezar la carrera (pantalla de carga) */
(function(){const D=window.DR_DATOS=[
"¿Sabías que el Chilesaurus lo descubrió Diego Suárez, un niño de 7 años, en Aysén?",
"¿Sabías que el Chilesaurus era pariente de los carnívoros, pero comía plantas?",
"¿Sabías que el Atacamatitán era un titanosaurio gigante que vivió en el actual Desierto de Atacama?",
"¿Sabías que Arackar licanantay significa «huesos de Atacama» en idioma kunza?",
"¿Sabías que el Stegouros, de Magallanes, tenía una cola plana con forma de hacha?",
"¿Sabías que Gonkoken significa «parecido a un guanaco» en la lengua aonikenk?",
"¿Sabías que en las Termas del Flaco, en O'Higgins, se pueden ver huellas de dinosaurios?",
"¿Sabías que los dinosaurios vivieron hace entre 230 y 66 millones de años?",
"¿Sabías que las aves de hoy son descendientes de los dinosaurios?",
"¿Sabías que un fósil se forma cuando un hueso queda bajo tierra y se vuelve roca durante millones de años?",
"¿Sabías que Chile tiene dinosaurios desde el desierto de Atacama hasta la Patagonia?",
"¿Sabías que los paleontólogos son los científicos que estudian los fósiles?"];
let i=Math.floor(Math.random()*D.length);window.drDato=()=>D[(i++)%D.length];
setInterval(()=>{const d=document.querySelector(".drLoadDescription");if(!d||!d.getClientRects().length)return;const n=Date.now();if(!d._t||n-d._t>4500){d._t=n;d.textContent=window.drDato();d.style.cssText+=";font:800 15px/1.4 'Trebuchet MS',sans-serif;color:#ffe9a8;background:#2a1608cc;border:2px solid #d9a441;border-radius:14px;padding:10px 14px"}},500)})();
/* Pantallas pintadas a pantalla completa: las franjas de arriba y abajo continúan el color del borde de la propia imagen (sin deformarla ni repetir textos) */
(function(){const css=document.createElement("style");css.textContent=".aFill{position:absolute;pointer-events:none;background-repeat:no-repeat;background-position:center top;z-index:2;filter:blur(9px) brightness(.9) saturate(1);transform:scale(1.06)}.aScr .aStage,#drHome #drStage{position:relative;z-index:3}";document.head.appendChild(css);
const ROWS=26;
function fill(host,st){const im=st.querySelector("img");if(!im||!im.src)return;
 /* ocupar más pantalla sin deformar casi nada: estira hasta +9 % a lo alto y +3 % a lo ancho (sobra menos barra) */
 {const oh=st.offsetHeight,ow=st.offsetWidth;if(oh>50&&ow>50){const ky=Math.max(1,Math.min(innerHeight/oh,1.09)),kx=1+(ky-1)*.2,t=ky>1.004?'scale('+kx.toFixed(4)+','+ky.toFixed(4)+')':'';if(st.style.transform!==t){st.style.transform=t;st.style.transformOrigin='50% 50%'}}}
 const r=st.getBoundingClientRect(),H=innerHeight;if(r.width<10||r.height<10)return;
 let t=host.querySelector(":scope>.aFill.t"),b=host.querySelector(":scope>.aFill.b");if(!t){t=document.createElement("div");t.className="aFill t";b=document.createElement("div");b.className="aFill b";host.insertBefore(b,host.firstChild);host.insertBefore(t,host.firstChild)}
 const bg='url("'+im.src+'")',th=Math.max(0,r.top),bh=Math.max(0,H-r.bottom);
 const fk=[Math.round(r.left),Math.round(r.width),Math.round(r.height),Math.round(th),Math.round(bh),im.src.length,im.src.slice(-24)].join("|");if(host._fk===fk&&host.querySelector(":scope>.aFill.t"))return;host._fk=fk;
 if(t.dataset.s!==im.src){t.dataset.s=im.src}
 t.style.cssText="left:"+r.left+"px;width:"+r.width+"px;top:0;height:"+(th+2)+"px;background-image:"+bg+";background-size:"+r.width+"px "+(r.height*(th+2)/ROWS)+"px;background-position:center -"+(.02*r.height*(th+2)/ROWS)+"px;display:"+(th<1?"none":"block");
 b.style.cssText="left:"+r.left+"px;width:"+r.width+"px;top:"+(r.bottom-2)+"px;height:"+(bh+2)+"px;background-image:"+bg+";background-size:"+r.width+"px "+(r.height*(bh+2)/ROWS)+"px;background-position:center -"+(.98*r.height*(bh+2)/ROWS-(bh+2))+"px;display:"+(bh<1?"none":"block")}
setInterval(()=>{if(window.drRunning&&window.drRunning())return;for(const sc of document.querySelectorAll(".aScr.on")){const st=sc.querySelector(".aStage");if(st)fill(sc,st)}
 const h=document.getElementById("drHome");if(h&&getComputedStyle(h).display!=="none"){const st=document.getElementById("drStage");if(st)fill(h,st)}},350)})();

/* ---------- JEFE DEL MUNDO 1: el pterodáctilo ----------
   Llega volando a ras de pista, delante de ti, y lanza meteoritos. En la pista salen HUESOS (los 3 carriles): al recogerlos se los lanzas solos.
   Vida y velocidad según la dificultad. Si lo derrotas ganas el premio del jefe. */
(function(){
const CFG={easy:{hp:5,gap:3.6,vol:1,sway:.8,bone:2.2},medium:{hp:8,gap:2.8,vol:1,sway:1,bone:2.5},hard:{hp:12,gap:2.1,vol:2,sway:1.3,bone:2.8},extreme:{hp:16,gap:1.6,vol:2,sway:1.7,bone:3}};
const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
const B={on:false};window.drPteroBoss=B;const BS=.85;
let P=null,shots=[],gT=6,atkT=2,boneT=1.2,t=0,hp=0,max=0,cfg=CFG.easy,bar=null,fill=null,hit=0,state="in",stT=0,pend=false;
const css=document.createElement("style");css.textContent="#drBossBar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:60;width:min(64vw,260px);pointer-events:none;font:900 12px 'Trebuchet MS',sans-serif;color:#fff3c8;text-shadow:0 1px 2px #000;text-align:center;display:none}#drBossBar .bk{height:16px;border:2px solid #4a2410;border-radius:10px;background:#2a1608cc;overflow:hidden;margin-top:2px}#drBossBar .bf{height:100%;background:linear-gradient(#ff6a4a,#c4261c);transition:width .25s}";document.head.appendChild(css);
function mkBar(){if(bar)return;bar=document.createElement("div");bar.id="drBossBar";bar.innerHTML='<div>🦖 Pterodáctilo del Bosque · <span class="h">🦴 huesos = golpe · 🟡 hueso dorado = golpe fuerte</span></div><div class="bk"><div class="bf"></div></div>';document.body.appendChild(bar);fill=bar.querySelector(".bf")}
const setBar=()=>{if(fill)fill.style.width=Math.max(0,hp/max*100)+"%"};
function boneMesh(T){const g=new T.Group,m=new T.MeshLambertMaterial({color:0xfff2d0,emissive:0x665533});for(const s of[-1,1]){for(const z of[-.13,.13]){const b=new T.Mesh(new T.SphereGeometry(.24,10,8),m);b.position.set(s*.55,0,z);g.add(b)}}g.add(new T.Mesh(new T.CylinderGeometry(.11,.11,1.1,8).rotateZ(Math.PI/2),m));return g}
B.start=function(){if(B.on||pend)return;const G=window.drGet&&window.drGet();if(!G)return;cfg=CFG[dif()]||CFG.easy;hp=max=cfg.hp;t=0;gT=6;atkT=2.5;boneT=1;hit=0;state="in";stT=0;pend=true;mkBar();
 window.drGetPtero(G.T).then(p=>{pend=false;P=p;if(!p.g.parent)G.sc.add(p.g);p.o=null;p.t=0;p.on=true;p.boss=true;p.amb=false;p.swoop=false;p.rel=true;p.g.visible=true;p.g.scale.setScalar(BS);p.g.rotation.set(.08,0,0);p.g.position.set(0,1.5,95);if(p.rock)p.rock.visible=false;B.on=true;bar.style.display="block";setBar();
  try{(window.drToast||(()=>{}))("⚠️ ¡Llega el Pterodáctilo del Bosque! ¡Recoge 🦴 y el 🟡 hueso dorado para derrotarlo!",3)}catch(e){}}).catch(()=>{pend=false})};
B.stop=function(){B.on=false;pend=false;try{const G0=window.drGet();for(const o of(G0.pools.bone||[]).concat(G0.pools.gbone||[])){o.on=false;o.m.visible=false}}catch(e){}if(P){P.on=false;P.boss=false;P.g.visible=false;P.g.scale.setScalar(1);P.g.rotation.set(0,0,0)}for(const s of shots){if(s.m.parent)s.m.parent.remove(s.m)}shots=[];if(bar)bar.style.display="none"};
window.drBoneGot=function(strong){if(!B.on||state!=="fight")return;const G=window.drGet(),A=window.drBossAPI;if(!G||!A||!P)return;const m=boneMesh(G.T);m.position.set(A.px(),1.4,0);G.sc.add(m);if(strong)m.scale.setScalar(1.8);shots.push({m,t:0,x0:A.px(),y0:1.4,z0:0,d:strong?3:1})};
function win(G){state="dead";stT=0;if(bar)bar.querySelector(".h").textContent="¡Derrotado!";try{window.drBossEsc&&window.drBossEsc()}catch(e){}}
B.step=function(dt,G){const A=window.drBossAPI;if(!A)return;
 if(G.state!=="play"&&G.state!=="ready"){B.stop();return}
 if(G.paused)return;
 t+=dt;stT+=dt;const g=P.g;
 if(state==="in"){const k=Math.min(1,stT/2.4);g.position.set(Math.sin(t*cfg.sway)*2.4,1.5+Math.sin(t*5)*.2,95-(95-22)*k);g.rotation.set(.08,0,0);if(k>=1){state="fight";stT=0}}
 else if(state==="fight"){g.position.set(Math.sin(t*cfg.sway)*2.4+Math.sin(t*cfg.sway*2.3)*.4,1.5+Math.sin(t*5)*.2,22+Math.sin(t*.8)*2);
  g.rotation.set(.08,0,Math.sin(t*cfg.sway)*.12);
  atkT-=dt;if(atkT<=0){atkT=cfg.gap;for(let v=0;v<cfg.vol;v++){const ln=v===0&&Math.random()<.6?A.lane():Math.floor(Math.random()*3);const o=A.put2("meteor",ln,(A.speed()*1.15+22)*(16.2/29.2));if(o)o.alt=17}}
  boneT-=dt;if(boneT<=0){boneT=cfg.bone;A.put2("bone",Math.floor(Math.random()*3),70,.9)}
  gT-=dt;if(gT<=0){gT=11+Math.random()*4;A.put2("gbone",Math.floor(Math.random()*3),70,1)}
  if(stT>75){state="flee";stT=0;try{window.drBossFail&&window.drBossFail();(window.drToast||(()=>{}))("El pterodáctilo se escapó. ¡Inténtalo en la próxima carrera!",2.4)}catch(e){}}}
 else if(state==="dead"){g.position.y+=dt*(12+stT*14);g.position.z+=dt*8;g.position.x+=dt*5;g.rotation.z+=dt*12;g.rotation.x+=dt*6;if(stT>2.2){B.on=false;B.stop()}}
 else if(state==="flee"){g.position.y+=dt*10;g.position.z+=dt*14;if(stT>2.5){B.on=false;B.stop()}}
 if(hit>0){hit-=dt;g.scale.setScalar(BS*(1+.18*Math.sin(hit*40)))}else if(state==="fight")g.scale.setScalar(BS);
 for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t+=dt/.55;const k=Math.min(1,s.t),tp=g.position;s.m.position.set(s.x0+(tp.x-s.x0)*k,s.y0+(tp.y-s.y0)*k+Math.sin(k*Math.PI)*2.5,s.z0+(tp.z-s.z0)*k);s.m.rotation.z+=dt*14;s.m.rotation.x+=dt*6;
  if(k>=1){if(s.m.parent)s.m.parent.remove(s.m);shots.splice(i,1);if(state==="fight"){hp-=s.d||1;hit=.5;setBar();if(hp<=0)win(G)}}}
};
})();
/* precarga: T-Rex y pterodáctilos listos y compilados antes de la primera aparición (sin tirón de ~0,4 s) */
(function(){let done=false;const iv=setInterval(()=>{const G=window.drGet&&window.drGet();if(!G||!window.drPreRaptor||!window.drGetPtero||!window.GLTFLoaderLocal||!document.getElementById("drChi_ptero"))return;if(done)return;done=true;clearInterval(iv);
 try{window.drPreRaptor()}catch(e){}
 const jobs=[];for(const o of(G.pools.raptor||[])){const u=o.m.userData;if(u.pt!==undefined)continue;u.pt=null;jobs.push(window.drPteroModel().then(p=>{u.pt=p;p.g.scale.setScalar(.6);p.g.position.set(0,1.3,0);p.g.rotation.set(.08,0,0);p.g.visible=false;o.m.add(p.g)}).catch(()=>{u.pt=undefined}))}
 const pts=window.drPteros||[],one=()=>window.drGetPtero(G.T).then(P=>{P.res=true;P.g.visible=false;if(!P.g.parent)G.sc.add(P.g);return P});
 jobs.push(one().then(a=>one().then(b=>{a.res=false;b.res=false})).catch(()=>{for(const P of pts)P.res=false}));
 Promise.all(jobs).then(()=>{setTimeout(()=>{try{window.drPrewarm&&window.drPrewarm()}catch(e){}},50)})},500)})();
/* ===== v37: guardar archivos (app Android o navegador) ===== */
window.drGuardarArchivo=function(nombre,texto,mime){mime=mime||"text/plain";
 try{if(window.DinoAndroid&&DinoAndroid.guardarArchivo){DinoAndroid.guardarArchivo(nombre,texto,mime);return}}catch(e){}
 const bl=new Blob([texto],{type:mime}),u=URL.createObjectURL(bl),a=document.createElement("a");a.href=u;a.download=nombre;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},4000)};
/* ===== v37: engranaje con Avanzado, Exportar ajustes y pruebas (🧪) dentro ===== */
(function(){const css=document.createElement("style");css.textContent=
 "#dr2Settings:not(.drAdv)>div:not(.dr2Head):not(#drQGroup),#dr2Settings:not(.drAdv)>.dr2Group:not(#drQGroup),#dr2Settings:not(.drAdv)>.dr2Actions,#dr2Settings:not(.drAdv)>p.dr2Note{display:none!important}"+
 "#drAdvRow button{flex:1;padding:9px 10px;border:2px solid #d5b56b;border-radius:10px;background:#31583a;color:#fffbe6;font-weight:800;font-size:14px}#dr2Settings.drAdv #drAdvBtn{background:#6a4a12}"+
 "#dr2Settings label.dr2Row:has(#dr2Dynamic),#dr2Settings label.dr2Row:has(#dr2MinResolution),#dr2Settings label.dr2Row:has(#dr2FPSLimit),#dr2Settings label.dr2Row:has(#dr2MobileUnlock),#dr2Settings label.dr2Row:has(#dr2Resolution){display:none!important}"+
 "#drTestBtn{display:none!important}#dr2Settings #drTestPanel{position:static!important;display:block!important;width:auto!important;max-height:none!important;box-shadow:none!important;margin:0!important;border-radius:12px!important}"+
 "#drExpRow button{width:100%;padding:11px;border:2px solid #f0c34a;border-radius:10px;background:linear-gradient(135deg,#285c22,#438b2c);color:#fff;font-weight:800;font-size:14px}";
 document.head.appendChild(css);
 const t=setInterval(()=>{const S=document.getElementById("dr2Settings"),B=document.getElementById("drAdvBtn");if(!S||!B)return;clearInterval(t);
  B.addEventListener("click",()=>{S.classList.toggle("drAdv");B.textContent=S.classList.contains("drAdv")?"🔧 Ocultar avanzado":"🔧 Avanzado"});
  const g=document.createElement("div");g.className="dr2Group";g.id="drExpRow";g.innerHTML='<h3>Ajustes del juego</h3><span class="dr2Sub">Límite fijo: 60 FPS. Exporta el archivo con todos los ajustes para aplicarlo al empaquetar.</span><button type="button" id="drExpBtn">⬇ Exportar ajustes</button>';
  /* 21-dic: nitidez nativa (lienzo hasta 2,0× + Catmull-Rom). Opcional: cuesta GPU extra y en algunos teléfonos baja de 60 FPS */
  const nv=document.createElement("div");nv.className="dr2Group";nv.id="drNatRow";const nOn=(()=>{try{return localStorage.getItem("drNativo")==="1"}catch(e){return false}})();
  nv.innerHTML='<h3>Nitidez nativa (opcional)</h3><span class="dr2Sub">Dibuja el lienzo a la resolución real de la pantalla (hasta 2×). Más nítido, pero usa más GPU: si notas tirones o menos de 60 FPS, déjalo apagado. Reinicia el juego al cambiar.</span><button type="button" id="drNatBtn"></button>';
  const nb=nv.querySelector("#drNatBtn");nb.style.cssText="width:100%;padding:11px;border:2px solid #d5b56b;border-radius:10px;background:#31583a;color:#fffbe6;font-weight:800;font-size:14px";nb.textContent=nOn?"Nitidez nativa: ENCENDIDA (tocar para apagar)":"Nitidez nativa: apagada (tocar para encender)";
  nb.addEventListener("click",()=>{try{localStorage.setItem("drNativo",nOn?"0":"1")}catch(e){}location.reload()});
  const q=document.getElementById("drQGroup");q.after(g);g.after(nv);
  /* 21-dic: botón ANALIZAR (visible en el engranaje): con una carrera en marcha prueba 1,75× unos 12 s; si sostiene 60 FPS la deja, si no vuelve a 1,5× (base, nunca menos). Se recuerda en localStorage drPR */
  {const ab=document.createElement("button");ab.type="button";ab.id="drAnalizarBtn";ab.textContent="🔍 Analizar mi teléfono";ab.style.cssText="width:100%;margin-top:8px;padding:11px;border:2px solid #f0c34a;border-radius:10px;background:linear-gradient(135deg,#285c22,#438b2c);color:#fff;font-weight:800;font-size:14px";
   const info=document.createElement("span");info.className="dr2Sub";info.id="drAnalizarInfo";info.textContent="Resolución actual: "+(window.drPR1||1.5)+"×. Empieza una carrera y el juego prueba si tu teléfono sostiene 1,75× a 60 FPS; si no, queda en 1,5×.";
   q.append(ab,info);let busy2=false;
   ab.addEventListener("click",async()=>{if(busy2)return;busy2=true;ab.disabled=true;
    const wait=ms=>new Promise(r=>setTimeout(r,ms));let hud=document.getElementById("drDiagHud");if(!hud){hud=document.createElement("div");hud.id="drDiagHud";hud.style.cssText="position:fixed;left:50%;top:max(70px,env(safe-area-inset-top));transform:translateX(-50%);z-index:99999;background:#000c;color:#ffe9a8;font:800 13px/1.35 sans-serif;padding:8px 12px;border:2px solid #f0c34a;border-radius:12px;max-width:92vw;text-align:center;pointer-events:none;white-space:pre-line";document.body.appendChild(hud)}
    const say=t=>{hud.textContent=t;hud.style.display="block"};const jugando=()=>{const G=window.drGet&&window.drGet();return G&&G.state==="play"&&!document.body.classList.contains("drHomeOn")};
    const orig=window.drQualName||"alto",D=window.drDQ;let res="";
    try{const gear=document.getElementById("dr2Gear"),pn=document.getElementById("dr2Settings");if(pn&&!pn.hidden&&gear)gear.click()}catch(e){}
    if(!window.__drPC){window.__drPC=window.drPerfCovered;window.drPerfCovered=function(p){return window.drDiagOn?false:(window.__drPC?window.__drPC(p):false)}}
    try{if(!D||!window.dr2GetPerfStats||!window.drQualApply)throw new Error("no disponible");
     for(let i=0;i<60&&!jugando();i++){say("🔍 Analizar\nEmpieza una carrera y juega normal ("+(60-i)+" s)");await wait(1000)}
     if(!jugando())throw new Error("sin carrera");
     window.drDiagOn=true;const base=D[orig]||D.alto,v=[];D[orig]={...base,pr:1.75};window.drQualApply(orig,true);
     await wait(3000);for(let i=0;i<16;i++){say("🔍 Probando 1,75× ("+(i+1)+"/16)\nJuega normal");await wait(750);v.push(window.dr2GetPerfStats().fps)}
     const avg=v.reduce((p,c)=>p+c,0)/v.length,mn=Math.min(...v),ok=avg>=58&&mn>=52,pr=ok?1.75:1.5;
     D[orig]={...base,pr};window.drPR1=pr;try{localStorage.setItem("drPR",String(pr))}catch(e){}window.drQualApply(orig,true);
     res=ok?"✅ Tu teléfono sostiene 1,75× ("+Math.round(avg)+" FPS). Resolución: 1,75×.":"✅ Para tu teléfono lo mejor es 1,5× ("+Math.round(avg)+" FPS a 1,75×). Resolución: 1,5×.";
    }catch(e){try{window.drQualApply(orig,true)}catch(_){}res=e.message==="sin carrera"?"🔍 No empezaste una carrera. Vuelve a pulsar Analizar.":"🔍 No se pudo analizar: "+e.message}
    window.drDiagOn=false;say(res);info.textContent=res+" (actual "+(window.drPR1||1.5)+"×)";await wait(6000);hud.style.display="none";busy2=false;ab.disabled=false})}

  g.querySelector("#drExpBtn").addEventListener("click",()=>{try{const j=window.drAjustes?window.drAjustes():{};const d=new Date(),f="dinorun-ajustes-"+d.getFullYear()+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0")+"-"+String(d.getHours()).padStart(2,"0")+String(d.getMinutes()).padStart(2,"0")+".json";window.drGuardarArchivo(f,JSON.stringify(j,null,1),"application/json")}catch(e){console.warn(e)}});
  /* 🔬 diagnóstico: prueba 6 combinaciones durante ~30 s y dice qué limita los FPS en ESTE teléfono */
  const dg=document.createElement("div");dg.className="dr2Group";dg.id="drDiagRow";dg.innerHTML='<h3>Diagnóstico de FPS</h3><span class="dr2Sub">Con una carrera en marcha: cierra este menú y, mientras juegas, prueba 5 combinaciones (~1,5 min) y luego deja todo como estaba. Guarda un archivo para enviarlo.</span><button type="button" id="drDiagBtn">🔬 Diagnóstico de FPS</button><pre id="drDiagOut" style="white-space:pre-wrap;font-size:11px;color:#fff;margin:6px 0 0"></pre>';g.after(dg);
  const bt=dg.querySelector("#drDiagBtn"),out=dg.querySelector("#drDiagOut");let busy=false;
  bt.addEventListener("click",async()=>{if(busy)return;const G0=window.drGet&&window.drGet();if(!G0||!window.drDQ||!window.dr2GetPerfStats){out.textContent="No disponible.";return}
   busy=true;bt.disabled=true;
   /* cerrar el engranaje y medir mientras se juega (el juego no dibuja si un menú tapa la pantalla) */
   try{const gear=document.getElementById("dr2Gear"),pn=document.getElementById("dr2Settings");if(pn&&!pn.hidden&&gear)gear.click()}catch(e){}
   if(!window.__drPC){window.__drPC=window.drPerfCovered;window.drPerfCovered=function(p){return window.drDiagOn?false:(window.__drPC?window.__drPC(p):false)}}
   let hud=document.getElementById("drDiagHud");if(!hud){hud=document.createElement("div");hud.id="drDiagHud";hud.style.cssText="position:fixed;left:50%;top:max(70px,env(safe-area-inset-top));transform:translateX(-50%);z-index:99999;background:#000c;color:#ffe9a8;font:800 13px/1.35 sans-serif;padding:8px 12px;border:2px solid #f0c34a;border-radius:12px;max-width:92vw;text-align:center;pointer-events:none;white-space:pre-line";document.body.appendChild(hud)}
   const say=t=>{hud.textContent=t;hud.style.display="block"};
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   const orig=window.drQualName||"alto",D=window.drDQ,base=D[orig]||D.alto,fx=window.drFx,post0=fx.post,rows=[];
   const jugando=()=>{const G=window.drGet();return G.state==="play"&&!document.body.classList.contains("drHomeOn")};
   try{
    for(let i=5;i>0;i--){say("🔬 Diagnóstico de FPS\nJuega normal (mejor contra el jefe). Empieza en "+i+" s");await wait(1000)}
    if(!jugando()){say("🔬 No hay carrera en marcha.\nEmpieza una carrera y vuelve a pulsar el botón.");await wait(5000);throw new Error("sin carrera")}
    window.drDiagOn=true;
    const medir=async(n)=>{await wait(2000);const v=[];for(let i=0;i<12;i++){say("🔬 "+n+" ("+(i+1)+"/12)");await wait(500);v.push(window.dr2GetPerfStats().fps)}const a=Math.round(v.reduce((p,c)=>p+c,0)/v.length);return a+" FPS (mín "+Math.min(...v)+")"};
    const fase=async(n,pr,ms,post)=>{D.diag={...base,pr,ms};fx.post=post;window.drQualApply("diag",true);rows.push(n+": "+await medir(n))};
    await fase("A actual ("+orig+" "+base.pr+"×, MSAA "+base.ms+", post sí)",base.pr,base.ms,true);
    await fase("B sin postproceso (bloom)",base.pr,base.ms,false);
    await fase("C sin suavizado MSAA",base.pr,0,true);
    await fase("D resolución 1,0×",1,base.ms,true);
    await fase("E resolución 1,0× + sin MSAA + sin post",1,0,false);
   }catch(e){if(e.message!=="sin carrera")rows.push("error: "+e)}
   window.drDiagOn=false;fx.post=post0;try{window.drQualApply(orig,true)}catch(e){}
   if(rows.length){const st=window.drHz?(" · pantalla "+drHz.raw+" Hz · bloqueos "+drHz.lt):"";let ver="";try{ver=window.DinoAndroid?DinoAndroid.version():"navegador"}catch(e){}
    const txt="DIAGNÓSTICO DE FPS · DINO RUN\n"+new Date().toLocaleString("es-CL")+"\n"+ver+st+"\nDispositivo: "+navigator.userAgent+"\nPantalla: "+innerWidth+"x"+innerHeight+" @"+devicePixelRatio+"\nMundo "+((window.drGet().WIN|0)+1)+(window.drBossAPI&&window.drBossAPI.dist?" · "+Math.round(window.drBossAPI.dist())+" m":"")+"\n\n"+rows.join("\n")+"\n";
    let r="";try{r=window.drGuardarArchivo("diagnostico-fps-"+Date.now()+".txt",txt,"text/plain")||""}catch(e){}
    say("✅ Diagnóstico listo\n"+rows.join("\n")+"\n"+r);out.textContent=rows.join("\n")+"\n"+r;await wait(20000)}
   hud.style.display="none";busy=false;bt.disabled=false});
  const mv=setInterval(()=>{const P=document.getElementById("drTestPanel");if(!P)return;clearInterval(mv);P.classList.add("dr2Group");g.after(P)},300);setTimeout(()=>clearInterval(mv),20000)},300)})();
/* ===== v37: en la pausa se ocultan HUD, botones y contadores ===== */
(function(){let on=false,hid=[];setInterval(()=>{const pz=document.getElementById("pz");const want=!!pz&&!pz.hidden&&!pz.classList.contains("cd");if(want===on)return;on=want;
 if(on){hid=[];for(const e of document.body.children){if(e===pz||e.id==="dr2Settings")continue;const cs=getComputedStyle(e);if(cs.position==="fixed"&&cs.visibility!=="hidden"&&(+cs.zIndex||0)>=15){e.style.setProperty("visibility","hidden","important");hid.push(e)}}const f=document.getElementById("dr2Fps");if(f&&!hid.includes(f)){f.style.setProperty("visibility","hidden","important");hid.push(f)}}
 else{for(const e of hid)e.style.removeProperty("visibility");hid=[]}},100)})();
/* ===== v37: troncos, tocones y rocas de la pista +10 % de brillo ===== */
(function(){const done=new WeakSet;let n=0;const t=setInterval(()=>{const G=window.drGet&&window.drGet();if(!G)return;
 const br=m=>{for(const M of[].concat(m||[])){if(!M||done.has(M)||!M.color)continue;done.add(M);M.color.multiplyScalar(1.1)}};
 try{for(const k of["log","stump","boulder","rock","logDeco"])for(const o of(G.pools[k]||[]))o.m.traverse(x=>{if(x.isMesh)br(x.material)});
  G.sc.traverse(o=>{if(o.isMesh&&/tronco|tocon|roca|rock|log|stump/i.test((o.userData&&o.userData.drNm)||o.name||""))br(o.material)})}catch(e){}
 if(++n>40)clearInterval(t)},1500)})();
/* ===== v37: botón Actualización (solo en la app Android) ===== */
(function(){if(!window.DinoAndroid)return;const css=document.createElement("style");css.textContent="#drUpdBtn{position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);z-index:40;border:1px solid #ffd84b99;border-radius:12px;background:#173d10d9;color:#fff3c8;font:800 10px 'Trebuchet MS',sans-serif;padding:4px 8px;display:none}body.drHomeOn #drUpdBtn{display:block}";document.head.appendChild(css);
 const b=document.createElement("button");b.id="drUpdBtn";b.type="button";b.textContent="⟳ Actualización";document.body.appendChild(b);
 let ocupado=false;const go=()=>{if(ocupado)return;ocupado=true;b.textContent="⟳ Buscando…";try{DinoAndroid.buscarActualizacion()}catch(e){ocupado=false}};
 b.addEventListener("click",e=>{e.stopPropagation();go()});["pointerdown","pointerup"].forEach(t=>b.addEventListener(t,e=>e.stopPropagation()));
 const b2=setInterval(()=>{const x=document.getElementById("drUpdBtn2");if(!x)return;clearInterval(b2);x.hidden=false;x.addEventListener("click",go)},400);
 window.drUpdEstado=function(o){const set=t=>{b.textContent=t;const x=document.getElementById("drUpdBtn2");if(x)x.textContent=t};
  if(o.estado==="descargando")set("⟳ Descargando "+(o.pct|0)+"%");else if(o.estado==="instalando")set("⟳ Instalando…");
  else{ocupado=false;const m=o.estado==="al-dia"?"Ya tienes la última versión ("+o.version+")":o.estado==="listo"?"¡Actualizado! Reiniciando…":"No se pudo actualizar: "+(o.msg||"sin conexión");set("⟳ Actualización");try{window.drToast&&window.drToast(m,3)}catch(_){}}};
 try{b.title="Versión "+DinoAndroid.version()}catch(e){}})();
/* ===== v37: botón Atrás de Android ===== */
window.drAtras=function(){try{const S=document.getElementById("dr2Settings");if(S&&!S.hidden){const c=document.getElementById("dr2Close");if(c)c.click();return true}
 if(window.drRunning&&window.drRunning()){const pb=document.getElementById("pb");if(pb){pb.click();return true}}
 const pz=document.getElementById("pz");if(pz&&!pz.hidden)return true}catch(e){}return false};
