/* ===== CADA MUNDO AL 100 % (24-dic, aprobado por el dueño) — dentro del módulo del juego, después de jefes/metas_inmodule.js =====
   Vencer al guardián = 70 % del mundo. Las otras 6 misiones valen 5 % cada una y se juntan ENTRE carreras (historia, Carrera rápida y reto diario):
     h huevos · f frutas · s obstáculos saltados · e esquivados · n mini jefes vencidos · j veces que se venció al guardián (SV.jefes, ya se guardaba).
   Cuentan desde la primera carrera, pero solo se muestran y se pagan cuando ese guardián ya cayó: no adelantan nada.
   Premio por misión: monedas y fósiles, NUNCA vidas. Mundo al 100 % = prenda única de Alan (ropa/ropa.js, w0…w4), que no se vende.
   Guardado: SV.m1[p]={h,f,s,e,n} · SV.m1P[p]={misión:1} ya pagadas · SV.m1R[p]=1 prenda ganada (no se pierde aunque después cambien los números).
   Números en cfg.js (economia.mundo100). Pruebas: drM100.pon(p,{h:..}), drM100.ver(p), drM100.revisa(p). */
(()=>{const E=()=>(window.DR_CFG.economia||{}).mundo100||{},POS=()=>window.drPos|0,HIST=70,CADA=5;
 const L=[["h","🥚","Junta huevos"],["f","🍎","Recoge frutas"],["s","⤴️","Salta obstáculos"],["e","💨","Esquiva obstáculos"],["n","👊","Vence mini jefes"],["j","⚔️","Vence al guardián"]];
 const obj=k=>{if(!SV[k]||typeof SV[k]!=="object")SV[k]={};return SV[k]};
 const de=p=>{const o=obj("m1");return o[p]&&typeof o[p]==="object"?o[p]:(o[p]={})};
 const v=(p,k)=>k==="j"?(SV.jefes||{})[p]|0:Math.max(0,+de(p)[k]||0),pide=(p,k)=>Math.max(1,+((E()[k]||[])[p])||1);
 const cayo=p=>!!(SV.hj||{})[p]||((SV.jefes||{})[p]|0)>0;
 const lista=p=>L.map(([k,ic,t])=>{const n=pide(p,k),x=Math.min(n,v(p,k));return{k,ic,t,v:x,n,ok:x>=n}});
 const pct=p=>obj("m1R")[p]?100:cayo(p)?HIST+CADA*lista(p).filter(m=>m.ok).length:0;
 /* paga lo que se completó. Se llama al sumar y al terminar la carrera */
 const premio=p=>{const q=E();return{c:+((q.monedas||[])[p])||0,f:+((q.fosiles||[])[p])||0}};
 function revisa(p){if(!cayo(p))return;const P=obj("m1P"),y=P[p]=P[p]||{},R=obj("m1R"),g=premio(p);let hay=false;
  for(const m of lista(p))if(m.ok&&!y[m.k]){y[m.k]=1;hay=true;SV.coins=(SV.coins|0)+g.c;try{window.drFosDa&&window.drFosDa(g.f)}catch(e){}
   if(state==="play")toast(m.ic+" ¡Misión completa! "+window.drWN[p]+" al "+pct(p)+" % · +"+g.c+" monedas y +"+g.f+" 🦴",3);try{beep(1320,.2)}catch(e){}}
  if(!R[p]&&pct(p)>=100){R[p]=1;hay=true;const r=window.drRopa&&window.drRopa.de("w"+p);(window.drCola=window.drCola||[]).push({k:"ropa",p,id:"w"+p,t:"¡Mundo al 100 %!",s:r?r.n:window.drWN[p],l:"Completaste <b>"+window.drWN[p]+"</b>. Esta prenda no se vende: solo la tiene quien lo logra."})}
  if(hay)save()}
 const cuenta=()=>state==="play"&&window.drCarreraSolo()&&!document.body.classList.contains("drTutOn");
 /* suma n a la misión k del mundo en que se corre */
 window.drM100=Object.assign((k,n)=>{if(!cuenta())return;if(k==="n"&&window.drReac)window.drReac.mini();const p=POS(),o=de(p),a=+o[k]||0;o[k]=a+(n||1);if(cayo(p)&&a<pide(p,k)&&o[k]>=pide(p,k))revisa(p)},
  {ver:p=>({p,pct:pct(p),abierto:cayo(p),prenda:!!obj("m1R")[p],premio:premio(p),lista:lista(p)}),pct,cayo,revisa,pon:(p,o)=>{Object.assign(de(p),o);save()}});
 /* frutas: el ×2 también las duplica */
 const _c=collect;collect=function(o){const f=!!o&&o.on&&o.k==="food",r=_c.apply(this,arguments);if(f&&!o.on)window.drM100("f",x2>0?2:1);return r};
 /* al caer o salir de la carrera se guarda y se paga. La lista de «próximas metas» suma la misión que está más cerca */
 const fin=()=>{try{if(window.drCarreraSolo()){revisa(POS());save()}}catch(e){console.warn("mundo100",e)}};
 const _d=die;die=function(){fin();return _d.apply(this,arguments)};const _e=endRun;endRun=function(){fin();return _e.apply(this,arguments)};
 const _m=window.drMetas;window.drMetas=p=>{const o=_m(p);if(cayo(p)&&!obj("m1R")[p]){const c=lista(p).filter(m=>!m.ok).sort((a,b)=>b.v/b.n-a.v/a.n)[0];if(c)o.unshift({k:"m100",ic:c.ic,t:c.t+" · mundo al "+pct(p)+" %",s:"Misión de "+window.drWN[p],v:c.v,n:c.n})}return o};
 /* partidas anteriores: si el guardián ya cayó varias veces, se paga al abrir */
 setTimeout(()=>{for(let p=0;p<5;p++)try{revisa(p)}catch(e){}},3000);
})();
