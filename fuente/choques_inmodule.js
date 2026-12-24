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
 const nombre=o=>{const p=window.drPos|0,k=tipo(o);return QUE[k]?NOM[p][QUE[k][0]]+"|"+QUE[k][1]:k==="anky"?"el fósil de "+FOS[p]+"|cambia de carril":k==="crater"?"un cráter|salta o cambia de carril":"un obstáculo|cambia de carril"};
 const seVe=o=>{if(!o.visible)return false;const h=(o.isMesh||o.isSprite)&&o.material?1:0;return !!h||o.children.some(seVe)};
 const D=window.drChoques={ultimo:"",ignorados:0};

 /* cartel del golpe. 24-dic (pedido del dueño): cinta chica arriba a la izquierda, pegada bajo el marcador, sobre el cielo;
    antes era un cartel grande a media pantalla que tapaba la pista. Usa el lugar de la meta (#drMeta), que se esconde mientras dura. */
 const css=document.createElement("style");css.textContent="#drPorque{position:fixed;left:10px;top:calc(env(safe-area-inset-top,0px) + var(--hudH,29vw) + 8px);z-index:57;width:max-content;max-width:min(calc(100vw - 102px),420px);box-sizing:border-box;padding:4px 12px 4px 8px;border-radius:13px;box-shadow:0 0 0 2px #e8b04a,0 3px 8px #0006;background:#4a1d0ae0;color:#fff3d0;font:700 13px/1.2 DRBaloo,'Trebuchet MS',sans-serif;text-align:left;text-shadow:0 1px 1px #1d0a02;display:flex;align-items:center;gap:7px;pointer-events:none;opacity:0;transition:opacity .2s}#drPorque.on{opacity:1}#drPorque em{font-style:normal;font-size:19px;line-height:1}#drPorque b{color:#ffd84b}#drPorque small{display:block;font-size:13px}body.drJefe #drPorque{margin-top:38px}body.drPqOn #drMeta{opacity:0!important}body.drPqOn #drPod{margin-top:54px}body.drPqOn.drJefe #drPod{margin-top:92px}";document.head.appendChild(css);
 const el=document.createElement("div");el.id="drPorque";document.body.appendChild(el);let tm=0;
 function cartel(q,t){const[a,b]=q.split("|");D.ultimo=a;el.innerHTML="<em>💥</em><div>Chocaste con <b></b>"+(b?"<small>Para la próxima: "+b+"</small>":"")+"</div>";el.querySelector("b").textContent=a;ve(true);clearTimeout(tm);tm=setTimeout(()=>ve(false),t)}
 const ve=v=>{el.classList.toggle("on",v);document.body.classList.toggle("drPqOn",v)};

 const _h=hurt;hurt=function(o,q){if(o&&o.m&&!seVe(o.m)){o.gol=1;D.ignorados++;return}
  const L=lives,s0=state;_h(o);if(!solo()||(lives>=L&&state===s0))return;
  const fin=state!=="play";try{cartel(o?nombre(o):q||"un peligro",fin?3200:1700)}catch(e){}
  /* al atraparte, lo que está encima de Alan también se corre para que se vea la escena y con qué chocaste */
  if(fin)for(const x of all)if(x.on&&!x.gol&&(x.y1>0||(x.k&&x.k[0]==="h"))&&Math.abs(x.x-px)<1.6&&Math.abs(x.z)<3.2){x.gol=1;x.gt=0}};
 /* cuánto se corre hacia un lado el obstáculo golpeado (el arco no: pasa por encima; en la escena final queda detrás del T-Rex) */
 window.drEmpuja=function(o,dt){o.gt=(o.gt||0)+dt;const fin=state==="catch"||state==="over",k=Math.min(1,o.gt/.22),e=1-(1-k)*(1-k);
  if(o.y0>0){if(fin)o.z+=(6-o.z)*Math.min(1,dt*7);return 0}
  if(!o.gs)o.gs=Math.abs(o.baseX)<.1?(o.z*1e3&1?1:-1):-Math.sign(o.baseX);return o.gs*(fin?3.3:1.9)*e};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();ve(false)};
})();
