/* ===== Interfaz de menús elegible (8-dic): Actual · 3D en vivo · CSS/SVG =====
   - "Actual" (por defecto) no cambia nada.
   - "CSS/SVG" y "3D en vivo" ponen sobre cada pantalla pintada una piel responsiva a pantalla completa.
     Los botones nuevos llaman a los botones originales (misma lógica del juego).
   - Paneles con contenido vivo (perfil, accesorios, piezas, mascotas, bitácora) se muestran como
     "ventana" escalada del panel original, para no perder sus marcas, candados y números.
   - La escena 3D solo dibuja mientras se ve un menú; en carrera se detiene y su contexto WebGL se libera. */
(function(){
"use strict";
const KEY="drUIStyle",$=id=>document.getElementById(id),Q=(r,s)=>r&&r.querySelector(s);
let mode="actual";try{mode=localStorage.getItem(KEY)||"actual"}catch(e){}
if(!/^(actual|css|3d)$/.test(mode))mode="actual";
const isNew=()=>mode!=="actual";

/* ---------- arte original como blob (evita repetir data: gigantes en CSS) ---------- */
const BL=new Map();
function blobURL(src){if(!src||src.slice(0,5)!=="data:")return src||"";let u=BL.get(src);if(u)return u;
 try{const c=src.indexOf(","),mt=src.slice(5,src.indexOf(";")),b=atob(src.slice(c+1)),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);u=URL.createObjectURL(new Blob([a],{type:mt}))}catch(e){u=src}
 BL.set(src,u);return u}
/* recorte de una imagen: r=[x,y,w,h] en % de la imagen */
function crop(src,r,cls){const d=document.createElement("div");d.className="uiCrop "+(cls||"");d.dataset.r=r.join(",");if(src)setCrop(d,src);return d}
function setCrop(d,src){const r=d.dataset.r.split(",").map(Number),u=blobURL(src);if(d.dataset.u===u)return;d.dataset.u=u;
 d.style.backgroundImage="url("+u+")";d.style.backgroundSize=(10000/r[2])+"% "+(10000/r[3])+"%";
 d.style.backgroundPosition=(r[2]>=100?0:r[0]/(100-r[2])*100)+"% "+(r[3]>=100?0:r[1]/(100-r[3])*100)+"%";
 const im=new Image();im.onload=()=>{d.style.aspectRatio=(im.naturalWidth*r[2])/(im.naturalHeight*r[3])};im.src=u}

/* ---------- estilos ---------- */
const css=document.createElement("style");css.id="drUICSS";css.textContent=`
body:not([data-ui]) .uiSkin{display:none!important}
body[data-ui] #drStage{visibility:hidden!important}
body[data-ui] #drHome>.drHBlur{display:none!important}
body[data-ui] #drHome{background:#0d3a1a!important}
body[data-ui] #drComp>img,body[data-ui] #drComp>.drCH,body[data-ui] #drRed>img,body[data-ui] #drRed>.drCH{visibility:hidden!important}
body[data-ui] .aScr>.aBlur,body[data-ui] .aFill{display:none!important}
body[data-ui] .aScr.uiFull>.aStage{visibility:hidden!important}
body[data-ui] .aScr.uiWinS>.aStage{position:absolute!important;left:0!important;top:0!important;margin:0!important;transform-origin:0 0!important;border-radius:0!important;box-shadow:none!important;z-index:3!important}
.uiSkin{position:absolute;inset:0;z-index:5;overflow:hidden;--u:min(1vw,.5dvh);font-family:'Trebuchet MS','Arial Rounded MT Bold','Roboto',system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.aScr>.uiSkin{z-index:1}
.uiBg{position:absolute;inset:0;overflow:hidden;background:linear-gradient(#2e8fe0,#9bdcff 55%,#5aa43a 56%,#2f6e22)}
.uiBg>canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block}
body[data-ui="3d"]:not(.ui3dFail) .uiBg>.uiSvg{display:none}
.uiSvg{position:absolute;inset:0;width:100%;height:100%}
.uiSvg svg{position:absolute;left:0;width:100%;display:block}
.uiSvg .sky{top:0;height:100%}.uiSvg .front{bottom:0;height:38%}
.uiFg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:max(env(safe-area-inset-top),calc(var(--u)*2.5)) max(env(safe-area-inset-right),calc(var(--u)*3)) max(env(safe-area-inset-bottom),calc(var(--u)*3)) max(env(safe-area-inset-left),calc(var(--u)*3));box-sizing:border-box;gap:calc(var(--u)*2.2)}
.uiCol{width:100%;max-width:calc(var(--u)*118);display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*2.2);min-height:0}
.uiFlex{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;position:relative}
.uiTop{width:100%;display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u)*2);flex:none}
.uiCrop{background-repeat:no-repeat;max-width:100%;max-height:100%}
.uiTxt{font-weight:900;color:#ffe733;-webkit-text-stroke:calc(var(--u)*.9) #6e3508;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.8) 0 #6e3508,0 calc(var(--u)*1.4) calc(var(--u)*1.5) #0007;line-height:1.02;text-align:center;letter-spacing:.01em}
/* letrero de madera con hojas */
.uiSign{position:relative;flex:none;padding:calc(var(--u)*2.2) calc(var(--u)*7) calc(var(--u)*2.6);border-radius:calc(var(--u)*5);background:linear-gradient(#b8742e,#8a4b1a 55%,#6f3a12);border:calc(var(--u)*.9) solid #4a2209;box-shadow:inset 0 calc(var(--u)*.9) 0 #e7a85d,inset 0 calc(-1*var(--u)*1.2) 0 #4f260b,0 calc(var(--u)*1.6) calc(var(--u)*2.5) #0008;text-align:center;max-width:100%;box-sizing:border-box}
.uiSign:before,.uiSign:after{content:"";position:absolute;top:50%;width:calc(var(--u)*13);height:calc(var(--u)*13);transform:translateY(-55%);background:radial-gradient(ellipse 30% 55% at 30% 50%,#6fd03a 0 60%,transparent 62%),radial-gradient(ellipse 30% 55% at 70% 40%,#3fa12a 0 60%,transparent 62%),radial-gradient(ellipse 28% 50% at 50% 70%,#2f8a22 0 60%,transparent 62%);pointer-events:none;filter:drop-shadow(0 2px 2px #0006)}
.uiSign:before{left:calc(var(--u)*-6)}.uiSign:after{right:calc(var(--u)*-6);transform:translateY(-55%) scaleX(-1)}
.uiSign .uiTxt{font-size:calc(var(--u)*8.5)}
.uiTop .uiSign{flex:0 1 auto;min-width:0;padding-left:calc(var(--u)*5);padding-right:calc(var(--u)*5)}
.uiPad{flex:none;height:calc(var(--u)*3)}
.uiSign small{display:block;color:#fff3cf;font-weight:800;font-size:calc(var(--u)*3.4);text-shadow:0 1px 0 #4a2209;margin-top:calc(var(--u)*.8)}
/* botones */
.uiB{position:relative;display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*2.2);border:calc(var(--u)*.8) solid #4a2209;border-radius:calc(var(--u)*4.5);padding:calc(var(--u)*2.4) calc(var(--u)*4);font:inherit;font-weight:900;font-size:calc(var(--u)*5.6);color:#fff;-webkit-text-stroke:calc(var(--u)*.55) #0006;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.5) 0 #0006;cursor:pointer;box-shadow:inset 0 calc(var(--u)*1.2) 0 #fff6,inset 0 calc(-1*var(--u)*1.4) 0 #0004,0 calc(var(--u)*1.3) 0 #3a1a06,0 calc(var(--u)*2.4) calc(var(--u)*2.4) #0007;transition:transform .1s,filter .1s;box-sizing:border-box;line-height:1.05;text-align:center;flex:none}
.uiB:active{transform:translateY(calc(var(--u)*.9)) scale(.98);filter:brightness(1.12)}
.uiB i{font-style:normal;font-size:1.3em;-webkit-text-stroke:0;filter:drop-shadow(0 2px 1px #0006)}
.uiO{background:linear-gradient(#ffb43a,#f07a12 60%,#d25a06)}.uiG{background:linear-gradient(#8fe04a,#42a822 60%,#2c8216)}.uiBl{background:linear-gradient(#5fd0ff,#1f86e0 60%,#1665b8)}.uiP{background:linear-gradient(#d68bff,#9b3fe0 60%,#7a22c0)}.uiW{background:linear-gradient(#c98a46,#9a5a22 60%,#7a4214)}.uiS{background:linear-gradient(#bcb6a8,#8f897a 60%,#6f6a5d)}
.uiBack{width:calc(var(--u)*13);height:calc(var(--u)*13);padding:0;border-radius:50%;font-size:calc(var(--u)*7)}
.uiRound{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.6);background:none;border:0;padding:0;font:inherit;cursor:pointer;color:#fff}
.uiRound b{display:grid;place-items:center;width:calc(var(--u)*15);height:calc(var(--u)*15);border-radius:50%;font-size:calc(var(--u)*8);background:radial-gradient(circle at 50% 35%,#d08d45,#8a4b1a 70%);border:calc(var(--u)*.8) solid #4a2209;box-shadow:inset 0 calc(var(--u)*.8) 0 #f0b878,0 calc(var(--u)*1.2) calc(var(--u)*1.6) #0008;position:relative}
.uiRound span{font-weight:900;font-size:calc(var(--u)*3.4);padding:calc(var(--u)*.5) calc(var(--u)*2);border-radius:calc(var(--u)*3);background:linear-gradient(#9a5a22,#6f3a12);border:calc(var(--u)*.45) solid #4a2209;text-shadow:0 1px 0 #000a;white-space:nowrap}
.uiRound:active b{transform:scale(.93)}
.uiMid{container-type:size}.uiMid .uiRound b{width:min(calc(var(--u)*15),12.5cqh);height:min(calc(var(--u)*15),12.5cqh);font-size:min(calc(var(--u)*8),6.6cqh)}.uiMid .uiRound span{font-size:min(calc(var(--u)*3.4),3.3cqh)}.uiMid .uiSide{gap:min(calc(var(--u)*1.6),1.2cqh)!important}
.uiDot{position:absolute;right:-8%;top:-8%;min-width:1.5em;height:1.5em;border-radius:1em;background:#e8262b;border:2px solid #fff;font-size:calc(var(--u)*3.2);display:grid;place-items:center;font-weight:900;color:#fff;font-style:normal}
.uiPill{display:flex;align-items:center;gap:calc(var(--u)*1.5);padding:calc(var(--u)*1) calc(var(--u)*1.2) calc(var(--u)*1) calc(var(--u)*1);border-radius:99px;background:linear-gradient(#4a2a10,#2a1606);border:calc(var(--u)*.7) solid #d9a441;box-shadow:0 calc(var(--u)*.8) calc(var(--u)*1.5) #0008;font-weight:900;font-size:calc(var(--u)*5.2);cursor:pointer;color:#fff;font-family:inherit}
.uiPill .co{width:1.25em;height:1.25em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6a8,#ffc21a 45%,#c27a00);border:2px solid #8a5200;display:grid;place-items:center;font-size:.8em;color:#8a5200}
.uiPill .pl{width:1.15em;height:1.15em;border-radius:50%;background:linear-gradient(#8fe04a,#2c8216);display:grid;place-items:center;font-size:.85em;border:2px solid #1d5a0e}
.uiPanel{position:relative;border-radius:calc(var(--u)*5);padding:calc(var(--u)*4);box-sizing:border-box;background:linear-gradient(#2c8fa0,#16606e);border:calc(var(--u)*1.1) solid #4a2209;box-shadow:inset 0 0 0 calc(var(--u)*1) #c98a46,inset 0 calc(var(--u)*2) calc(var(--u)*3) #fff3,0 calc(var(--u)*2) calc(var(--u)*4) #0009;width:100%}
.uiStone{border-radius:calc(var(--u)*3.5);background:linear-gradient(#e0c79a,#b99868);border:calc(var(--u)*.7) solid #6b4a24;box-shadow:inset 0 calc(var(--u)*.8) 0 #fff6,inset 0 calc(-1*var(--u)*.8) 0 #0003;color:#5a3410;text-align:center;padding:calc(var(--u)*2.4)}
.uiHero{position:relative;height:100%;max-width:100%}
.uiHero img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
.uiHeroBox{position:relative;height:100%;width:100%;display:flex;align-items:flex-end;justify-content:center}
.uiFade{-webkit-mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 62%,transparent 100%);mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 62%,transparent 100%)}
.uiFadeB{-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent)}
.uiWinWrap{flex:1 1 0;min-height:0;width:100%;container-type:size;display:grid;place-items:center}
.uiWin{width:min(100cqw,calc(100cqh*var(--ar)));aspect-ratio:var(--ar);border-radius:calc(var(--u)*4);box-shadow:0 calc(var(--u)*2) calc(var(--u)*5) #000a}
.uiCards{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(var(--u)*2.2);width:100%}
.uiCard{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*1.4);padding:calc(var(--u)*2.4) calc(var(--u)*1.6);border-radius:calc(var(--u)*4);background:linear-gradient(#5cc23a,#2f8a1e);border:calc(var(--u)*.8) solid #4a2209;box-shadow:inset 0 calc(var(--u)*1) 0 #b6ff8a88,0 calc(var(--u)*1.5) calc(var(--u)*2.5) #0008;cursor:pointer;color:#fff;font:inherit;text-align:center}
.uiCard h4{margin:0;font-size:calc(var(--u)*4.2);font-weight:900;line-height:1.05;color:#ffe733;-webkit-text-stroke:calc(var(--u)*.5) #4a2209;paint-order:stroke fill}
.uiCard p{margin:0;font-size:calc(var(--u)*3);font-weight:800;line-height:1.15}
.uiCard .ic{font-size:calc(var(--u)*11);line-height:1}
.uiCard .go{width:100%;padding:calc(var(--u)*1.4) 0;border-radius:calc(var(--u)*2.5);background:linear-gradient(#5ee34a,#1f9a14);border:calc(var(--u)*.6) solid #0e4d08;font-size:calc(var(--u)*5)}
.uiCard:active{transform:scale(.97)}
.uiSmoke{animation:uiSmoke 7s linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes uiSmoke{0%{transform:translate(0,0) scale(.5);opacity:0}15%{opacity:.85}100%{transform:translate(30px,-170px) scale(2.4);opacity:0}}
.uiCloud{animation:uiCloud 60s linear infinite}
@keyframes uiCloud{from{transform:translateX(-120px)}to{transform:translateX(520px)}}
.uiFly{animation:uiFly 26s linear infinite}
@keyframes uiFly{0%{transform:translate(-80px,0)}50%{transform:translate(240px,-30px)}100%{transform:translate(520px,10px)}}
.uiFall{animation:uiFall .8s linear infinite}
@keyframes uiFall{to{stroke-dashoffset:-40}}
.uiSway{animation:uiSway 5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
@keyframes uiSway{from{transform:rotate(-2deg)}to{transform:rotate(2.5deg)}}
.uiLava{animation:uiLava 2.4s ease-in-out infinite alternate}
@keyframes uiLava{from{opacity:.65}to{opacity:1}}
@keyframes uiBob{50%{transform:translateY(-2.2%)}}
.uiBob{animation:uiBob 3.2s ease-in-out infinite}
@media(prefers-reduced-motion:reduce){.uiSmoke,.uiCloud,.uiFly,.uiFall,.uiSway,.uiLava,.uiBob{animation:none}}
/* selector en el engranaje */
#uiSelRow{margin-top:10px}#uiSelRow .r{display:flex;gap:6px}#uiSelRow button{flex:1;padding:9px 4px;border:2px solid #d5b56b;border-radius:10px;background:#31583a;color:#fffbe6;font-weight:800;font-size:13px}#uiSelRow button.on{background:linear-gradient(#ffb43a,#d25a06);border-color:#fff3b0}
#uiSelRow h3{margin:0 0 6px}
@media (orientation:landscape) and (min-aspect-ratio:4/3){.uiSkin{--u:min(.5vw,.36dvh)}.uiSvg .front{height:26%}}
`;
document.head.appendChild(css);

/* ---------- fondo SVG (modo CSS/SVG) ---------- */
/* ---------- arte de referencia (inicio "estilo 3D" que entregó el usuario, 9-dic) ---------- */
const UR=window.DR_UIREF||{};const RW=756,RH=1344;
const urU=k=>UR[k]?blobURL(UR[k]):"";
/* fondo de cada piel: paisaje de la referencia a pantalla completa (cover); fuera del inicio va desenfocado */
function refBg(blur){const d=document.createElement("div");d.className="uiSvg uiRefBg"+(blur?" blur":"");d.setAttribute("aria-hidden","true");
 if(!blur){const bb=new Image();bb.alt="";bb.className="uiWide";bb.src=urU("bg");d.appendChild(bb)}const im=new Image();im.alt="";im.decoding="async";im.src=urU("bg");d.appendChild(im);
 if(!blur){const fx=el("div","uiFx");
  fx.innerHTML=[0,1,2,3,4].map(i=>'<i class="uiPuff" style="animation-delay:-'+(i*1.5)+'s"></i>').join("")+
   '<b class="uiFall" style="left:3.6%;top:31.5%;width:11.6%;height:17%"></b><b class="uiFall" style="left:62.5%;top:36.5%;width:8.6%;height:11.5%"></b><b class="uiFall" style="left:86.5%;top:36.5%;width:10%;height:11.5%"></b>'+
   Array.from({length:14},(_,i)=>'<s class="uiFly2" style="left:'+(6+((i*37)%88))+'%;top:'+(44+((i*23)%32))+'%;animation-delay:-'+(i*.83).toFixed(2)+'s;animation-duration:'+(5+(i%5))+'s"></s>').join("");
  d.appendChild(fx)}
 return d}
function placeBg(k,s,ox,oy){for(const e of k.s.querySelectorAll(".uiRefBg:not(.blur)>img:not(.uiWide),.uiRefBg:not(.blur)>.uiFx")){e.style.left=ox+"px";e.style.top=oy+"px";e.style.width=RW*s+"px";e.style.height=RH*s+"px"}}
const cssRef=document.createElement("style");cssRef.textContent=`
.uiRefBg{position:absolute;inset:0;overflow:hidden;background:#3a6a2a}
.uiRefBg>img{position:absolute;left:50%;top:50%;width:100%;height:100%;object-fit:cover;transform-origin:50% 50%;max-width:none}
.uiRefBg>img.uiWide{left:-4%;top:-4%;width:108%;height:108%;filter:blur(10px) brightness(.8)}
.uiRefBg.blur>img{inset:-4%;left:-4%;top:-4%;width:108%;height:108%;filter:blur(7px) saturate(1.08) brightness(.92)}
.uiRefBg>.uiFx{position:absolute;pointer-events:none}
.uiPuff{position:absolute;left:10.2%;top:9.6%;width:5%;aspect-ratio:1;border-radius:50%;background:radial-gradient(#f1e9e0 0,#d9cfc4 45%,transparent 70%);animation:uiPuff 7.5s linear infinite;opacity:0}
@keyframes uiPuff{0%{transform:translate(0,0) scale(.6);opacity:0}12%{opacity:.85}100%{transform:translate(-160%,-420%) scale(3.4);opacity:0}}
.uiFall{position:absolute;display:block;background:repeating-linear-gradient(180deg,#fff0 0 9px,#ffffff70 10px 13px,#fff0 14px 26px);background-size:100% 26px;mix-blend-mode:screen;animation:uiFallM .55s linear infinite;-webkit-mask-image:linear-gradient(90deg,transparent,#000 25%,#000 75%,transparent);mask-image:linear-gradient(90deg,transparent,#000 25%,#000 75%,transparent);opacity:.55}
@keyframes uiFallM{to{background-position:0 26px}}
.uiFly2{position:absolute;width:.8%;aspect-ratio:1;border-radius:50%;background:#fffbc8;box-shadow:0 0 6px 3px #fff27a99;animation:uiFly2 6s ease-in-out infinite;text-decoration:none}
@keyframes uiFly2{0%,100%{transform:translate(0,0);opacity:.2}30%{opacity:1}50%{transform:translate(180%,-260%)}75%{opacity:.9;transform:translate(-120%,-120%)}}
body[data-ui="3d"]:not(.ui3dFail) .uiRefBg>img{visibility:hidden}
body[data-ui="3d"]:not(.ui3dFail) .uiRefBg{background:none}
body[data-ui="3d"]:not(.ui3dFail) .uiRefBg .uiFall{display:none}
/* inicio armado con las piezas de la referencia */
.uiHomeR{position:absolute;inset:0}
.uiHomeR>*{position:absolute;box-sizing:border-box}
.uiSpr{background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.uiSpr>img{display:block;width:100%;height:100%;pointer-events:none;-webkit-user-drag:none}
.uiSpr:active{transform:scale(.95);filter:brightness(1.12)}
.uiAlan{pointer-events:none;transform-origin:50% 100%;animation:uiBreath 3.6s ease-in-out infinite}
.uiAlan>img{width:100%;height:100%;display:block}
@keyframes uiBreath{50%{transform:scale(1.012,1.018)}}
.uiCoinV{position:absolute;left:34.5%;top:18%;width:36%;height:62%;display:grid;place-items:center;font-weight:900;color:#fff;-webkit-text-stroke:.09em #3a1f08;paint-order:stroke fill;text-shadow:0 .06em 0 #2a1606;font-family:'Trebuchet MS','Roboto',system-ui,sans-serif;pointer-events:none;white-space:nowrap}
.uiBadge{position:absolute;right:4%;top:2%;width:28%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 40% 35%,#ff6a5a,#d8221e 70%);border:.12em solid #fff;color:#fff;font-weight:900;display:none;place-items:center;pointer-events:none;box-shadow:0 .1em .2em #0007;font-family:'Trebuchet MS','Roboto',sans-serif}
.uiSm{border-radius:999px;font-weight:900;color:#fff;display:flex;align-items:center;justify-content:center;gap:.35em;cursor:pointer;font-family:'Trebuchet MS','Roboto',system-ui,sans-serif;-webkit-text-stroke:.06em #0006;paint-order:stroke fill;text-shadow:0 .08em 0 #0007;white-space:nowrap;box-shadow:inset 0 .18em 0 #fff6,inset 0 -.2em 0 #0003,0 .14em .3em #000a;padding:0 .6em}
.uiSm.y{background:linear-gradient(#f5d65a,#d4a11c 60%,#b4820e);border:.16em solid #6a4a0e}
.uiSm.t{background:linear-gradient(#5fd0c4,#23978a 60%,#167468);border:.16em solid #0c4a42}
.uiSm.g{background:linear-gradient(#2f5a2a,#1d3d1a);border:.13em solid #b9d77a;font-size:.86em;-webkit-text-stroke:0}
.uiSm:active{transform:scale(.96)}
body[data-ui].uiHomeVis #drAnBtn,body[data-ui].uiHomeVis #drLockBox,body[data-ui].uiHomeVis #drUpdBtn,body[data-ui].uiHomeVis #dr2Gear{opacity:0!important;pointer-events:none!important}
/* estilo de las demás pantallas con texturas de la referencia */
.uiB.uiO,.uiB.uiG,.uiB.uiBl,.uiB.uiP{background:none;border:0;box-shadow:none;isolation:isolate}
.uiB.uiO:before,.uiB.uiG:before,.uiB.uiBl:before,.uiB.uiP:before{content:"";position:absolute;inset:0;z-index:-1;border-style:solid;border-width:calc(var(--u)*4.4);border-image:var(--uiBtnImg) 46 fill / calc(var(--u)*4.4) stretch;filter:drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1.2) #0008)}
.uiB.uiG:before{filter:hue-rotate(62deg) saturate(1.1) drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1.2) #0008)}
.uiB.uiBl:before{filter:hue-rotate(158deg) saturate(1.05) drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1.2) #0008)}
.uiB.uiP:before{filter:hue-rotate(245deg) saturate(.95) drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1.2) #0008)}
.uiSign{background:linear-gradient(#a8692c,#87501f 55%,#6f3e17) padding-box;border:calc(var(--u)*5) solid transparent;border-image:var(--uiSignImg) 62 72 52 72 / calc(var(--u)*5) calc(var(--u)*6) calc(var(--u)*4.2) calc(var(--u)*6) stretch;box-shadow:none;filter:drop-shadow(0 calc(var(--u)*1.4) calc(var(--u)*2) #0009);border-radius:0;padding:calc(var(--u)*.6) calc(var(--u)*2)}
.uiSign:before,.uiSign:after{display:none}
.uiTop .uiSign{padding-left:calc(var(--u)*1.5);padding-right:calc(var(--u)*1.5)}
.uiSign .uiTxt{color:#8fe04a;-webkit-text-stroke-color:#24400a;text-shadow:0 calc(var(--u)*.7) 0 #24400a,0 calc(var(--u)*1.2) calc(var(--u)*1.2) #0007}
`;document.head.appendChild(cssRef);
document.documentElement.style.setProperty("--uiBtnImg",UR.solo_b?"url("+urU("solo_b")+")":"none");
document.documentElement.style.setProperty("--uiSignImg",UR.sign_b?"url("+urU("sign_b")+")":"none");

/* INICIO: mismas piezas y posiciones que la referencia; el paisaje cubre la pantalla y los botones se acomodan a los bordes y zonas seguras */
const HR={coins:[18,40,248,126],music:[640,36,736,130],sign:[108,132,648,462],gear:[16,452,106,544],perfil:[620,412,740,536],tienda:[620,539,740,661],mis:[620,662,740,786],mundos:[620,787,740,909],rank:[620,912,740,1034],solo:[20,1042,256,1206],hist:[258,1036,496,1206],comp:[502,1042,738,1206],alan:[248,476,484,1014],desb:[18,1222,262,1288],anal:[520,1222,740,1288],act:[18,1294,176,1334]};
function homeBuild(k){const H=$("drHome"),st=$("drStage"),go=d=>()=>clickO(st,'[data-dr="'+d+'"]');
 const s=el("div","uiSkin");s.dataset.s="home";const bg=el("div","uiBg");bg.appendChild(refBg(false));s.appendChild(bg);
 for(const ev of["pointerdown","pointerup","pointermove","touchstart","touchend"])s.addEventListener(ev,e=>e.stopPropagation());
 const L=el("div","uiHomeR");s.appendChild(L);H.appendChild(s);k.s=s;k.E={};
 const spr=(key,fn,aria)=>{const b=document.createElement("button");b.type="button";b.className="uiSpr";b.setAttribute("aria-label",aria);b.innerHTML='<img alt="" src="'+urU(key)+'">';b.addEventListener("click",e=>{e.stopPropagation();try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}fn()});L.appendChild(b);k.E[key]=b;return b};
 const a=el("div","uiAlan");a.innerHTML='<img alt="Alan, el explorador" src="'+urU("alan")+'">';L.appendChild(a);k.E.alan=a;
 const sg=el("div","uiAlan");sg.style.animation="none";sg.innerHTML='<img alt="DinoRun · Inspirado en el libro Huellas: Dinosaurios chilenos de Marité Villablanca" src="'+urU("sign")+'">';L.appendChild(sg);k.E.sign=sg;
 spr("coins_b",go("coins"),"Monedas").appendChild(el("span","uiCoinV","0"));spr("music",go("music"),"Sonido");
 spr("gear",()=>{const g=$("dr2Gear");if(g)g.click()},"Configuración");
 spr("perfil",go("perfil"),"Mi Perfil");spr("tienda",go("tienda"),"Tienda");spr("mis",go("mis"),"Misiones").appendChild(el("span","uiBadge",""));spr("mundos",go("mundos"),"Mundos");spr("rank",go("rank"),"Ranking");
 spr("solo",go("solo"),"Jugar Solo");spr("hist",go("hist"),"Modo Historia");spr("comp",go("comp"),"Competir");
 const sm=(key,cls,fn)=>{const b=btn("uiSm "+cls,"",fn);L.appendChild(b);k.E[key]=b;return b};
 sm("desb","y",()=>clickO($("drLockBox"),"button"));sm("anal","t",()=>{const b=$("drAnBtn");if(b)b.click()});sm("act","g",()=>{const b=$("drUpdBtn");if(b)b.click()});
 const pr=el("div");pr.style.cssText="position:absolute;inset:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";s.appendChild(pr);k.probe=pr;
 k.heroSlot=a}
const lbl=e=>e?(e.textContent||"").replace(/^[^\wÁÉÍÓÚáéíóúñÑ¿¡]+/,"").trim():"";
function homeSync(k){const E=k.E,c=$("drCoinFix"),v=Q(E.coins_b,".uiCoinV");if(c&&v.textContent!==c.textContent){v.textContent=c.textContent;k.lk=""}
 const d=Q($("drStage"),".drMisDot"),dt=d&&getComputedStyle(d).display!=="none"?d.textContent.trim():"",bd=Q(E.mis,".uiBadge");if(bd.textContent!==dt){bd.textContent=dt;bd.style.display=dt?"grid":"none"}
 const ex={desb:Q($("drLockBox"),"button"),anal:$("drAnBtn"),act:$("drUpdBtn")};
 for(const x in ex){const o=ex[x],b=E[x],on=!!o&&getComputedStyle(o).display!=="none"&&!(o.parentElement&&getComputedStyle(o.parentElement).display==="none"),t=(x==="desb"?"🔒 ":x==="anal"?"📊 ":"⟳ ")+lbl(o);
  if(b.style.display!==(on?"":"none"))b.style.display=on?"":"none";if(on&&b.textContent!==t)b.textContent=t}
 homeLayout(k)}
function homeLayout(k){const S=k.s,W=S.clientWidth,H=S.clientHeight;if(!W||!H)return;const pc=getComputedStyle(k.probe),sT=parseFloat(pc.paddingTop)||0,sR=parseFloat(pc.paddingRight)||0,sB=parseFloat(pc.paddingBottom)||0,sL=parseFloat(pc.paddingLeft)||0;
 const vis=["desb","anal","act"].map(x=>k.E[x].style.display!=="none").join(""),key=W+"x"+H+"|"+sT+sB+vis;if(k.lk===key)return;k.lk=key;
 const s=H/RH,ox=(W-RW*s)/2,oy=0;k.geo={s,ox,oy,W,H};placeBg(k,s,ox,oy);
 const P=(e,x,y,w,h)=>{e.style.left=x+"px";e.style.top=y+"px";e.style.width=w+"px";e.style.height=h+"px"},R=n=>{const r=HR[n];return[ox+r[0]*s,oy+r[1]*s,(r[2]-r[0])*s,(r[3]-r[1])*s]},E=k.E,m=Math.max(6,W*.015);
 /* Alan y letrero: en la posición del paisaje, achicados si no caben a lo ancho */
 P(E.alan,...R("alan"));let[x,y,w,h]=R("sign");const mw=W-2*m;if(w>mw){const f=mw/w;x=(W-mw)/2;y+=h*(1-f)*.15;h*=f;w=mw}P(E.sign,x,y,w,h);
 /* barra superior */
 const top=Math.max(sT+4,oy+40*s);[x,y,w,h]=R("coins");P(E.coins_b,Math.max(sL+m,x),top,w,h);{const cv=E.coins_b.querySelector(".uiCoinV"),n=cv.textContent.length;cv.style.fontSize=(h*.42*Math.min(1,4.4/Math.max(n,1)))+"px"}
 [x,y,w,h]=R("music");P(E.music,Math.min(W-sR-m-w,x),Math.max(sT+2,oy+36*s),w,h);
 [x,y,w,h]=R("gear");P(E.gear,Math.max(sL+m*.7,x),y,w,h);
 /* columna derecha */
 for(const n of["perfil","tienda","mis","mundos","rank"]){[x,y,w,h]=R(n);P(E[n],Math.min(W-sR-m*.6-w,x),y,w,h)}
 E.mis.querySelector(".uiBadge").style.fontSize=(h*.17)+"px";
 /* botones grandes y pequeños: se ajustan al ancho y suben si la parte de abajo queda fuera */
 const kb=Math.min(s,(W-sL-sR-2*m)/720),cx=(sL+W-sR)/2,lastB=E.act.style.display!=="none"?1334:(E.desb.style.display!=="none"||E.anal.style.display!=="none"?1288:1206);
 const dy=Math.min(0,(H-sB-m)-(oy+lastB*s)),RB=n=>{const r=HR[n];return[cx+(r[0]-379)*kb,oy+r[1]*s+dy+(r[3]-r[1])*(s-kb),(r[2]-r[0])*kb,(r[3]-r[1])*kb]};
 for(const n of["solo","hist","comp","desb","anal","act"])P(E[n],...RB(n));for(const n of["desb","anal","act"])E[n].style.fontSize=(HR[n][3]-HR[n][1])*kb*(n==="act"?.42:.36)+"px"}

/* ---------- escena 3D en vivo: el paisaje de la referencia con profundidad (parallax por altura), agua, cascadas, luz y polen ---------- */
const U3={dio:null,ok:null,R:null,sc:null,cam:null,mat:null,clk:null,raf:0,cur:null,idle:0,tex:null,msk:null,pts:null};
function u3Build(){const T=window.THREE;if(!T)return false;if(U3.sc)return true;
 const sc=new T.Scene();U3.sc=sc;U3.clk=new T.Clock();const cam=new T.OrthographicCamera(-1,1,1,-1,0,10);cam.position.z=1;U3.cam=cam;
 const ld=new T.TextureLoader();const tex=ld.load(urU("bg"));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;U3.tex=tex;
 const msk=ld.load(urU("masks"));U3.msk=msk;
 const mat=new T.ShaderMaterial({uniforms:{uT:{value:0},uMap:{value:tex},uMsk:{value:msk},uSc:{value:new T.Vector2(1,1)},uOf:{value:new T.Vector2(0,0)},uSway:{value:new T.Vector2(0,0)},uBlur:{value:0}},depthWrite:false,
  vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader:`uniform float uT,uBlur;uniform sampler2D uMap,uMsk;uniform vec2 uSc,uOf,uSway;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 uv=vUv*uSc+uOf;float yTop=1.-uv.y;
   float depth=smoothstep(.30,1.,yTop);uv+=uSway*(.25+depth*.9);
   vec4 M=texture2D(uMsk,uv);float lake=M.r,fall=M.g;
   vec2 w=vec2(sin(uv.y*260.+uT*2.2)*.0011,sin(uv.x*90.+uT*1.7)*.0007)*lake;uv+=w;
   vec3 c=texture2D(uMap,uv,uBlur).rgb;if(uv.x<0.||uv.x>1.){vec2 m=vec2(1.-abs(1.-mod(uv.x,2.)),uv.y);c=texture2D(uMap,m,5.).rgb*.78;}
   float st=n(vec2(uv.x*140.,uv.y*30.-uT*3.2));c+=fall*smoothstep(.55,.95,st)*.38;
   float sp=n(vec2(uv.x*220.+uT*.6,uv.y*600.));c+=lake*smoothstep(.8,.98,sp)*.35;
   float ray=smoothstep(.0,.9,1.-yTop*1.25)*(.5+.5*sin((uv.x*1.3-yTop*.9)*28.+uT*.35));c+=vec3(1.,.86,.6)*ray*.07*(1.-uBlur*.2);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`});U3.mat=mat;
 const q=new T.Mesh(new T.PlaneGeometry(2,2),mat);q.frustumCulled=false;sc.add(q);
 /* polen y luciérnagas */
 const N=70,g=new T.BufferGeometry(),p=new Float32Array(N*3),ph=new Float32Array(N);for(let i=0;i<N;i++){p[i*3]=Math.random()*2-1;p[i*3+1]=Math.random()*1.4-.9;p[i*3+2]=0;ph[i]=Math.random()*6.3}
 g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("ph",new T.BufferAttribute(ph,1));
 const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT:{value:0},uPx:{value:3}},
  vertexShader:"attribute float ph;uniform float uT,uPx;varying float vA;void main(){vec3 q=position;q.x+=sin(uT*.35+ph)*.06;q.y+=sin(uT*.27+ph*1.7)*.05;vA=.45+.55*sin(uT*1.6+ph*3.);gl_Position=vec4(q.xy,0.,1.);gl_PointSize=uPx*(1.+.6*sin(ph));}",
  fragmentShader:"varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vec3(1.,.95,.55)*a*vA,a*vA);}"});
 U3.pts=new T.Points(g,pm);U3.pts.frustumCulled=false;sc.add(U3.pts);return true}
function u3Renderer(){const T=window.THREE;if(U3.R)return U3.R;try{const R=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});R.outputColorSpace=T.SRGBColorSpace;R.domElement.className="ui3dCanvas";R.domElement.setAttribute("aria-hidden","true");U3.R=R;return R}catch(e){console.warn("UI3D",e);return null}}
function u3Dispose(){if(!U3.R)return;cancelAnimationFrame(U3.raf);U3.raf=0;try{U3.R.dispose();U3.R.forceContextLoss()}catch(e){}try{U3.R.domElement.remove()}catch(e){}U3.R=null}
function u3Frame(){U3.raf=0;const k=U3.cur;if(!k||!U3.R||mode!=="3d")return;const T=window.THREE,R=U3.R,cv=R.domElement,slot=cv.parentNode;if(!slot)return;
 const W=slot.clientWidth,H=slot.clientHeight;if(!W||!H){U3.raf=requestAnimationFrame(u3Frame);return}
 const dpr=Math.min(window.devicePixelRatio||1,3);if(R.getPixelRatio()!==dpr)R.setPixelRatio(dpr);const sz=R.getSize(new T.Vector2());if(sz.x!==W||sz.y!==H)R.setSize(W,H,false);
 const dt=Math.min(U3.clk.getDelta(),.05),t=U3.clk.elapsedTime,u=U3.mat.uniforms;u.uT.value=t;const home=k.name==="home",sw=home?.0045:.002;
 /* inicio: diorama 3D real (diorama.js) con Alan modelado; el Alan pintado se oculta */
 if(home&&window.DR_DIO&&U3.dio!==false){if(!U3.dio){try{U3.dio=window.DR_DIO(T)}catch(e){console.warn("DIO",e);U3.dio=false}}
  if(U3.dio&&U3.dio.ready&&!(U3.dio.ready()&1)){/* el paisaje aún se está leyendo: se ve el fondo de antes */}else if(U3.dio){const dd=Math.min(window.devicePixelRatio||1,2);if(R.getPixelRatio()!==dd)R.setPixelRatio(dd);R.shadowMap.enabled=true;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;if(k.E&&k.E.alan&&k.E.alan.style.visibility!=="hidden")k.E.alan.style.visibility="hidden";
   U3.dio.update(t,dt,W,H);R.render(U3.dio.scene,U3.dio.camera);U3.raf=requestAnimationFrame(u3Frame);return}}
 if(k.E&&k.E.alan&&k.E.alan.style.visibility)k.E.alan.style.visibility="";R.toneMapping=T.NoToneMapping;
 /* cover: misma proporción que el arte; el inicio usa exactamente el encuadre de las piezas */
 const ar=W/H,ia=RW/RH;let sx=ar/ia,sy=1;if(!home&&ar>ia){sx=1;sy=ia/ar}u.uSc.value.set(sx,sy);u.uOf.value.set((1-sx)/2,(1-sy)/2);
 u.uSway.value.set(Math.sin(t*.31)*sw,Math.sin(t*.23)*sw*.35);u.uBlur.value=home?0:3.2;
 U3.pts.material.uniforms.uT.value=t;U3.pts.material.uniforms.uPx.value=3*dpr;U3.pts.visible=home;
 /* Alan se mueve con el suelo (capa cercana) para que la profundidad se note */
 if(home&&k.E&&k.geo){const px=-u.uSway.value.x*1.15/sx*W,py=u.uSway.value.y*1.15/sy*H;k.E.alan.style.translate=px.toFixed(2)+"px "+py.toFixed(2)+"px";const fx=Q(k.s,".uiFx");if(fx)fx.style.translate=(px*.8).toFixed(2)+"px "+(py*.8).toFixed(2)+"px"}
 R.render(U3.sc,U3.cam);U3.raf=requestAnimationFrame(u3Frame)}
function u3Run(k){if(U3.ok===false)return false;if(!u3Build()){U3.ok=false;document.body.classList.add("ui3dFail");return false}const R=u3Renderer();if(!R){U3.ok=false;document.body.classList.add("ui3dFail");return false}U3.ok=true;
 const slot=Q(k.s,".uiBg");if(R.domElement.parentNode!==slot)slot.insertBefore(R.domElement,slot.firstChild);U3.cur=k;if(!U3.raf){U3.clk.getDelta();U3.raf=requestAnimationFrame(u3Frame)}return true}
function u3Stop(){if(U3.raf){cancelAnimationFrame(U3.raf);U3.raf=0}if(U3.cur&&U3.cur.E&&U3.cur.E.alan){U3.cur.E.alan.style.translate="";U3.cur.E.alan.style.visibility=""}U3.cur=null}

/* ---------- utilidades de pieles ---------- */
const vis=e=>!!e&&e.isConnected&&getComputedStyle(e).display!=="none";
const clickO=(root,sel)=>{const b=Q(root,sel);if(b){b.click();return true}return false};
function btn(cls,html,fn,aria){const b=document.createElement("button");b.type="button";b.className=cls;b.innerHTML=html;if(aria)b.setAttribute("aria-label",aria);b.addEventListener("click",e=>{e.stopPropagation();try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}fn()});return b}
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
function sign(t,sub,size){const s=el("div","uiSign");s.innerHTML='<div class="uiTxt" style="font-size:calc(var(--u)*'+(size||8.5)+')">'+t+"</div>"+(sub?"<small>"+sub+"</small>":"");return s}
function topBar(back,right){const t=el("div","uiTop");t.appendChild(back?btn("uiB uiW uiBack","⬅",back,"Volver"):el("span"));if(right)t.appendChild(right);else t.appendChild(el("span","",'<span style="display:inline-block;width:calc(var(--u)*13)"></span>'));return t}
function skinBase(host,name){const s=el("div","uiSkin");s.dataset.s=name;const bg=el("div","uiBg");bg.appendChild(refBg(true));s.appendChild(bg);const fg=el("div","uiFg");s.appendChild(fg);
 for(const ev of["pointerdown","pointerup","pointermove","touchstart","touchend"])s.addEventListener(ev,e=>e.stopPropagation());host.appendChild(s);return{s,bg,fg}}

const SK=[];/* {name,host(),build(),sync(),view,hero,win} */
const aScr=id=>()=>$(id);
const aOn=id=>()=>{const e=$(id);return!!e&&e.classList.contains("on")};

/* INICIO */
SK.push({name:"home",z:19,host:()=>$("drHome"),on:()=>{const h=$("drHome");return!!h&&h.style.display!=="none"&&vis(h)},build:homeBuild,sync:homeSync});

/* PERFIL (ventana sobre el panel original: avatar, nombre, estadísticas y dinos) */
SK.push({name:"perfil",z:9e9,host:aScr("aPerfil"),on:aOn("aPerfil"),win:{rect:[2.5,9.8,95,67],W:941,H:1672},
 build(k){const H=$("aPerfil"),go=d=>()=>clickO(H,'.aH[data-h="'+d+'"]');const{fg}=skinBase(H,"perfil");H.classList.add("uiWinS");
  const col=el("div","uiCol");col.style.flex="1 1 0";col.appendChild(topBar(go("back"),null));Q(col,".uiTop").insertBefore(sign("🐾 Mi Perfil"),Q(col,".uiTop").lastChild);
  const ww=el("div","uiWinWrap"),w=el("div","uiWin");ww.appendChild(w);col.appendChild(ww);k.winEl=w;
  const row=el("div");row.style.cssText="display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*3);width:100%;flex:none";
  row.append(btn("uiB uiW",'<i>🦴</i>Colección',go("cole")),btn("uiB uiS",'<i>📔</i>Bitácora',go("bita")));col.appendChild(row);
  col.appendChild(el("div","uiPad"));fg.appendChild(col)}});

/* COLECCIÓN */
SK.push({name:"cole",z:9e9,host:aScr("aColeccion"),on:aOn("aColeccion"),
 build(k){const H=$("aColeccion"),go=d=>()=>clickO(H,'.aH[data-h="'+d+'"]');const{fg}=skinBase(H,"cole");H.classList.add("uiFull");
  const col=el("div","uiCol");col.style.flex="1 1 0";const t=topBar(go("cBack"),null);col.appendChild(t);col.appendChild(sign("Mi Colección<br>de Explorador","",8));
  const box=el("div","uiFlex");box.style.cssText+=";flex-direction:column;gap:calc(var(--u)*4.5)";
  for(const r of[["cAcc","🎒","Accesorios","uiW"],["cPie","💎","Piezas especiales","uiBl"],["cMas","🦕","Mis mascotas","uiO"]]){const b=btn("uiB "+r[3],'<i style="font-size:1.9em">'+r[1]+"</i><span>"+r[2]+"</span>",go(r[0]));b.style.cssText="width:100%;justify-content:flex-start;padding:calc(var(--u)*4) calc(var(--u)*6);font-size:calc(var(--u)*7.4)";box.appendChild(b)}
  col.appendChild(box);col.appendChild(el("div","uiPad"));fg.appendChild(col)}});

/* ACCESORIOS / PIEZAS / MASCOTAS / BITÁCORA (ventana) */
function winScreen(name,id,title,sub,back,rect,W,H,foot){SK.push({name,z:9e9,host:aScr(id),on:aOn(id),win:{rect,W,H},
 build(k){const Hh=$(id);const{fg}=skinBase(Hh,name);Hh.classList.add("uiWinS");
  const col=el("div","uiCol");col.style.flex="1 1 0";const t=topBar(()=>clickO(Hh,'.aH[data-h="'+back+'"]'),null);t.insertBefore(sign(title,sub,title.length>14?6.4:8),t.lastChild);col.appendChild(t);
  const ww=el("div","uiWinWrap"),w=el("div","uiWin");ww.appendChild(w);col.appendChild(ww);k.winEl=w;
  if(foot){const f=el("div","uiSign");f.innerHTML='<div class="uiTxt" style="font-size:calc(var(--u)*4.6);color:#fff">'+foot+"</div>";f.style.padding="calc(var(--u)*2) calc(var(--u)*5)";col.appendChild(f)}
  col.appendChild(el("div","uiPad"));fg.appendChild(col)}})}
winScreen("acc","aAccesorios","🎒 Accesorios","Mi colección de explorador","sBack",[5,26.5,90,56],941,1672);
winScreen("pie","aPiezas","💎 Piezas especiales","Mi colección de explorador","sBack",[3,29.5,94,53],941,1672);
winScreen("mas","aMascotas","🦕 Mis mascotas","Mi colección de explorador","sBack",[2.5,26.5,95,52],941,1672);
winScreen("bita","aBitacora","Bitácora del Paleontólogo","Aquí anotas tus descubrimientos en Dino Run","bBack",[2,27.5,96,60.5],1536,2752,"¡Descubre, colecciona y completa tu bitácora!");

/* GAME OVER */
SK.push({name:"defeat",z:9e9,host:aScr("aDefeat"),on:aOn("aDefeat"),
 build(k){const H=$("aDefeat"),go=d=>()=>clickO(H,'.aH[data-h="'+d+'"]');const{fg}=skinBase(H,"defeat");H.classList.add("uiFull");
  const col=el("div","uiCol");col.style.cssText+=";flex:1 1 0;justify-content:center";
  const p=el("div","uiPanel");p.style.cssText+=";display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*3.4)";
  p.innerHTML='<div style="font-size:calc(var(--u)*13);margin-top:calc(var(--u)*-11);filter:drop-shadow(0 3px 3px #0008)">💀</div>';
  p.appendChild(sign("¡Game Over!","",10));
  const m=el("div","uiTxt","¡Lo siento!<br>Intenta de nuevo.");m.style.cssText="font-size:calc(var(--u)*6);color:#fff;-webkit-text-stroke-color:#0b3a44;text-shadow:0 2px 0 #0b3a44";p.appendChild(m);
  const sc=el("div","uiStone",'<div style="font-weight:900;font-size:calc(var(--u)*5)">Tu puntuación</div><div class="uiTxt v" style="font-size:calc(var(--u)*13)">0</div>');sc.style.width="88%";p.appendChild(sc);
  const b1=btn("uiB uiO",'<i>🔄</i>Volver a jugar',go("dRetry")),b2=btn("uiB uiP",'<i>➕</i><span>Revivir<br><small style="font-size:.7em">🪙 <span class="k">100</span> monedas</small></span>',go("dRev")),b3=btn("uiB uiBl",'<i>🏠</i>Menú principal',go("dHome"));
  for(const b of[b1,b2,b3]){b.style.width="92%";p.appendChild(b)}
  col.appendChild(p);fg.appendChild(col);k.v={sc:Q(sc,".v"),k:Q(b2,".k")}},
 sync(k){const a=($("drDefeatScore")||{}).textContent||"0",c=($("drReviveCost")||{}).textContent||"100";if(k.v.sc.textContent!==a)k.v.sc.textContent=a;if(k.v.k.textContent!==c)k.v.k.textContent=c}});

/* NUEVO RÉCORD */
SK.push({name:"record",z:9e9,host:aScr("aRecord"),on:aOn("aRecord"),hero3d:true,
 build(k){const H=$("aRecord"),go=d=>()=>clickO(H,'.aH[data-h="'+d+'"]');const{fg}=skinBase(H,"record");H.classList.add("uiFull");
  const col=el("div","uiCol");col.style.flex="1 1 0";const hb=el("div","uiFlex uiHeroSlot");const img=Q(H,".aStage>img");const c=crop(img&&img.src,[4,0,92,35.5],"uiFade ui3dHide");c.style.height="100%";hb.appendChild(c);col.appendChild(hb);
  col.appendChild(sign("¡Nuevo Récord!","",9));
  const sc=el("div","uiStone",'<div style="display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*3)"><span style="font-size:calc(var(--u)*12)">🏆</span><div><div style="font-weight:900;font-size:calc(var(--u)*5)">Puntaje</div><div class="uiTxt v" style="font-size:calc(var(--u)*13)">0</div></div></div>');sc.style.width="90%";col.appendChild(sc);
  const st=el("div","uiStone");st.style.cssText+=";width:90%;display:grid;grid-template-columns:repeat(3,1fr);gap:calc(var(--u)*2);font-weight:900;font-size:calc(var(--u)*4)";
  st.innerHTML=[["eggs","🥚","Huevos"],["fos","🦴","Fósiles"],["coins","🪙","Monedas"]].map(x=>'<div><div style="font-size:calc(var(--u)*7)">'+x[1]+"</div>"+x[2]+'<div class="uiTxt" data-k="'+x[0]+'" style="font-size:calc(var(--u)*7)">0</div></div>').join("");col.appendChild(st);
  const b1=btn("uiB uiO",'<i>🔄</i>Volver a jugar',go("rRetry")),b2=btn("uiB uiBl",'<i>🏠</i>Menú principal',go("rHome"));b1.style.width=b2.style.width="86%";col.append(b1,b2);col.appendChild(el("div","uiPad"));fg.appendChild(col);k.heroSlot=hb;k.v={sc:Q(sc,".v"),st}},
 sync(k){const H=$("aRecord"),g=t=>((Q(H,'.aT[data-t="'+t+'"]')||{}).textContent||"0");const v=g("score");if(k.v.sc.textContent!==v)k.v.sc.textContent=v;for(const x of["eggs","fos","coins"]){const e=Q(k.v.st,'[data-k="'+x+'"]'),y=g(x);if(e.textContent!==y)e.textContent=y}}});

/* NUEVA FICHA */
SK.push({name:"ficha",z:9e9,host:aScr("aFicha"),on:aOn("aFicha"),hero3d:true,
 build(k){const H=$("aFicha");const{fg}=skinBase(H,"ficha");H.classList.add("uiFull");
  const col=el("div","uiCol");col.style.flex="1 1 0";col.appendChild(sign("¡Nueva ficha<br>de dinosaurio!","",9));
  const hb=el("div","uiFlex uiHeroSlot");const img=Q(H,".aStage>img");const c=crop(img&&img.src,[8,20,84,54],"uiFade ui3dHide");c.style.height="100%";hb.appendChild(c);col.appendChild(hb);
  const b=btn("uiB uiO",'<i>🐾</i>Desbloquear dinosaurio',()=>clickO(H,'.aH[data-h="fGo"]'));b.style.cssText="width:92%;font-size:calc(var(--u)*6.4);padding:calc(var(--u)*4)";col.appendChild(b);
  col.appendChild(el("div","uiPad"));fg.appendChild(col);k.heroSlot=hb}});

/* COMPETIR */
SK.push({name:"comp",z:24,host:()=>$("drComp"),on:()=>{const e=$("drComp");return!!e&&e.style.display==="flex"},
 build(k){const H=$("drComp"),go=d=>()=>clickO(H,'.drCH[data-c="'+d+'"]');const{fg}=skinBase(H,"comp");
  const col=el("div","uiCol");col.style.flex="1 1 0";const t=topBar(go("back"),null);col.appendChild(t);
  const hb=el("div","uiFlex");const c=crop(($("drCompArt")||{}).src,[4,4,92,34],"uiFadeB");c.style.height="100%";hb.appendChild(c);col.appendChild(hb);
  const cards=el("div","uiCards");
  const C=[["local","🎮","Competir local","Compite en el mismo dispositivo","uiG"],["red","📶","Red local","Juega en tu red local (Wi-Fi)","uiG"],["online","🌐","Multijugador online","Juega con amigos","uiBl"]];
  for(const x of C){const b=btn("uiCard",'<h4>'+x[2]+'</h4><p>'+x[3]+'</p><div class="ic">'+x[1]+'</div><div class="go">▶</div>',go(x[0]),x[2]);if(x[0]==="online"){b.style.background="linear-gradient(#4fb0f0,#1a66b8)"}cards.appendChild(b)}
  col.appendChild(cards);const b=btn("uiB uiW",'<i>⬅</i>Volver',go("back"));b.style.width="60%";col.appendChild(b);col.appendChild(el("div","uiPad"));fg.appendChild(col);k.heroSlot=hb}});

/* MULTIJUGADOR (red local) */
SK.push({name:"red",z:24,host:()=>$("drRed"),on:()=>{const e=$("drRed");return!!e&&e.style.display==="flex"},
 build(k){const H=$("drRed"),go=d=>()=>clickO(H,'.drCH[data-r="'+d+'"]');const{fg}=skinBase(H,"red");
  const col=el("div","uiCol");col.style.flex="1 1 0";col.appendChild(topBar(go("volver"),null));
  const hb=el("div","uiFlex");const c=crop(($("drRedArt")||{}).src,[0,0,100,24],"uiFadeB");c.style.cssText+=";height:100%;border-radius:calc(var(--u)*5)";hb.appendChild(c);col.appendChild(hb);
  col.appendChild(sign("Multijugador","Elige qué quieres hacer:",10));
  const b1=btn("uiB uiO",'<i style="font-size:1.6em">🎮</i>Crear Sala',go("crear")),b2=btn("uiB uiBl",'<i style="font-size:1.6em">👥</i>Unirse a Sala',go("unir"));
  for(const b of[b1,b2]){b.style.cssText="width:94%;font-size:calc(var(--u)*8.4);padding:calc(var(--u)*5.5) calc(var(--u)*4)";col.appendChild(b)}
  const b3=btn("uiB uiW",'<i>⬅</i>Volver',go("volver"));b3.style.width="56%";col.appendChild(b3);
  col.appendChild(el("div","uiPad"));fg.appendChild(col)}});

/* ---------- ventana: coloca el panel original dentro del hueco responsivo ---------- */
function fitWin(k){const H=k.host(),st=Q(H,".aStage"),w=k.winEl;if(!st||!w)return;const[x,y,ww,hh]=k.win.rect;
 w.style.setProperty("--ar",String((k.win.W*ww)/(k.win.H*hh)));
 const r=w.getBoundingClientRect(),hr=H.getBoundingClientRect(),sw=st.offsetWidth,sh=st.offsetHeight;if(!sw||!sh||!r.width)return;
 const s=r.width/(sw*ww/100),tx=r.left-hr.left-sw*x/100*s,ty=r.top-hr.top-sh*y/100*s;
 const tf="translate("+tx.toFixed(2)+"px,"+ty.toFixed(2)+"px) scale("+s.toFixed(5)+")",cp="inset("+y+"% "+(100-x-ww)+"% "+(100-y-hh)+"% "+x+"% round "+(2.2/s).toFixed(2)+"%)";
 if(st.style.transform!==tf)st.style.transform=tf;if(st.style.clipPath!==cp){st.style.clipPath=cp;st.style.webkitClipPath=cp}}
function unWin(){for(const k of SK){if(!k.win)continue;const H=k.host(),st=H&&Q(H,".aStage");if(st){st.style.transform="";st.style.clipPath="";st.style.webkitClipPath=""}}}

/* ---------- ciclo: construir pieles, sincronizar, mover la escena 3D ---------- */
function ensure(k){if(k.s)return true;const H=k.host();if(!H)return false;try{k.build(k);k.s=Q(H,'.uiSkin[data-s="'+k.name+'"]')}catch(e){console.warn("UI skin",k.name,e);k.s=null;return false}return!!k.s}
const FLO=["drAnBtn","drLockBox","drAlanBtn"];
function reserve(k){const H=innerHeight;let need=0;for(const id of FLO){const e=$(id);if(!e||!e.getClientRects().length)continue;const r=e.getBoundingClientRect();if(r.height<4||r.top<H*.6||getComputedStyle(e).visibility==="hidden")continue;const tp=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!tp||!(e===tp||e.contains(tp)))continue;need=Math.max(need,H-r.top+6)}
 const p=Q(k.s,".uiPad");if(!p)return;const fg=Q(k.s,".uiFg"),pb=parseFloat(getComputedStyle(fg).paddingBottom)||0,v=Math.max(0,need-pb)+"px";if(p.style.height!==v)p.style.height=need?v:""}
function tick(){if(!isNew()){if(U3.R){u3Stop();u3Dispose()}return}
 const G=window.drGet&&window.drGet();let top=null;
 let homeV=false;for(const k of SK){if(!ensure(k))continue;let on=false;try{on=k.on()}catch(e){}if(k.name==="home")homeV=on;if(!on)continue;if(!top||k.z>=top.z)top=k;try{k.sync&&k.sync(k)}catch(e){}try{reserve(k)}catch(e){}if(k.win)fitWin(k)}
 document.body.classList.toggle("uiHomeVis",homeV);
 if(mode==="3d"&&top&&!(G&&G.state==="play"&&!top)){U3.idle=0;if(U3.cur!==top||!U3.raf)u3Run(top)}
 else if(U3.R){u3Stop();if(++U3.idle>8)u3Dispose()}}
let iv=0;function startLoop(){if(iv)return;iv=setInterval(tick,250)}
function setMode(m){mode=m;try{localStorage.setItem(KEY,m)}catch(e){}if(m==="actual"){delete document.body.dataset.ui;document.body.classList.remove("uiHomeVis");unWin();u3Stop();u3Dispose();if(iv){clearInterval(iv);iv=0}}else{document.body.dataset.ui=m;document.body.classList.remove("ui3dFail");U3.ok=U3.ok===false?null:U3.ok;startLoop();tick()}
 document.querySelectorAll("#uiSelRow button").forEach(b=>b.classList.toggle("on",b.dataset.m===m))}
window.drSetUIStyle=setMode;window.drUIStyle=()=>mode;
addEventListener("resize",()=>{if(isNew())setTimeout(tick,60)});

/* selector en ⚙ (visible sin abrir Avanzado) */
const si=setInterval(()=>{const q=$("drQGroup");if(!q)return;clearInterval(si);if($("uiSelRow"))return;const g=el("div","");g.id="uiSelRow";
 g.innerHTML='<h3>🎨 Interfaz de menús</h3><div class="r"><button type="button" data-m="actual">Actual</button><button type="button" data-m="3d">3D en vivo</button><button type="button" data-m="css">CSS/SVG</button></div><span class="dr2Sub">Prueba las interfaces nuevas a pantalla completa. "Actual" deja todo como antes.</span>';
 g.addEventListener("click",e=>{const b=e.target.closest("[data-m]");if(b)setMode(b.dataset.m)});q.appendChild(g);setMode(mode)},400);
if(isNew()){const w=setInterval(()=>{if(!document.body)return;clearInterval(w);setMode(mode)},100)}
})();
