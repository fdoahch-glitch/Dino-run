/* ===== NIVEL EXTREMO (21-dic) =====
   Bajo/Medio/Alto: siempre 60 FPS y resolución interna 1,5× (solo cambian MSAA y detalles). Calidad nunca baja de eso.
   Extremo: opcional (no es el nivel por defecto), para teléfonos potentes. Opciones guardadas en localStorage "drExt":
     fps 60/90/120 (la app Android pide ese modo de pantalla), resolución 1,5/1,75/2,0×, suavizado MSAA ×4/×8,
     sombras reales (experimental) y nitidez nativa (lienzo a la resolución real, tope 2×).
   El botón "Analizar mi teléfono" prueba en una carrera real y deja la mejor combinación que sostiene los FPS pedidos. */
(function(){
 const E=window.drExt,$=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
 const esApp=()=>{try{return !!(window.DinoAndroid&&DinoAndroid.pedirHz)}catch(e){return false}};
 /* Hz que ofrece la pantalla: la app los informa; en el navegador se usa el máximo medido sin tope */
 function hzMax(){try{if(esApp()&&DinoAndroid.hzSoportados){const l=String(DinoAndroid.hzSoportados()).split(",").map(Number).filter(Boolean);if(l.length)return Math.max(...l)}}catch(e){}
  const h=window.drHz;return Math.max(60,h&&h.hist?Math.max(...h.hist.map(x=>x[0]||0),h.raw||0):60)}
 function maxMS(){try{return Math.max(4,window.drMaxSamples||0)}catch(e){return 4}}
 const natCargado=(window.drExtOn&&E.nat)?1:0;/* el lienzo nativo se decide al cargar: si cambia, se reinicia */
 window.drExtAplicar=function(l){const on=l==="extremo";window.drExtOn=on;if(((on&&E.nat)?1:0)!==natCargado){try{location.reload()}catch(e){}return}window.drFpsCap=on?E.fps:60;
  try{if(esApp())DinoAndroid.pedirHz(on?E.fps:60)}catch(e){}paint()};
 const css=document.createElement("style");css.textContent=
  "#drQRow button{flex:1}#drExtRow{display:none;margin-top:10px;padding:10px;border:2px solid #f0c34a;border-radius:12px;background:#0b2a1088}body.drExtOn #drExtRow{display:block}"+
  "#drExtRow h4{margin:8px 0 4px;color:#ffe9a8;font-size:14px}#drExtRow .ex{display:flex;gap:6px;flex-wrap:wrap}"+
  "#drExtRow .ex button,#drExtRow .big{padding:9px 6px;flex:1;min-width:58px;border:2px solid #d5b56b;border-radius:10px;background:#31583a;color:#fffbe6;font-weight:800;font-size:14px}"+
  "#drExtRow .ex button.on{background:#6a4a12;border-color:#ffd84b}#drExtRow .ex button[disabled]{opacity:.35}#drExtRow .big{width:100%;margin-top:8px;background:linear-gradient(135deg,#285c22,#438b2c);border-color:#f0c34a}"+
  "#drExtRow .dr2Sub{display:block;margin-top:4px}#drExtNota{white-space:pre-line}";
 document.head.appendChild(css);
 let busy=false;
 const row=(tit,id,ops,fn,sub)=>'<h4>'+tit+'</h4><div class="ex" id="'+id+'"></div>'+(sub?'<span class="dr2Sub">'+sub+'</span>':'');
 function paint(){document.body.classList.toggle("drExtOn",!!window.drExtOn);const H=hzMax();
  const set=(id,vals,cur,fmt,off)=>{const d=$(id);if(!d)return;d.innerHTML="";vals.forEach(v=>{const b=document.createElement("button");b.type="button";b.textContent=fmt(v);b.className=v===cur?"on":"";if(off&&off(v))b.disabled=true;b.addEventListener("click",()=>pick(id,v));d.appendChild(b)})};
  set("drExFps",[60,90,120],E.fps,v=>v+" FPS",v=>v>H+1);
  set("drExPr",[1.5,1.75,2],E.pr,v=>String(v).replace(".",",")+"×");
  set("drExMs",[4,8],E.ms,v=>"×"+v,v=>v>maxMS());
  set("drExSh",[0,1],E.sh,v=>v?"Encendidas":"Apagadas");
  set("drExNat",[0,1],E.nat,v=>v?"Encendida":"Apagada");
  const n=$("drExtNota");if(n&&!busy)n.textContent="Tu pantalla: hasta "+H+" Hz"+(esApp()?"":" (medido en este navegador)")+". Extremo no está medido en todos los teléfonos: si ves tirones, usa 🔍 Analizar o vuelve a Alto."}
 function pick(id,v){if(busy)return;
  if(id==="drExFps"){E.fps=v;window.drFpsCap=v;try{if(esApp())DinoAndroid.pedirHz(v)}catch(e){}}
  else if(id==="drExPr"){E.pr=v}
  else if(id==="drExMs"){E.ms=v}
  else if(id==="drExSh"){E.sh=v}
  else if(id==="drExNat"){E.nat=v;window.drExtSave();location.reload();return}
  window.drExtSave();if(window.drQualApply)window.drQualApply("extremo",true);paint()}
 /* ---- Analizar mi teléfono: con una carrera en marcha prueba combinaciones y deja la mejor ---- */
 async function analizar(){if(busy)return;busy=true;const bt=$("drExAn"),nota=$("drExtNota");bt.disabled=true;
  const D=window.drDQ,R=window.drQualApply,ps=()=>window.dr2GetPerfStats&&window.dr2GetPerfStats();
  const jugando=()=>{const G=window.drGet&&window.drGet();return G&&G.state==="play"&&!document.body.classList.contains("drHomeOn")};
  let hud=$("drDiagHud");if(!hud){hud=document.createElement("div");hud.id="drDiagHud";hud.style.cssText="position:fixed;left:50%;top:max(70px,env(safe-area-inset-top));transform:translateX(-50%);z-index:99999;background:#000c;color:#ffe9a8;font:800 13px/1.35 sans-serif;padding:8px 12px;border:2px solid #f0c34a;border-radius:12px;max-width:92vw;text-align:center;pointer-events:none;white-space:pre-line";document.body.appendChild(hud)}
  const say=t=>{hud.textContent=t;hud.style.display="block"};
  const guardado={...E};let res="";
  try{if(!ps()||!R||!D)throw new Error("no disponible");
   try{const g=$("dr2Gear"),pn=$("dr2Settings");if(pn&&!pn.hidden&&g)g.click()}catch(e){}
   for(let i=0;i<60&&!jugando();i++){say("🔍 Analizar (Extremo)\nEmpieza una carrera y juega normal ("+(60-i)+" s)");await wait(1000)}
   if(!jugando())throw new Error("sin carrera");
   window.drDiagOn=true;const H=hzMax();
   /* una prueba: aplica la combinación, deja asentar y mide FPS ~4 s */
   const prueba=async(fps,pr,ms,tit)=>{E.fps=fps;E.pr=pr;E.ms=Math.min(ms,maxMS());E.sh=0;window.drFpsCap=fps;try{if(esApp())DinoAndroid.pedirHz(fps)}catch(e){}R("extremo",true);
    await wait(2200);const v=[];for(let i=0;i<6;i++){say("🔍 "+tit+"\nJuega normal ("+(i+1)+"/6)");await wait(700);const p=ps();v.push(p&&p.fps||0)}
    const avg=v.reduce((a,c)=>a+c,0)/v.length,mn=Math.min(...v);return{ok:avg>=fps*.95&&mn>=fps*.82,avg}};
   /* 1) los FPS más altos que la pantalla ofrece y que sostiene con la combinación más liviana (1,5×, ×4) */
   let fps=60;for(const f of[120,90]){if(f>H+1)continue;if((await prueba(f,1.5,4,"Probando "+f+" FPS")).ok){fps=f;break}}
   /* 2) con esos FPS, la mejor imagen: resolución 2,0× ×8 → 2,0× ×4 → 1,75× ×4 → 1,5× ×4 */
   let mejor={pr:1.5,ms:4},ultimo=null;
   for(const c of[{pr:2,ms:8},{pr:2,ms:4},{pr:1.75,ms:4}]){if(c.ms>maxMS())continue;const r=await prueba(fps,c.pr,c.ms,"Probando "+fps+" FPS · "+String(c.pr).replace(".",",")+"× ×"+c.ms);ultimo=r;if(r.ok){mejor=c;break}}
   E.fps=fps;E.pr=mejor.pr;E.ms=mejor.ms;E.sh=0;window.drExtSave();window.drFpsCap=fps;try{if(esApp())DinoAndroid.pedirHz(fps)}catch(e){}R("extremo",true);
   res="✅ Tu teléfono: "+fps+" FPS · resolución "+String(mejor.pr).replace(".",",")+"× · suavizado ×"+mejor.ms+".\nSombras y nitidez nativa quedan apagadas (cuestan mucho); enciéndelas a mano si quieres.";
  }catch(e){Object.assign(E,guardado);window.drFpsCap=E.fps;try{R&&R("extremo",true)}catch(_){}res=e.message==="sin carrera"?"🔍 No empezaste una carrera. Vuelve a pulsar Analizar.":"🔍 No se pudo analizar: "+e.message}
  window.drDiagOn=false;busy=false;say(res);if(nota)nota.textContent=res;paint();await wait(7000);hud.style.display="none";bt.disabled=false}
 const t=setInterval(()=>{const q=$("drQGroup"),r=$("drQRow");if(!q||!r)return;clearInterval(t);
  const p=document.createElement("div");p.id="drExtRow";
  p.innerHTML='<b style="color:#ffe9a8">⚡ Extremo · para teléfonos potentes</b><span class="dr2Sub">Opcional. Bajo, Medio y Alto siempre van a 60 FPS y 1,5×. Aquí desbloqueas más FPS y más resolución según tu teléfono.</span>'+
   row("Cuadros por segundo","drExFps",0,0,"90/120 solo si tu pantalla los tiene. Más FPS = más calor y batería.")+
   row("Resolución interna","drExPr",0,0,"1,5× es la base. Subir pide mucha GPU.")+
   row("Suavizado de bordes (MSAA)","drExMs",0,0,"×8 solo si tu GPU lo permite.")+
   row("Sombras reales (experimental)","drExSh",0,0,"Sombras en tiempo real del sol; cuestan bastante.")+
   row("Nitidez nativa","drExNat",0,0,"Lienzo a la resolución real de la pantalla (hasta 2×). Reinicia el juego al cambiar.")+
   '<button type="button" class="big" id="drExAn">🔍 Analizar mi teléfono</button><span class="dr2Sub" id="drExtNota"></span>';
  r.after(p);$("drExAn").addEventListener("click",analizar);
  if(window.drQualName==="extremo")window.drExtAplicar("extremo");else paint()},400);
})();
