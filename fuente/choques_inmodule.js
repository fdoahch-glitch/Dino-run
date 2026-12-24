/* ===== CHOQUES CLAROS Y JUSTOS (23-dic) — dentro del módulo del juego, DESPUÉS de los demás (envuelve a hurt al final) =====
   Pedido del dueño: "choca sin que haya ningún obstáculo". Causas y reglas:
   1) El obstáculo se borraba en el mismo instante del golpe: ahora se queda a la vista, empujado a un lado (drEmpuja; o.gol = ya golpeó).
   2) Cada golpe dice con qué chocaste y cómo se esquiva. hurt(objeto) o hurt(null,"nombre|consejo").
   3) Nada que no se esté dibujando puede golpear (seVe): si un modelo no cargó, se atraviesa.
   Pruebas: drChoques.ultimo (motivo del último golpe), drChoques.ignorados (golpes de cosas invisibles que se anularon). */
(()=>{const solo=()=>{try{return window.drCarreraSolo()}catch(e){return true}};
 const NOM=[["unas columnas de basalto","una bomba volcánica","un hornito","un arco de lava"],["un cardón seco","un cardón en flor","un hongo de arenisca","un arco de arenisca"],
  ["un tronco de araucaria","una piña de araucaria","una cícada","una rama de araucaria"],["un tronco varado","unos cantos apilados","un amonite","un arco de cristales de agua"],
  ["un tronco petrificado","unas lajas","un monolito","un dolmen de piedra"]],
  FOS=["Arackar","Atacamatitán","Chilesaurus","Gonkoken","Stegouros"],
  QUE={log:[0,"salta"],boulder:[1,"salta o cambia de carril"],stump:[2,"cambia de carril"],vine:[3,"agáchate"]};
 const tipo=o=>{for(const k in pools)if(pools[k].includes(o))return k;return""};
 const nombre=o=>{const p=window.drPos|0,k=tipo(o);return QUE[k]?NOM[p][QUE[k][0]]+"|"+QUE[k][1]:k==="anky"?"el esqueleto fósil de "+FOS[p]+"|cambia de carril":k==="crater"?"un cráter|salta o cambia de carril":"un obstáculo|cambia de carril"};
 const seVe=o=>{if(!o.visible)return false;const h=(o.isMesh||o.isSprite)&&o.material?1:0;return !!h||o.children.some(seVe)};
 const D=window.drChoques={ultimo:"",ignorados:0};

 /* cartel del golpe */
 const css=document.createElement("style");css.textContent="#drPorque{position:fixed;left:50%;top:35.5%;z-index:57;transform:translate(-50%,0);width:max-content;max-width:90vw;box-sizing:border-box;padding:9px 18px;border-radius:18px;border:3px solid #e8b04a;background:#4a1d0aee;color:#fff3d0;font:700 16px/1.25 'Baloo 2','Trebuchet MS',sans-serif;text-align:center;text-shadow:0 2px 0 #1d0a02;pointer-events:none;opacity:0;transition:opacity .2s}#drPorque.on{opacity:1}#drPorque b{color:#ffd84b}";document.head.appendChild(css);
 const el=document.createElement("div");el.id="drPorque";document.body.appendChild(el);let tm=0;
 function cartel(q,t){const[a,b]=q.split("|");D.ultimo=a;el.innerHTML="💥 Chocaste con <b></b>"+(b?"<br>Para la próxima: "+b:"");el.querySelector("b").textContent=a;el.classList.add("on");clearTimeout(tm);tm=setTimeout(()=>el.classList.remove("on"),t)}

 const _h=hurt;hurt=function(o,q){if(o&&o.m&&!seVe(o.m)){o.gol=1;D.ignorados++;return}
  const L=lives,s0=state;_h(o);if(!solo()||(lives>=L&&state===s0))return;
  const fin=state!=="play";try{cartel(o?nombre(o):q||"un peligro",fin?3200:1700)}catch(e){}
  /* al atraparte, lo que está encima de Alan también se corre para que se vea la escena y con qué chocaste */
  if(fin)for(const x of all)if(x.on&&!x.gol&&(x.y1>0||(x.k&&x.k[0]==="h"))&&Math.abs(x.x-px)<1.6&&Math.abs(x.z)<3.2){x.gol=1;x.gt=0}};
 /* cuánto se corre hacia un lado el obstáculo golpeado (el arco no: pasa por encima; en la escena final queda detrás del T-Rex) */
 window.drEmpuja=function(o,dt){o.gt=(o.gt||0)+dt;const fin=state==="catch"||state==="over",k=Math.min(1,o.gt/.22),e=1-(1-k)*(1-k);
  if(o.y0>0){if(fin)o.z+=(6-o.z)*Math.min(1,dt*7);return 0}
  if(!o.gs)o.gs=Math.abs(o.baseX)<.1?(o.z*1e3&1?1:-1):-Math.sign(o.baseX);return o.gs*(fin?3.3:1.9)*e};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();el.classList.remove("on")};
})();
