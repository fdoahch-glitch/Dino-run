
/* ================= EDITOR VISUAL (sin código) =================
   Pantallas (imagen PC / celular, botones), Mundos (GLB de objetos), Tienda, Dinos y mascotas.
   Todo se guarda en DR_CFG.editor + archivos en IndexedDB, y sale en "Guardar ajustes". */
(function(){
const AS=()=>window.drEdAssets;
const E=()=>{const c=window.DR_CFG;c.editor=c.editor||{};return c.editor};
const setE=(p,v)=>window.drCfgSet("editor."+p,v);
const isPC=()=>innerWidth>=900&&innerWidth/innerHeight>=1.2;
const VAR=()=>isPC()?"pc":"movil";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=p=>p+"_"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function readFile(f,asText){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;asText?r.readAsText(f):r.readAsDataURL(f)})}
function pick(accept){if(window.__edDrop){const f=window.__edDrop;window.__edDrop=null;return Promise.resolve(f)}return new Promise(res=>{const i=document.createElement("input");i.type="file";i.accept=accept;i.style.display="none";document.body.appendChild(i);i.onchange=()=>{res(i.files[0]||null);i.remove()};i.click()})}
async function uploadAsset(accept,tipo){const f=await pick(accept);if(!f)return null;const data=await readFile(f);const id=uid(tipo);AS().put(id,{tipo,nombre:f.name,data});return id}
const b64of=d=>String(d||"").replace(/^data:[^,]*,/,"");

/* ---------- PANTALLAS ---------- */
const SCR=[
 {k:"inicio",n:"Inicio (portada)",sel:"#drStage"},
 {k:"mundos",n:"Elegir mundo",sel:"#wStage"},
 {k:"dificultad",n:"Elegir dificultad",sel:"#aDiff .aStage"},
 {k:"pausa",n:"Pausa",sel:"#pStage"},
 {k:"perfil",n:"Mi perfil",sel:"#aPerfil .aStage"},
 {k:"coleccion",n:"Colección",sel:"#aColeccion .aStage"},
 {k:"mascotas",n:"Mascotas",sel:"#aMascotas .aStage"},
 {k:"accesorios",n:"Accesorios",sel:"#aAccesorios .aStage"},
 {k:"piezas",n:"Piezas especiales",sel:"#aPiezas .aStage"},
 {k:"bitacora",n:"Bitácora",sel:"#aBitacora .aStage"},
 {k:"record",n:"Nuevo récord",sel:"#aRecord .aStage"},
 {k:"derrota",n:"Derrota",sel:"#aDefeat .aStage"},
 {k:"ficha",n:"Ficha desbloqueada",sel:"#aFicha .aStage"},
 {k:"competir",n:"Competir",sel:"#drCompArt"},
 {k:"local",n:"Competir en local",sel:"#drHostArt"},
 {k:"hud",n:"Barra de juego (HUD)",sel:"#drHud2"},
 {k:"carga",n:"Logo de carga",sel:"#drLoading .drLoadLogo"}];
function parts(st){const img=[...st.children].find(c=>c.tagName==="IMG");const kids=[...st.children].filter(c=>c!==img&&c.nodeType===1&&!/^(STYLE|SCRIPT|CANVAS)$/.test(c.tagName));return{img,kids}}
function hk(e,i){return e.dataset.h||e.dataset.difficulty||e.dataset.a||e.dataset.p||e.id||((String(e.className||"").split(/\s+/).find(c=>/^dr-/.test(c)))||"el")+"_"+i}
function hl(e,i){const im=e.tagName==="IMG"?e:null;const t=(e.getAttribute("aria-label")||e.title||(im?im.alt:"")||e.textContent||"").trim().replace(/\s+/g," ").slice(0,22);if(t)return t;const k=hk(e,i);if(!/_\d+$/.test(k))return k;return (im||e.querySelector("img")?"Imagen ":"Elemento ")+(i+1)}
const PROPS=["left","top","width","height"];
function applyScreen(S,none){const st=document.querySelector(S.sel);if(!st)return;const {img,kids}=parts(st);const v=none?{}:(((E().pantallas||{})[S.k]||{})[VAR()]||{});
 if(img){if(img.dataset.edOrig===undefined)img.dataset.edOrig=img.getAttribute("src")||"";const want=v.img&&AS().get(v.img);
  if(want){if(img.getAttribute("src")!==want)img.setAttribute("src",want);if(v.ar){st.style.setProperty("aspect-ratio",String(v.ar),"important");st.style.setProperty("width","min(100vw,calc(100dvh*"+v.ar+"))","important");st.style.setProperty("height","auto","important");st.style.setProperty("max-width","none","important");img.style.setProperty("object-fit","fill","important");img.style.setProperty("width","100%","important");img.style.setProperty("height","100%","important")}st.dataset.edImg="1"}
  else if(st.dataset.edImg){img.setAttribute("src",img.dataset.edOrig);["aspect-ratio","width","height","max-width"].forEach(p=>st.style.removeProperty(p));["object-fit","width","height"].forEach(p=>img.style.removeProperty(p));delete st.dataset.edImg}}
 kids.forEach((e,i)=>{const key=hk(e,i),r=(v.hots||{})[key],bi=(v.btn||{})[key],bd=bi&&AS().get(bi);try{applyTxt(e,(v.txt||{})[key])}catch(_){}
  if(r){PROPS.forEach((p,j)=>e.style.setProperty(p,r[j]+"%","important"));e.style.setProperty("right","auto","important");e.style.setProperty("bottom","auto","important");e.style.setProperty("position","absolute","important");e.dataset.edHot="1"}
  else if(e.dataset.edHot){PROPS.concat(["right","bottom","position"]).forEach(p=>e.style.removeProperty(p));delete e.dataset.edHot}
  if(bd){e.style.setProperty("background","url("+bd+") center/100% 100% no-repeat","important");e.dataset.edBtn="1"}else if(e.dataset.edBtn){e.style.removeProperty("background");delete e.dataset.edBtn}})}
const TXO=new WeakMap;
function txtNode(e){const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(n.nodeValue.trim())return n;return null}
function applyTxt(e,t){const n=txtNode(e);if(t!=null){if(!n)return;if(!TXO.has(e))TXO.set(e,{n,v:n.nodeValue});if(n.nodeValue!==t)n.nodeValue=t;e.dataset.edTxt="1"}else if(e.dataset.edTxt){const o=TXO.get(e);if(o&&o.n.isConnected)o.n.nodeValue=o.v;TXO.delete(e);delete e.dataset.edTxt}}
function applyScreens(){SCR.forEach(S=>{try{applyScreen(S)}catch(e){}})}
/* medir posiciones (en %) aunque la pantalla esté oculta */
function measure(S){const st=document.querySelector(S.sel);if(!st)return null;applyScreen(S,true);const undo=[];let p=st;
 while(p&&p!==document.body){const cs=getComputedStyle(p);if(p.hidden){p.hidden=false;undo.push(()=>p.hidden=true)}if(cs.display==="none"){const q=p,o=q.style.getPropertyValue("display"),pr=q.style.getPropertyPriority("display");q.style.setProperty("display",q.classList.contains("aScr")?"flex":"block","important");undo.push(()=>{q.style.removeProperty("display");if(o)q.style.setProperty("display",o,pr)})}if(cs.visibility==="hidden"){const q=p,o=q.style.visibility;q.style.visibility="visible";undo.push(()=>q.style.visibility=o)}p=p.parentElement}
 const R=st.getBoundingClientRect(),{img,kids}=parts(st);
 const out={src:img?(img.dataset.edOrig||img.getAttribute("src")):"",ar:R.width&&R.height?R.width/R.height:(img&&img.naturalWidth?img.naturalWidth/img.naturalHeight:.6667),items:kids.map((e,i)=>{const r=e.getBoundingClientRect(),tn=txtNode(e);return{key:hk(e,i),lab:hl(e,i),hasTxt:!!tn,t0:tn?tn.nodeValue.trim():"",txt:/(^|\s)aT(\s|$)/.test(e.className),r:R.width?[(r.left-R.left)/R.width*100,(r.top-R.top)/R.height*100,r.width/R.width*100,r.height/R.height*100].map(x=>Math.round(x*100)/100):[0,0,10,10]}}).filter(it=>it.r[2]>0.3&&it.r[3]>0.3)};
 undo.reverse().forEach(f=>f());applyScreen(S);return out}

/* ---------- MUNDOS: objetos de la pista y del escenario ---------- */
const TRACK={log:"Tronco (obstáculo)",boulder:"Roca (obstáculo)",vine:"Enredadera",stump:"Tocón",anky:"Esqueleto fósil",raptor:"Raptor",meteor:"Meteorito",crater:"Cráter",egg:"Huevo",gegg:"Huevo dorado",xegg:"Huevo podrido",coin:"Moneda",food:"Comida",fossil:"Fósil",relic:"Reliquia (+1 vida)",magnet:"Imán",shield:"Escudo",x2:"Puntos ×2",dj:"Doble salto",pieza:"Piedra especial"};
const SCEN={pino:"Pino",arbol:"Árbol",seco:"Árbol seco",arbusto1:"Arbusto 1",arbusto2:"Arbusto 2",tronco:"Tronco caído",tocon:"Tocón",tronco_sap:"Tronco con savia",roca1:"Roca 1",roca2:"Roca 2",roca3:"Roca 3",roca4:"Roca 4",Plant_1:"Planta 1",Plant_3:"Planta 3",Plant_4:"Planta 4"};
const glbCache={};
function parseGLB(id){if(glbCache[id])return glbCache[id];const d=AS().get(id),GL=window.GLTFLoaderLocal;if(!d||!GL)return Promise.reject(new Error("sin archivo"));
 glbCache[id]=new Promise((res,rej)=>{try{const bin=Uint8Array.from(atob(b64of(d)),c=>c.charCodeAt(0)).buffer;new GL().parse(bin,"",res,rej)}catch(e){rej(e)}});return glbCache[id]}
const mixers=new Set();
function cloneScene(gl){const SU=window.DRADD&&window.DRADD.SkeletonUtils;let s=null;try{s=SU?SU.clone(gl.scene):gl.scene.clone(true)}catch(e){s=gl.scene.clone(true)}return s}
function fitTo(obj,refBox,T,scale){obj.updateMatrixWorld(true);const b=new T.Box3().setFromObject(obj),sz=b.getSize(new T.Vector3()),rs=refBox.getSize(new T.Vector3());
 const k=(Math.max(rs.x,rs.y,rs.z)/Math.max(.001,sz.x,sz.y,sz.z))*(scale||1);obj.scale.multiplyScalar(k);obj.updateMatrixWorld(true);
 const b2=new T.Box3().setFromObject(obj),c2=b2.getCenter(new T.Vector3()),rc=refBox.getCenter(new T.Vector3());obj.position.x+=rc.x-c2.x;obj.position.z+=rc.z-c2.z;obj.position.y+=refBox.min.y-b2.min.y}
function wantTrack(k,W){const m=E().mundos||{};return ((m[W]||{}).pista||{})[k]||((m.todos||{}).pista||{})[k]||null}
async function applyTrack(){const G=window.drGet&&window.drGet();if(!G||!G.pools)return;const T=G.T,W=G.WIN|0;
 for(const k in G.pools){const want=wantTrack(k,W),key=want?want.glb+"|"+(want.esc||1):"";
  for(const o of G.pools[k]){if((o._edKey||"")===key)continue;
   if(!o._edOrig){o._edOrig=o.m;const s0=o.m.scale.clone();o.m.scale.set(1,1,1);o.m.updateMatrixWorld(true);o._edBox=new T.Box3().setFromObject(o.m);o._edBox.translate(o.m.position.clone().negate());o.m.scale.copy(s0)}
   let nm=o._edOrig;
   if(want){try{const gl=await parseGLB(want.glb);const s=cloneScene(gl);s.traverse(x=>{if(x.isMesh){x.castShadow=true;x.frustumCulled=false;x.userData.drShadowCaster=true}});
     const inner=new T.Group;inner.add(s);fitTo(s,o._edBox,T,want.esc);nm=new T.Group;nm.add(inner);nm.userData=Object.assign({},o._edOrig.userData);
     if(gl.animations&&gl.animations.length){const mx=new T.AnimationMixer(s);mx.clipAction(gl.animations[0]).play();mixers.add(mx);nm.userData.edMix=mx}}catch(e){console.warn("GLB pista",k,e);nm=o._edOrig}}
   if(o.m!==nm){const old=o.m;if(old.userData.edMix)mixers.delete(old.userData.edMix);nm.visible=old.visible;nm.position.copy(old.position);nm.rotation.copy(old.rotation);nm.scale.copy(old.scale);if(old.parent){old.parent.add(nm);old.parent.remove(old)}else G.sc.add(nm);o.m=nm}
   o._edKey=key}}}
function scenMeshes(W){const G=window.drGet&&window.drGet();const out=[];if(!G)return out;G.sc.traverse(o=>{if(o.isInstancedMesh&&o.userData.drNm&&(W==null||o.userData.drW==W))out.push(o)});return out}
function wantScen(nm,W){const m=E().mundos||{};return ((m[W]||{}).escenario||{})[nm]||((m.todos||{}).escenario||{})[nm]||null}
async function applyScenery(){const G=window.drGet&&window.drGet();if(!G)return;const T=G.T;
 for(const m of scenMeshes(null)){const nm=m.userData.drNm,W=m.userData.drW,want=wantScen(nm,W),key=want?want.glb+"|"+(want.esc||1):"";if((m.userData.edKey||"")===key)continue;
  if(!m.userData.edOrig){m.userData.edOrig={g:m.geometry,mat:m.material}}
  if(want){try{const gl=await parseGLB(want.glb);let best=null,bv=-1;gl.scene.updateMatrixWorld(true);gl.scene.traverse(x=>{if(x.isMesh&&x.geometry&&x.geometry.attributes.position){const n=x.geometry.attributes.position.count;if(n>bv){bv=n;best=x}}});if(!best)throw new Error("GLB sin malla");
    const g=best.geometry.clone();g.applyMatrix4(best.matrixWorld);["color","skinIndex","skinWeight"].forEach(a=>g.deleteAttribute&&g.deleteAttribute(a));
    const og=m.userData.edOrig.g;og.computeBoundingBox();g.computeBoundingBox();const rb=og.boundingBox,nb=g.boundingBox,rs=rb.getSize(new T.Vector3()),ns=nb.getSize(new T.Vector3());
    const k=(rs.y/Math.max(.001,ns.y))*(want.esc||1);g.translate(-(nb.min.x+nb.max.x)/2,-nb.min.y,-(nb.min.z+nb.max.z)/2);g.scale(k,k,k);g.translate((rb.min.x+rb.max.x)/2,rb.min.y,(rb.min.z+rb.max.z)/2);if(!g.attributes.normal)g.computeVertexNormals();
    const mt=(Array.isArray(best.material)?best.material[0]:best.material).clone();mt.vertexColors=false;m.geometry=g;m.material=mt;if(m.userData.edFar){}}catch(e){console.warn("GLB escenario",nm,e)}}
  else{m.geometry=m.userData.edOrig.g;m.material=m.userData.edOrig.mat}
  m.userData.edKey=key}}
let lastW=-1;setInterval(()=>{const G=window.drGet&&window.drGet();if(!G)return;if(G.WIN!==lastW){lastW=G.WIN;applyTrack();applyScenery()}},700);
let lt=performance.now();(function tick(){const t=performance.now(),dt=Math.min(.1,(t-lt)/1000);lt=t;mixers.forEach(m=>{try{m.update(dt)}catch(e){}});requestAnimationFrame(tick)})();

/* ---------- TIENDA: imágenes propias ---------- */
window.drEdShopImg=id=>{const a=(E().tiendaImg||{})[id];return a?AS().get(a):null};
function applyShopTiles(){const m=E().tiendaImg||{};document.querySelectorAll(".drT[data-id]").forEach(t=>{const d=m[t.dataset.id]&&AS().get(m[t.dataset.id]);if(d){t.style.setProperty("background-image","url("+d+")","important");t.style.setProperty("background-size","cover","important");t.dataset.edImg="1"}else if(t.dataset.edImg){t.style.removeProperty("background-image");t.style.removeProperty("background-size");delete t.dataset.edImg}})}

/* ---------- DINOS Y MASCOTAS ---------- */
function applyModels(){const d=E().dinos||{};for(const i in d){const id=d[i]&&d[i].glb;if(id&&AS().get(id)&&window.drDinoGLB)window.drDinoGLB(+i,b64of(AS().get(id)))}
 const p=E().mascotas3d||{};for(const id in p){const a=p[id];if(a&&AS().get(a)&&window.drPetGLB)window.drPetGLB(id,b64of(AS().get(a)))}}

/* aplicar todo al arrancar y periódicamente (pantallas que se crean tarde) */
let started=false;AS().ready.then(()=>{started=true;applyScreens();applyShopTiles();setTimeout(applyModels,1500)});
setInterval(()=>{if(started&&!(window.drRunning&&window.drRunning())){applyScreens();applyShopTiles()}},1500);addEventListener("resize",()=>started&&applyScreens());

/* ---------- INTERFAZ (solo en el editor: archivo del editor o programa de Windows) ---------- */
if(!window.DR_EDITOR)return;
const css=document.createElement("style");css.textContent=`
#drEdBtn{position:fixed;right:12px;top:calc(env(safe-area-inset-top,0px) + 116px);z-index:30;width:44px;height:44px;border:2px solid #fff5;border-radius:50%;background:#7a3a12ef;color:#fffbe6;font-size:21px;display:none;align-items:center;justify-content:center;box-shadow:0 3px 12px #0007;cursor:pointer;touch-action:manipulation}
body.drHomeOn #drEdBtn{display:flex}body.drReal #drEdBtn{display:none!important}
#drEdx{position:fixed;inset:0;z-index:2147483400;display:none;flex-direction:column;background:#f4e6c6;color:#3a220e;font:600 14px/1.35 system-ui,sans-serif}#drEdx.on{display:flex}
#drEdx *{box-sizing:border-box}#drEdx header{display:flex;align-items:center;gap:8px;padding:8px 10px;padding-top:calc(env(safe-area-inset-top,0px) + 8px);background:linear-gradient(#8a4a1e,#54230d);color:#ffe9b0}
#drEdx header h2{margin:0;flex:1;font:900 18px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#drEdx nav{display:flex;gap:4px;overflow-x:auto;padding:6px 8px;background:#e7cf9c;border-bottom:2px solid #c9a46a}
#drEdx nav button{flex:none;border:2px solid #7a4a1e;border-radius:12px;padding:7px 12px;font:800 14px system-ui;background:#fff3d6;color:#54230d;cursor:pointer}#drEdx nav button.on{background:#4f9a14;color:#fff;border-color:#2f5e0a}
#drEdx main{flex:1;min-height:0;overflow:auto;padding:10px;-webkit-overflow-scrolling:touch}
#drEdx .x{border:0;border-radius:50%;width:38px;height:38px;font:900 20px system-ui;background:#ffd84b;color:#54230d;cursor:pointer}
#drEdx .b{border:0;border-radius:10px;padding:8px 11px;font:800 13px system-ui;color:#fff;background:#4f9a14;box-shadow:0 2px 0 #2f5e0a;cursor:pointer;white-space:nowrap}#drEdx .b.s{background:#8a6a4a;box-shadow:0 2px 0 #54391f}#drEdx .b.r{background:#a33b22;box-shadow:0 2px 0 #5e1f10}#drEdx .b.bl{background:#1d6fb0;box-shadow:0 2px 0 #17406a}
#drEdx .row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px;margin:0 0 6px;border-radius:12px;background:#fffaf0;border:2px solid #e0c592}
#drEdx .row .n{flex:1 1 150px;min-width:0;font-weight:800}#drEdx .row small{display:block;font-weight:600;color:#7a5a3a}
#drEdx h3{margin:12px 0 6px;font:900 16px system-ui;color:#6b3d12}#drEdx p.h{margin:0 0 8px;color:#6b4a2a}
#drEdx input[type=text],#drEdx input[type=number],#drEdx select{padding:6px 8px;border:2px solid #c9a46a;border-radius:8px;background:#fff;font:700 14px system-ui;min-width:0}
#drEdx .grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
#drEdx .th{width:46px;height:46px;border-radius:8px;background:#e9dcc0 center/cover no-repeat;flex:none;border:2px solid #c9a46a}
/* lienzo de pantallas */
#drEdx .scrw{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start}#drEdx .tools{flex:1 1 260px;display:flex;flex-direction:column;gap:6px}
#drEdx .cv{position:relative;flex:none;background:#222 center/100% 100% no-repeat;border:3px solid #54230d;border-radius:8px;touch-action:none;user-select:none;overflow:hidden}
#drEdx .hb{position:absolute;border:2px dashed #ffe45c;background:#ffe45c22;color:#fff;font:800 10px system-ui;text-shadow:0 1px 2px #000;display:flex;align-items:flex-start;justify-content:flex-start;padding:1px 3px;cursor:move;overflow:hidden;background-size:100% 100%;background-repeat:no-repeat}
#drEdx .hb.t{border-color:#7fd8ff;background-color:#7fd8ff22}#drEdx .hb.sel{border-style:solid;border-color:#ff5a3c;background-color:#ff5a3c33;z-index:3}
#drEdx .hb i{position:absolute;right:-2px;bottom:-2px;width:16px;height:16px;background:#ff5a3c;border:2px solid #fff;border-radius:3px;cursor:nwse-resize}
#drEdx .row.dz{outline:4px dashed #4f9a14;background:#eaffd6}#drEdx .seg{display:flex;gap:4px}#drEdx .seg button{flex:1}#drEdx .msg{min-height:18px;color:#24510c;font-weight:800}
`;document.head.appendChild(css);
const btn=document.createElement("button");btn.id="drEdBtn";btn.type="button";btn.title="Editor visual";btn.textContent="✏️";document.body.appendChild(btn);
const P=document.createElement("div");P.id="drEdx";P.innerHTML=`<header><h2>✏️ Editor de Dino Run</h2>${window.drPC?`<button class="b" data-g="pub">⬆ Guardar y subir a GitHub</button>`:""}${window.drGuardarAjustes?`<button class="b bl" data-g="save">💾 Guardar ajustes</button>`:""}<button class="x" data-g="close" aria-label="Cerrar">✕</button></header><nav></nav><main></main>`;document.body.appendChild(P);
for(const el of[btn,P])for(const ev of["pointerdown","pointerup","pointermove","pointercancel","touchstart","touchend","touchmove","keydown"])el.addEventListener(ev,e=>e.stopPropagation());
const TABS=[["pant","🖼 Pantallas"],["mund","🌎 Mundos"],["tien","🛒 Tienda"],["mods","🦖 Dinos y mascotas"],["eco","⚖️ Economía"]];let tab="pant";
const main=P.querySelector("main"),nav=P.querySelector("nav");
function drawNav(){nav.innerHTML=TABS.map(t=>`<button data-t="${t[0]}" class="${t[0]===tab?"on":""}">${t[1]}</button>`).join("")}
nav.addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(!b)return;tab=b.dataset.t;drawNav();render()});
btn.addEventListener("click",()=>{P.classList.add("on");drawNav();render()});
P.querySelector("header").addEventListener("click",e=>{const b=e.target.closest("[data-g]");if(!b)return;if(b.dataset.g==="close"){P.classList.remove("on");applyScreens()}else if(b.dataset.g==="pub")window.drPublicar&&window.drPublicar();else window.drGuardarAjustes&&window.drGuardarAjustes()});
main.addEventListener("dragover",e=>{e.preventDefault();const r=e.target.closest(".row");main.querySelectorAll(".row.dz").forEach(q=>q!==r&&q.classList.remove("dz"));if(r)r.classList.add("dz")});
main.addEventListener("dragleave",e=>{if(!main.contains(e.relatedTarget))main.querySelectorAll(".row.dz").forEach(q=>q.classList.remove("dz"))});
main.addEventListener("drop",e=>{e.preventDefault();main.querySelectorAll(".row.dz").forEach(q=>q.classList.remove("dz"));const f=e.dataTransfer.files[0],r=e.target.closest(".row");if(!f||!r)return;const glb=/\.glb$/i.test(f.name),img=/^image\//.test(f.type);
 const b=glb?r.querySelector("[data-up],[data-d],[data-p3]"):img?r.querySelector("[data-img],[data-b=bg],[data-b=bimg]"):null;
 if(!b){alert(glb?"Aquí no se puede poner un GLB: suéltalo sobre un objeto, un dinosaurio o una mascota.":img?"Aquí no se puede poner una imagen.":"Solo se aceptan imágenes y archivos .glb");return}window.__edDrop=f;b.click()});
function render(){({pant:rPant,mund:rMund,tien:rTien,mods:rMods,eco:rEco})[tab]()}

/* --- miniaturas: cada elemento muestra cómo se ve (3D renderizado o imagen) --- */
const THC={};let thR=null;
function thRenderer(T){if(!thR){thR=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});thR.setPixelRatio(1);thR.setSize(160,160,false);if("outputColorSpace"in thR&&T.SRGBColorSpace)thR.outputColorSpace=T.SRGBColorSpace}return thR}
function snap(T,obj,yaw){const R=thRenderer(T),sc=new T.Scene();sc.add(new T.HemisphereLight(0xffffff,0x6b5a3a,1.6));const dl=new T.DirectionalLight(0xffffff,1.8);dl.position.set(3,5,4);sc.add(dl);
 const root=new T.Group;root.add(obj);root.rotation.y=yaw==null?-.6:yaw;sc.add(root);root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root);if(b.isEmpty())return null;
 const c=b.getCenter(new T.Vector3()),sz=b.getSize(new T.Vector3()),r=Math.max(sz.x,sz.y,sz.z)*.62+.001;const cam=new T.PerspectiveCamera(32,1,r/50,r*50);
 cam.position.set(c.x+r*.35,c.y+r*.55,c.z+r*3.1);cam.lookAt(c);R.setClearColor(0x000000,0);R.render(sc,cam);const u=R.domElement.toDataURL("image/png");root.remove(obj);return u}
function cloneObj(m){const SU=window.DRADD&&window.DRADD.SkeletonUtils;let c;try{c=SU?SU.clone(m):m.clone(true)}catch(e){c=m.clone(true)}c.visible=true;c.position.set(0,0,0);c.scale.set(1,1,1);return c}
function glbFromScript(id){const el=document.getElementById(id),GL=window.GLTFLoaderLocal;if(!el||!GL)return Promise.reject("sin "+id);if(THC["gl:"+id])return THC["gl:"+id];
 return THC["gl:"+id]=new Promise((res,rej)=>{try{const bin=Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer;new GL().parse(bin,"",res,rej)}catch(e){rej(e)}})}
const DINO_GLB=["drChi_alan","drChi_atacamatitan","drChi_meshy","drChi_stego","drChi_tripo","drChi_gonkoken"];
async function thumbOf(key){if(THC[key]!==undefined)return THC[key];const G=window.drGet&&window.drGet();if(!G)return null;const T=G.T;let u=null;
 try{const [kind,k]=key.split("|");
  if(kind==="pista"){const o=(G.pools[k]||[])[0];if(o){const m=o.m;const c=cloneObj(m);c.traverse(x=>{if(x.isMesh||x.isGroup)x.visible=x.visible!==false||x===c});u=snap(T,c)}}
  else if(kind==="escenario"){const m=scenMeshes(null).find(q=>q.userData.drNm===k);if(m){const mesh=new T.Mesh(m.geometry,Array.isArray(m.material)?m.material[0]:m.material);u=snap(T,mesh)}}
  else if(kind==="dino"){const id=DINO_GLB[+k];if(id){const gl=await glbFromScript(id);u=snap(T,cloneObj(gl.scene),-.5)}}
  else if(kind==="glb"){const gl=await parseGLB(k);u=snap(T,cloneObj(gl.scene))}
 }catch(e){console.warn("miniatura",key,e)}THC[key]=u;return u}
function shopIMG(){try{const f=document.querySelector("#drShop iframe");const w=f&&f.contentWindow;if(w&&w.IMG)return w.IMG}catch(e){}return null}
function ensureShopIMG(){return new Promise(res=>{let I=shopIMG();if(I)return res(I);try{const ov=document.getElementById("drShop");window.drOpenShop&&window.drOpenShop();const o2=document.getElementById("drShop");if(o2)o2.style.visibility="hidden";
 setTimeout(()=>{I=shopIMG();try{window.drCloseShop&&window.drCloseShop()}catch(e){}const o3=document.getElementById("drShop");if(o3)o3.style.visibility="";res(I)},900)}catch(e){res(null)}})}
async function fillThumbs(){const els=[...main.querySelectorAll("[data-th]")];for(const el of els){if(!el.isConnected)return;const k=el.dataset.th;if(el.style.backgroundImage)continue;const u=await thumbOf(k);if(u)el.style.backgroundImage="url('"+u+"')";else el.classList.add("no")}}
const thCss=document.createElement("style");thCss.textContent="#drEdx .th{width:64px;height:64px;background-color:#fffaf0;background-size:contain;background-position:center;background-repeat:no-repeat}#drEdx .th.no::after{content:'—';display:block;text-align:center;line-height:60px;color:#b89a6a}#drEdx .th.big{width:84px;height:84px}";document.head.appendChild(thCss);

/* --- pestaña Pantallas --- */
let cur=null,vr=VAR(),M=null,selKey=null,work=null;
function rPant(){if(cur)return rCanvas();main.innerHTML=`<p class="h">Elige una pantalla. Puedes cambiar su imagen de fondo para <b>celular (vertical)</b> y para <b>PC (horizontal)</b>, mover y agrandar sus botones, y ponerle una imagen a cada botón.</p><div class="grid2">`+
 SCR.map(S=>{const v=((E().pantallas||{})[S.k])||{};const ok=!!document.querySelector(S.sel);const tags=["movil","pc"].filter(x=>v[x]&&(v[x].img||v[x].hots||v[x].btn)).map(x=>x==="pc"?"PC":"celular");
  const st0=document.querySelector(S.sel),im0=st0&&[...st0.children].find(c=>c.tagName==="IMG"),src0=v.movil&&v.movil.img&&AS().get(v.movil.img)||(im0&&im0.getAttribute("src"))||"";
  return `<div class="row"><div class="th big" style="${src0?`background-image:url('${src0}')`:""}"></div><div class="n">${esc(S.n)}<small>${ok?(tags.length?"Editada: "+tags.join(" y "):"Original"):"Se crea al abrir el juego"}</small></div><button class="b" data-s="${S.k}" ${ok?"":"disabled"}>Editar</button></div>`}).join("")+`</div>`;
 main.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{cur=SCR.find(S=>S.k===b.dataset.s);vr=VAR();selKey=null;load();rCanvas()})}
function load(){M=measure(cur);const v=(((E().pantallas||{})[cur.k]||{})[vr])||{};work={img:v.img||null,ar:v.ar||null,hots:Object.assign({},v.hots||{}),btn:Object.assign({},v.btn||{}),txt:Object.assign({},v.txt||{})}}
function rCanvas(){if(!M){main.innerHTML=`<p>No se pudo leer esta pantalla.</p><button class="b s" data-b="back">← Volver</button>`;main.querySelector("[data-b]").onclick=()=>{cur=null;rPant()};return}
 const ar=work.ar||M.ar,bg=work.img?AS().get(work.img):M.src;
 const maxW=Math.min(main.clientWidth-20,isPC()?760:main.clientWidth-20),maxH=Math.max(260,innerHeight-(isPC()?190:330));let w=maxW,h=w/ar;if(h>maxH){h=maxH;w=h*ar}
 const it=M.items.find(x=>x.key===selKey);
 main.innerHTML=`<div class="row" style="background:#e7cf9c"><button class="b s" data-b="back">← Pantallas</button><div class="n">${esc(cur.n)}</div><div class="seg"><button class="b ${vr==="movil"?"":"s"}" data-v="movil">📱 Celular</button><button class="b ${vr==="pc"?"":"s"}" data-v="pc">🖥 PC</button></div></div>
 <div class="scrw"><div class="cv" style="width:${w|0}px;height:${h|0}px;background-image:url('${bg}')">${M.items.map(x=>{const r=work.hots[x.key]||x.r,bi=work.btn[x.key]&&AS().get(work.btn[x.key]);return `<div class="hb ${x.txt?"t":""} ${x.key===selKey?"sel":""}" data-k="${esc(x.key)}" style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%;${bi?`background-image:url('${bi}')`:""}">${esc(x.lab)}<i></i></div>`}).join("")}</div>
 <div class="tools"><b>Editando la versión ${vr==="pc"?"PC (horizontal)":"celular (vertical)"}</b>
 <button class="b" data-b="bg">🖼 Cambiar imagen de fondo ${vr==="pc"?"(horizontal)":"(vertical)"}</button>${work.img?`<button class="b r" data-b="bg0">Quitar imagen nueva (volver a la original)</button>`:""}
 <p class="h">Arrastra un recuadro para moverlo. Usa la esquina roja para cambiar su tamaño. Los recuadros amarillos son botones y los celestes son textos.</p>
 ${it?`<div class="row"><div class="n">Seleccionado: ${esc(it.lab)}</div><button class="b" data-b="bimg">🖼 Imagen del botón</button>${work.btn[it.key]?`<button class="b r" data-b="bimg0">Quitar imagen</button>`:""}<button class="b s" data-b="rpos">↺ Posición original</button>${it.hasTxt?`<label style="flex:1 1 100%;display:flex;gap:6px;align-items:center">✍️ Texto <input type="text" data-b="txt" value="${esc(work.txt[it.key]!=null?work.txt[it.key]:it.t0)}" style="flex:1"></label>${work.txt[it.key]!=null?`<button class="b r" data-b="txt0">↺ Texto original</button>`:""}`:""}</div>`:`<p class="h">Toca un recuadro para seleccionarlo y ponerle una imagen.</p>`}
 <div class="row"><button class="b" data-b="ok" style="flex:1">✓ Guardar esta pantalla</button><button class="b r" data-b="rall">↺ Restablecer ${vr==="pc"?"PC":"celular"}</button></div><div class="msg"></div></div></div>`;
 const cv=main.querySelector(".cv"),msg=t=>main.querySelector(".msg").textContent=t;
 main.querySelector("[data-b=back]").onclick=()=>{cur=null;rPant()};
 main.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{vr=b.dataset.v;selKey=null;load();rCanvas()});
 const on=(k,f)=>{const b=main.querySelector(`[data-b=${k}]`);if(b)b.onclick=f};
 on("bg",async()=>{const id=await uploadAsset("image/*","img");if(!id)return;const im=new Image();im.onload=()=>{work.img=id;work.ar=im.naturalWidth/im.naturalHeight;rCanvas()};im.src=AS().get(id)});
 on("bg0",()=>{work.img=null;work.ar=null;rCanvas()});
 on("bimg",async()=>{const id=await uploadAsset("image/*","btn");if(id){work.btn[selKey]=id;rCanvas()}});
 on("bimg0",()=>{delete work.btn[selKey];rCanvas()});
 on("rpos",()=>{delete work.hots[selKey];rCanvas()});
 {const ti=main.querySelector("[data-b=txt]");if(ti){ti.onclick=null;ti.onchange=()=>{work.txt[selKey]=ti.value;rCanvas()}}}
 on("txt0",()=>{delete work.txt[selKey];rCanvas()});
 /* arrastrar y soltar una imagen: sobre un recuadro = imagen del botón; sobre el fondo = imagen de fondo */
 cv.addEventListener("dragover",e=>{e.preventDefault();e.stopPropagation();cv.style.outline="4px solid #4f9a14"});cv.addEventListener("dragleave",()=>cv.style.outline="");
 cv.addEventListener("drop",e=>{e.preventDefault();e.stopPropagation();cv.style.outline="";const f=e.dataTransfer.files[0];if(!f||!/^image\//.test(f.type))return msg("Suelta una imagen (PNG, JPG o WEBP).");const hb=e.target.closest(".hb");window.__edDrop=f;
  if(hb){selKey=hb.dataset.k;rCanvas();const b=main.querySelector("[data-b=bimg]");b&&b.click()}else{const b=main.querySelector("[data-b=bg]");b&&b.click()}});
 on("rall",()=>{work={img:null,ar:null,hots:{},btn:{},txt:{}};save();rCanvas();msg("Versión restablecida.")});
 on("ok",()=>{save();msg("✓ Guardado. Se ve en el juego "+(vr===VAR()?"ahora mismo.":"cuando lo abras en "+(vr==="pc"?"PC.":"celular.")))});
 /* arrastrar / redimensionar */
 let drag=null;cv.addEventListener("pointerdown",e=>{const hb=e.target.closest(".hb");if(!hb)return;e.preventDefault();const k=hb.dataset.k;if(selKey!==k){selKey=k}const x=M.items.find(q=>q.key===k);const r=(work.hots[k]||x.r).slice();
  drag={k,hb,r,rs:e.target.tagName==="I",sx:e.clientX,sy:e.clientY,W:cv.clientWidth,H:cv.clientHeight,moved:false};cv.setPointerCapture(e.pointerId);cv.querySelectorAll(".hb.sel").forEach(q=>q.classList.remove("sel"));hb.classList.add("sel")});
 cv.addEventListener("pointermove",e=>{if(!drag)return;const dx=(e.clientX-drag.sx)/drag.W*100,dy=(e.clientY-drag.sy)/drag.H*100;if(Math.abs(dx)+Math.abs(dy)>.3)drag.moved=true;const r=drag.r.slice();
  if(drag.rs){r[2]=Math.max(1,r[2]+dx);r[3]=Math.max(1,r[3]+dy)}else{r[0]=r[0]+dx;r[1]=r[1]+dy}drag.cur=r.map(v=>Math.round(v*100)/100);const s=drag.hb.style;s.left=drag.cur[0]+"%";s.top=drag.cur[1]+"%";s.width=drag.cur[2]+"%";s.height=drag.cur[3]+"%"});
 const end=()=>{if(!drag)return;if(drag.moved&&drag.cur)work.hots[drag.k]=drag.cur;drag=null;rCanvas()};cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end)}
function save(){const all=Object.assign({},E().pantallas||{});const s=Object.assign({},all[cur.k]||{});const clean={};if(work.img){clean.img=work.img;clean.ar=work.ar}if(Object.keys(work.hots).length)clean.hots=work.hots;if(Object.keys(work.btn).length)clean.btn=work.btn;if(Object.keys(work.txt||{}).length)clean.txt=work.txt;
 if(Object.keys(clean).length)s[vr]=clean;else delete s[vr];all[cur.k]=s;setE("pantallas",all);applyScreens()}

/* --- pestaña Mundos --- */
let mW=null,mP=null,mAll=false;
function rMund(){const G=window.drGet&&window.drGet();if(!G){main.textContent="El juego aún está cargando.";return}const SL=window.drSLOT||[0,1,2,3,4],WN=window.drWN||["Mundo 1","Mundo 2","Mundo 3","Mundo 4","Mundo 5"];if(mP==null)mP=window.drPos|0;mW=SL[mP];
 const scope=mAll?"todos":mW,cfg=(E().mundos||{})[scope]||{},pi=cfg.pista||{},es=cfg.escenario||{};
 const names=[...new Set(scenMeshes(mW).map(m=>m.userData.drNm))];
 const row=(kind,k,lab,c)=>`<div class="row"><div class="th" data-th="${c?"glb|"+c.glb:kind+"|"+k}" title="${esc(lab)}"></div><div class="n">${esc(lab)}<small>${c?"GLB: "+esc((AS().info(c.glb)||{}).nombre||"propio")+" · tamaño ×"+(c.esc||1):"Original"}</small></div><button class="b" data-up="${kind}|${k}">⬆ Cambiar GLB</button>${c?`<button class="b s" data-sz="${kind}|${k}|-">−</button><button class="b s" data-sz="${kind}|${k}|+">+</button><button class="b r" data-rm="${kind}|${k}">↺</button>`:""}</div>`;
 main.innerHTML=`<div class="row" style="background:#e7cf9c"><div class="n">Mundo</div>${WN.map((n,i)=>`<button class="b ${i===mP&&!mAll?"":"s"}" data-w="${i}">${i+1}. ${esc(n)}</button>`).join("")}<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-all ${mAll?"checked":""}> Aplicar a todos los mundos</label></div>
 <p class="h">Sube un archivo <b>.glb</b> para reemplazar un objeto. Se ajusta solo al tamaño del original. Si el GLB trae animación, se reproduce.</p>
 <h3>Objetos de la pista</h3><div class="grid2">${Object.keys(G.pools).filter(k=>TRACK[k]).map(k=>row("pista",k,TRACK[k],pi[k])).join("")}</div>
 <h3>Escenario ${mAll?"(todos los mundos)":"de "+esc(WN[mP]||"")}${!mAll&&SL.indexOf(mW)!==SL.lastIndexOf(mW)?" <small>(Loma Koken y Cerro Guido comparten escenario: lo que cambies vale para los dos)</small>":""}</h3><div class="grid2">${(names.length?names:Object.keys(SCEN)).map(n=>row("escenario",n,SCEN[n]||n,es[n])).join("")}</div>`;
 fillThumbs();
 main.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{mP=+b.dataset.w;mW=SL[mP];mAll=false;window.drSetWorld&&window.drSetWorld(mP);setTimeout(rMund,600)});
 main.querySelector("[data-all]").onchange=e=>{mAll=e.target.checked;rMund()};
 const upd=(kind,k,f)=>{const all=JSON.parse(JSON.stringify(E().mundos||{}));all[scope]=all[scope]||{};all[scope][kind]=all[scope][kind]||{};f(all[scope][kind]);setE("mundos",all);lastW=-1;setTimeout(rMund,300)};
 main.querySelectorAll("[data-up]").forEach(b=>b.onclick=async()=>{const [kind,k]=b.dataset.up.split("|");const id=await uploadAsset(".glb,model/gltf-binary","glb");if(id)upd(kind,k,o=>{o[k]={glb:id,esc:1}})});
 main.querySelectorAll("[data-sz]").forEach(b=>b.onclick=()=>{const [kind,k,s]=b.dataset.sz.split("|");upd(kind,k,o=>{if(o[k])o[k].esc=Math.max(.2,Math.min(4,Math.round(((o[k].esc||1)*(s==="+"?1.15:1/1.15))*100)/100))})});
 main.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{const [kind,k]=b.dataset.rm.split("|");upd(kind,k,o=>{delete o[k]})})}

/* --- pestaña Tienda --- */
let tCat="pet";
function rTien(){const SI=shopIMG();if(!SI&&!rTien.w){rTien.w=1;main.innerHTML="<p class='h'>Cargando imágenes de la tienda…</p>";ensureShopIMG().then(()=>rTien());return}const IT=window.drShopIT||[],T=window.DR_CFG.tienda||{},im=E().tiendaImg||{};const CAT={pet:"Mascotas",acc:"Accesorios",pie:"Piezas especiales"};
 main.innerHTML=`<div class="row" style="background:#e7cf9c">${Object.keys(CAT).map(c=>`<button class="b ${c===tCat?"":"s"}" data-c="${c}">${CAT[c]}</button>`).join("")}</div>
 <p class="h">Cambia nombre, precio, mundo en que se abre, descripción e imagen. Los cambios se ven al volver a abrir la tienda.</p><div class="grid2">`+
 IT.filter(i=>i[1]===tCat).map(i=>{const c=T[i[0]]||{},d=im[i[0]]&&AS().get(im[i[0]])||(SI&&SI[i[0]]);return `<div class="row" data-id="${i[0]}"><div class="th big" style="${d?`background-image:url('${d}')`:""}"></div><div class="n"><input type="text" data-f="nombre" value="${esc(c.nombre||i[2])}" style="width:100%"></div>
  <label>Precio <input type="number" data-f="precio" value="${c.precio!=null?c.precio:i[3]}" style="width:84px"> ${i[4]==="f"?"🦴":"🪙"}</label>
  <label>Mundo <select data-f="mundo">${[0,1,2,3,4].map(w=>`<option value="${w}" ${(c.mundo!=null?c.mundo:i[5])==w?"selected":""}>${w+1}</option>`).join("")}</select></label>
  <input type="text" data-f="texto" value="${esc(c.texto||i[6])}" style="flex:1 1 100%">
  <button class="b" data-img>🖼 Cambiar imagen</button>${im[i[0]]?`<button class="b r" data-img0>Volver a la original</button>`:""}${i[1]==="pet"?`<button class="b bl" data-p3>🦖 Modelo 3D (.glb)</button>`:""}</div>`}).join("")+`</div>`;
 main.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{tCat=b.dataset.c;rTien()});
 main.querySelectorAll(".row[data-id]").forEach(r=>{const id=r.dataset.id;
  r.querySelectorAll("[data-f]").forEach(f=>f.onchange=()=>{let v=f.value;if(f.dataset.f==="precio"||f.dataset.f==="mundo")v=Math.max(0,Math.round(+v||0));window.drCfgSet("tienda."+id+"."+f.dataset.f,v);const it=(window.drShopIT||[]).find(x=>x[0]===id);if(it){const ix={nombre:2,precio:3,mundo:5,texto:6}[f.dataset.f];it[ix]=v}});
  const bi=r.querySelector("[data-img]");if(bi)bi.onclick=async()=>{const a=await uploadAsset("image/*","tienda");if(a){const m=Object.assign({},E().tiendaImg||{});m[id]=a;setE("tiendaImg",m);applyShopTiles();rTien()}};
  const b0=r.querySelector("[data-img0]");if(b0)b0.onclick=()=>{const m=Object.assign({},E().tiendaImg||{});delete m[id];setE("tiendaImg",m);applyShopTiles();rTien()};
  const p3=r.querySelector("[data-p3]");if(p3)p3.onclick=async()=>{const a=await uploadAsset(".glb,model/gltf-binary","glb");if(a){const m=Object.assign({},E().mascotas3d||{});m[id]=a;setE("mascotas3d",m);window.drPetGLB&&window.drPetGLB(id,b64of(AS().get(a)));p3.textContent="✓ Modelo cargado"}}})}

/* --- pestaña Dinos y mascotas --- */
function rMods(){const N=window.drDinoNames?window.drDinoNames():[],d=E().dinos||{},pm=E().mascotas3d||{};
 main.innerHTML=`<p class="h">Sube un <b>.glb</b> para cambiar el modelo de un dinosaurio. Si trae animaciones llamadas <i>run</i>, <i>idle</i> o <i>jump</i>, se usan al correr, en reposo y al saltar.</p><h3>Dinosaurios jugables</h3><div class="grid2">`+
 N.map((n,i)=>n&&i<6?`<div class="row"><div class="th big" data-th="${d[i]&&d[i].glb?"glb|"+d[i].glb:"dino|"+i}"></div><div class="n">${esc(i===0?"Alan (corredor inicial)":n)}<small>${d[i]&&d[i].glb?"GLB: "+esc((AS().info(d[i].glb)||{}).nombre||"propio"):"Modelo original"}</small></div><label>Alto <input type="number" step=".1" data-h="${i}" value="${(d[i]&&d[i].alto)||2}" style="width:64px"></label><button class="b" data-d="${i}">⬆ GLB</button>${d[i]&&d[i].glb?`<button class="b r" data-d0="${i}">↺</button>`:""}</div>`:"").join("")+
 `</div><h3>Mascotas</h3><p class="h">El modelo 3D de cada mascota se cambia en la pestaña Tienda → Mascotas. Llevan modelo propio: ${Object.keys(pm).length||"ninguna"}.</p><div class="grid2">`+(window.drShopIT||[]).filter(i=>i[1]==="pet").map(i=>{const SI=shopIMG();const im=(E().tiendaImg||{})[i[0]],dd=im&&AS().get(im)||(SI&&SI[i[0]]);return `<div class="row"><div class="th big" style="${dd?`background-image:url('${dd}')`:""}"></div><div class="n">${esc(((window.DR_CFG.tienda||{})[i[0]]||{}).nombre||i[2])}<small>${pm[i[0]]?"Modelo 3D propio":"Modelo original"}</small></div></div>`}).join("")+`</div>`;fillThumbs();if(!shopIMG()&&!rMods.w){rMods.w=1;ensureShopIMG().then(()=>{if(tab==="mods")rMods()})}
 const upd=f=>{const all=JSON.parse(JSON.stringify(E().dinos||{}));f(all);setE("dinos",all)};
 main.querySelectorAll("[data-d]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.d;const a=await uploadAsset(".glb,model/gltf-binary","glb");if(!a)return;upd(o=>{o[i]=Object.assign(o[i]||{},{glb:a})});window.drDinoGLB&&window.drDinoGLB(i,b64of(AS().get(a)));rMods()});
 main.querySelectorAll("[data-d0]").forEach(b=>b.onclick=()=>{const i=+b.dataset.d0;upd(o=>{if(o[i])delete o[i].glb});window.drDinoGLB&&window.drDinoGLB(i,null);rMods()});
 main.querySelectorAll("[data-h]").forEach(f=>f.onchange=()=>{const i=+f.dataset.h;upd(o=>{o[i]=Object.assign(o[i]||{},{alto:Math.max(.5,Math.min(8,+f.value||2))})})})}

/* --- pestaña Economía --- */
function rEco(){const e=window.DR_CFG.economia,DN=window.drDinoNames?window.drDinoNames():[],WN=window.drWN||[];
 const num=(p,v,st,lab,suf,th)=>`<label class="row">${th?`<span class="th" data-th="${th}"></span>`:""}<span class="n">${lab}</span><input type="number" step="${st||1}" data-p="${p}" value="${v}" style="width:110px">${suf||""}</label>`;
 main.innerHTML=`<p class="h">Valores del balance del juego. Se aplican al recargar.</p><div class="grid2">
 ${((e.rescate||{}).metros||[]).map((v,i)=>num("rescate.metros."+i,v,1000,"Metros para el dinosaurio de "+esc(WN[i]||("mundo "+(i+1))))).join("")}
 ${((e.rescate||{}).fosiles||[]).map((v,i)=>num("rescate.fosiles."+i,v,1,"Fósiles para el dinosaurio de "+esc(WN[i]||("mundo "+(i+1))))).join("")}
 ${num("powerUp",e.powerUp*100,.5,"Power-up por fila (imán, ×2, escudo, doble salto)","%","pista|x2")}${num("huevoDorado",e.huevoDorado*100,.5,"Huevo dorado por fila","%","pista|gegg")}${num("reliquia",e.reliquia*100,.1,"Reliquia (+1 vida) por fila","%","pista|relic")}${num("piezaPista",(e.piezaPista||0)*100,.1,"Piedra especial por fila","%","pista|fossil")}${num("vidasMax",e.vidasMax,1,"Vidas máximas")}
 ${["easy","medium","hard","extreme"].map((d,i)=>num("mulMonedas."+d,e.mulMonedas[d],.05,"Monedas ×, "+["Fácil","Medio","Difícil","Extremo"][i])+num("mulPuntaje."+d,e.mulPuntaje[d],.05,"Puntaje ×, "+["Fácil","Medio","Difícil","Extremo"][i])).join("")}
 ${["easy","medium","hard","extreme"].map((d,i)=>{const n=(e.niveles||{})[d]||{},t=["Fácil","Medio","Difícil","Extremo"][i];return num("niveles."+d+".fruta",n.fruta,5,"Frutas para 1 corazón, "+t)+num("niveles."+d+".maxF",n.maxF,1,"Corazones por fruta en una carrera, "+t)+num("niveles."+d+".lleno1",n.lleno1,.05,"Filas de descanso con obstáculos (0 a 1), "+t)}).join("")}
 </div><div class="msg"></div>`;
 fillThumbs();
 main.querySelectorAll("[data-p]").forEach(f=>f.onchange=()=>{const p=f.dataset.p,pc=/^(powerUp|huevoDorado|reliquia|piezaPista)$/.test(p);let v=+f.value||0;if(pc)v=v/100;const ks=p.split(".");
  if(ks.length===2&&Array.isArray(e[ks[0]])){const a=e[ks[0]].slice();a[+ks[1]]=v;window.drCfgSet("economia."+ks[0],a)}else window.drCfgSet("economia."+p,v);try{window.drEcoSync&&window.drEcoSync()}catch(_){}main.querySelector(".msg").textContent="✓ Guardado"})}

/* --- Programa de Windows: guardar y subir a GitHub (window.drPC lo pone el programa) --- */
window.drPaqueteEditor=function(){const cp=o=>JSON.parse(JSON.stringify(o||{}));const base=window.DR_EDITOR_PACK||{},U=cp(window.drCfgUser?window.drCfgUser():{});
 const cambios=window.drCfgMerge(cp(base.cambios),U);if(U.editor){cambios.editor=cambios.editor||{};for(const k in U.editor)cambios.editor[k]=U.editor[k]}
 const txt=JSON.stringify(cambios),all=AS().all(),assets={};for(const k in all)if(txt.indexOf('"'+k+'"')>=0)assets[k]=all[k];
 /* solo ajustes de mundos y tamaño del dino (la calidad gráfica del PC no se manda al celular) */
 let claves={};try{for(const k of["dr2WorldCfg","dr2WorldPresets","drDinoSizeUser"]){let v=localStorage.getItem(k);if(v==null)continue;try{v=JSON.parse(v)}catch(e){}claves[k]=v}}catch(e){}
 return{id:"editor-"+new Date().toISOString(),cambios,claves,assets}};
window.drPublicar=async function(){if(!window.drPC)return;const box=document.createElement("div");box.id="drPubBox";
 box.innerHTML=`<div><h3>⬆ Subir cambios a GitHub</h3><p class="h">Se guardan todos los cambios del editor en el juego (archivo <b>www/cambios_editor.js</b>). GitHub compila el APK nuevo solo y en el celular basta tocar <b>⟳ Actualización</b>.</p><label>Nota (opcional) <input type="text" data-n placeholder="Ej.: botones nuevos del inicio" style="width:100%"></label><div class="m"></div><div class="row" style="border:0;background:none;padding:0"><button class="b" data-ok>⬆ Subir ahora</button><button class="b s" data-x>Cancelar</button></div></div>`;
 P.appendChild(box);const m=t=>box.querySelector(".m").innerHTML=t;
 box.querySelector("[data-x]").onclick=()=>box.remove();
 box.querySelector("[data-ok]").onclick=async()=>{const ok=box.querySelector("[data-ok]");ok.disabled=true;m("Preparando…");
  try{const pk=window.drPaqueteEditor();m("Subiendo a GitHub… (puede tardar si hay GLB grandes)");const r=await window.drPC.publicar(pk,box.querySelector("[data-n]").value||"");
   if(r&&r.ok){window.DR_EDITOR_PACK=pk;m(`✓ Subido. <a href="#" data-l="${esc(r.url)}">Ver el cambio en GitHub</a> · <a href="#" data-l="${esc(r.acciones)}">Ver la compilación del APK</a>`);box.querySelectorAll("[data-l]").forEach(a=>a.onclick=e=>{e.preventDefault();window.drPC.abrir(a.dataset.l)});ok.textContent="Listo";box.querySelector("[data-x]").textContent="Cerrar"}
   else{m("✕ "+esc((r&&r.error)||"No se pudo subir"));ok.disabled=false}}catch(e){m("✕ "+esc(e.message||e));ok.disabled=false}}};
const pubCss=document.createElement("style");pubCss.textContent="#drPubBox{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#0008;z-index:5}#drPubBox>div{width:min(520px,94%);background:#f6ead0;border:4px solid #7a4a1e;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:8px}#drPubBox h3{margin:0}#drPubBox .m{min-height:20px;font-weight:800;color:#24510c}#drPubBox a{color:#1d6fb0}";document.head.appendChild(pubCss);
/* posición del botón en celular (junto a ⚙ y 🧪) */
setInterval(()=>{const g=[document.getElementById("drMejBtn"),document.getElementById("drTestBtn")].find(e=>e&&e.getClientRects().length&&getComputedStyle(e).display!=="none");if(!g){btn.style.removeProperty("top");btn.style.removeProperty("left");return}if(!document.body.classList.contains("drHomeOn")||!g.getClientRects().length){btn.style.removeProperty("top");btn.style.removeProperty("left");btn.style.removeProperty("right");return}
 const r=g.getBoundingClientRect();btn.style.setProperty("left",r.left+"px","important");btn.style.setProperty("right","auto","important");btn.style.setProperty("top",(r.bottom+8)+"px","important");btn.style.width=btn.style.height=r.width+"px"},500);
/* archivo del editor: abre el panel al cargar y muestra el botón en todas las pantallas */
if(window.DR_EDITOR){const c2=document.createElement("style");c2.textContent="#drEdBtn{display:flex!important}#drEdBanner{position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:2147483000;background:#7a3a12ef;color:#ffe9b0;font:800 12px system-ui;padding:4px 10px;border-radius:10px;pointer-events:none}";document.head.appendChild(c2);
 const bn=document.createElement("div");bn.id="drEdBanner";bn.textContent=window.drPC?"✏️ Editor de Windows · tus cambios llegan al celular con ⬆ Guardar y subir a GitHub":"✏️ Archivo del editor · los cambios se exportan con 💾 Guardar ajustes";document.body.appendChild(bn);
 let op=false;const t=setInterval(()=>{if(op)return clearInterval(t);if(window.drGet&&window.drGet()&&document.body.classList.contains("drHomeOn")){op=true;btn.click()}},800)}
})();
