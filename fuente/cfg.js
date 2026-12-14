/* ===== CONFIGURACIÓN GLOBAL DEL JUEGO (DR_CFG) =====
   Valores por defecto. Lo que se cambia en el ⚙ o en el Editor se guarda encima (localStorage "drCfgUser")
   y sale completo en el archivo de "Guardar ajustes". Al empaquetar, ese archivo reemplaza estos valores. */
(function(){
const D={
 version:1,
 economia:{
  dinoHuevos:[0,150,500,1200,2500,4000,99999],      /* Alan, Atacama, Arackar, Stegouros, Chilesaurus, Gonkoken, Brachiosaurus */
  mundoPuntaje:[2500,5000,8000,12000,16000],         /* puntaje para abrir el mundo siguiente */
  powerUp:0.06, huevoDorado:0.04, reliquia:0.015, vidasMax:4, piezaPista:0.012,
  mulMonedas:{easy:1,medium:1.25,hard:1.5,extreme:2},
  mulPuntaje:{easy:1,medium:1.25,hard:1.5,extreme:2},
  revivir:[100,200,400],
  aspectosOro:[0,15,30,50,80,120],                  /* precio en huevos dorados: Original, Ámbar, Glaciar, Volcán, Noche, Dorado */
  mejoras:{costos:[300,800,1800,3500,6000],pasos:{iman:.2,x2:.2,salto:.2,suerte:.1,escudo:1},max:{escudo:3}},
  jefeMetros:[1200,1400,1600,1800,2000],jefePremio:{monedas:150,oro:1,primeraMonedas:400,primeraOro:3},
  retos:{monedas:200,oro:3,bonoOro:5},preguntaMonedas:100,
  premios:{bitacora:{monedas:1000,oro:10},piezas:{monedas:2000,oro:20},fichas:{monedas:1500,oro:15}}
 },
 tienda:{
  a1:{precio:800},a2:{precio:1000},a3:{precio:1200},a4:{precio:1400},a5:{precio:1600},
  m1:{precio:500,mundo:0},m2:{precio:650,mundo:0},m4:{precio:750,mundo:0},m3:{precio:900,mundo:0},
  m5:{precio:1500,mundo:1,texto:"+1 huevo dorado por carrera"},
  m7:{precio:1700,mundo:1},m8:{precio:1900,mundo:1},
  m6:{precio:2200,mundo:2,texto:"Escudo que se recarga cada 25 s"},
  m9:{precio:2500,mundo:2},

  m10:{precio:3800,mundo:3},

  m11:{precio:6500,mundo:4},m12:{precio:8000,mundo:4}
 },
 grafica:{auto:true},
 visual:{},
 editor:{}
};
function merge(a,b){if(!b||typeof b!=="object")return a;for(const k in b){const v=b[k];if(v&&typeof v==="object"&&!Array.isArray(v)&&a[k]&&typeof a[k]==="object"&&!Array.isArray(a[k]))merge(a[k],v);else a[k]=v}return a}
const C=JSON.parse(JSON.stringify(D));
/* 1) configuración empaquetada (archivo subido y aplicado al construir) */
if(window.DR_CFG_PACK)merge(C,window.DR_CFG_PACK);
/* 1b) cambios del editor de Windows (www/cambios_editor.js, subido a GitHub) */
const EP=window.DR_EDITOR_PACK;if(EP&&EP.cambios)merge(C,JSON.parse(JSON.stringify(EP.cambios)));
/* 2) cambios locales hechos en el ⚙ o el Editor */
let U={};try{U=JSON.parse(localStorage.getItem("drCfgUser")||"{}")||{}}catch(e){}
merge(C,U);
/* lo del editor que está en los cambios locales manda entero (así un "quitar" también vale) */
if(U.editor&&typeof U.editor==="object")for(const k in U.editor)C.editor[k]=JSON.parse(JSON.stringify(U.editor[k]));
window.DR_CFG=C;window.DR_CFG_DEF=D;window.drCfgMerge=merge;
window.drCfgSet=function(path,val){/* path "economia.powerUp" */const ks=path.split(".");let o=U;for(let i=0;i<ks.length-1;i++){o[ks[i]]=o[ks[i]]&&typeof o[ks[i]]==="object"?o[ks[i]]:{};o=o[ks[i]]}o[ks[ks.length-1]]=val;
 let c=C;for(let i=0;i<ks.length-1;i++){c[ks[i]]=c[ks[i]]||{};c=c[ks[i]]}c[ks[ks.length-1]]=val;try{localStorage.setItem("drCfgUser",JSON.stringify(U))}catch(e){}};
window.drCfgUser=()=>U;
window.drCfgReset=function(){U={};try{localStorage.removeItem("drCfgUser")}catch(e){}};
})();
/* ===== Ajustes empaquetados: se copian una vez al navegador del jugador ===== */
(function(){try{const P=window.DR_LS_PACK;if(!P||!P.id)return;if(localStorage.getItem("drPackVer")===P.id)return;
 for(const k in P.claves){const v=P.claves[k];localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v))}
 localStorage.setItem("drPackVer",P.id)}catch(e){}})();
(function(){try{const P=window.DR_EDITOR_PACK;if(!P||!P.id||!P.claves)return;if(localStorage.getItem("drEdPackVer")===P.id)return;
 for(const k in P.claves){const v=P.claves[k];localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v))}
 localStorage.setItem("drEdPackVer",P.id)}catch(e){}})();
/* (detección de tarjeta gráfica de PC quitada: el juego es solo para móvil) */
try{if(localStorage.getItem("drQualAuto")==="1"){localStorage.removeItem("drQual");localStorage.removeItem("drQualAuto")}}catch(e){}
/* ===== Archivos del editor (imágenes y GLB) en IndexedDB ===== */
(function(){const cache={},PK=Object.assign({},window.DR_ASSETS_PACK||{},(window.DR_EDITOR_PACK&&window.DR_EDITOR_PACK.assets)||{});for(const k in PK)cache[k]=PK[k];
 let db=null;const open=()=>new Promise(res=>{try{const r=indexedDB.open("drEditor",1);r.onupgradeneeded=()=>r.result.createObjectStore("a");r.onsuccess=()=>{db=r.result;res(db)};r.onerror=()=>res(null)}catch(e){res(null)}});
 const ready=open().then(d=>new Promise(res=>{if(!d)return res();try{const tx=d.transaction("a","readonly"),st=tx.objectStore("a"),rq=st.openCursor();rq.onsuccess=()=>{const c=rq.result;if(c){cache[c.key]=c.value;c.continue()}else res()};rq.onerror=()=>res()}catch(e){res()}}));
 window.drEdAssets={cache,ready,get:id=>cache[id]?cache[id].data:null,info:id=>cache[id]||null,
  put(id,obj){cache[id]=obj;return ready.then(()=>new Promise(res=>{if(!db)return res();try{const tx=db.transaction("a","readwrite");tx.objectStore("a").put(obj,id);tx.oncomplete=tx.onerror=()=>res()}catch(e){res()}}))},
  del(id){delete cache[id];if(db)try{db.transaction("a","readwrite").objectStore("a").delete(id)}catch(e){}},
  all:()=>cache};
})();
