/* ===== ROPA DE ALAN Y ROPERO (23-dic) =====
   Alan se pone de verdad lo que se compra: el que corre, el del inicio y el del Ropero. Prendas hechas en Blender a su medida (blender/kit_ropa.py → ropa_kit.glb).
   Cada prenda trae los pesos de los huesos de Alan, así que corre, salta y se agacha con él. Lo que la prenda reemplaza (casco, polera, zapatos…) se esconde
   sacando esas caras de la malla original. Todo lo puesto se junta en UNA malla: vestirlo cuesta una sola llamada de dibujo más; sin ropa no se carga nada.
   Guardado (drSV): shopOwn compradas (a1…a12) · accEq {id:true} puestas, una por lugar del cuerpo. Los precios están en cfg.js (tienda). */
(function(){
const S=()=>window.drSV||null,$=i=>document.getElementById(i),K=()=>window.drKit,T=()=>window.THREE;
const save=()=>{try{window.drSave&&window.drSave()}catch(e){}},vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},fmt=n=>Math.floor(+n||0).toLocaleString("es-CL");
const mk=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const LUG=[["cabeza","Cabeza","Su casco"],["ojos","Gafas","Sin gafas"],["torso","Ropa","Su chaleco"],["pies","Zapatos","Sus botines"],["equipo","Equipo",""]];
/* id · lugar · nombre · precio · moneda (c monedas, g huevos dorados) · texto · objeto de explorador (no se compra: se gana) */
const R=[
 ["a2","cabeza","Sombrero",1000,"c","De paño claro con cinta azul. Un clásico para el sol del desierto."],
 ["a8","cabeza","Jockey del amonite",1100,"c","Con un amonite bordado, el caracol de mar que vivió junto a los dinosaurios."],
 ["a9","cabeza","Gorro de dinosaurio",40,"g","Tejido a mano, con ojos y cresta. Imposible pasar desapercibido."],
 ["sombrero","cabeza","Sombrero de explorador",0,"","De ala ancha, con garras y una gota de ámbar.","sombrero"],
 ["a1","ojos","Gafas azules",800,"c","Protegen los ojos del sol en las expediciones."],
 ["a6","ojos","Lentes redondos",900,"c","De marco dorado. Los favoritos de quienes leen mapas antiguos."],
 ["a7","ojos","Antiparras de expedición",25,"g","Vidrio de color ámbar para correr entre polvo y viento."],
 ["a4","torso","Polera",1400,"c","Liviana y fresca, con un amonite en el pecho."],
 ["a5","torso","Camisa",1600,"c","Con bolsillos de solapa para guardar hallazgos pequeños."],
 ["a10","torso","Chaqueta de cuero",2600,"c","Forrada en chiporro, para las noches frías del campamento."],
 ["a11","torso","Parka patagónica",80,"g","Acolchada, para el viento de Magallanes."],
 ["a3","pies","Zapatillas",1200,"c","Azules, de suela blanca. Buenas para cualquier terreno."],
 ["a12","pies","Zapatillas de montaña",1800,"c","De suela gruesa, para correr sobre roca suelta."],
 ["botas","pies","Botas de terreno",0,"","Caña alta y suela firme.","botas"],
 ["pantalon","piernas","Pantalón de explorador",0,"","Con rodilleras y bolsillos a los lados.","pantalon"],
 ["mochila","espalda","Mochila de expedición",0,"","Lleva un saco de dormir enrollado arriba.","mochila"],
 /* 24-dic: una por cada mundo completado al 100 % (mundo100_inmodule.js). El último dato es el mundo. No se venden y no aparecen hasta vencer a ese guardián */
 ["w0","piernas","Pantalón de lava",0,"","De roca volcánica, con grietas que aún brillan.","",0],
 ["w1","torso","Poncho del desierto",0,"","De lana tejida, con las alas del pterodáctilo al pecho.","",1],
 ["w2","cabeza","Sombrero de la selva",0,"","De hojas frescas, con un brote de araucaria arriba.","",2],
 ["w3","pies","Botas de marea",0,"","Con una ola alrededor y un amonite a cada lado.","",3],
 ["w4","espalda","Mochila de cristales",0,"","Tallada en la roca del guardián, con sus cristales.","",4]]
 .map(r=>({id:r[0],l:r[1],n:r[2],p:r[3],m:r[4],tx:r[5],o:r[6],w:r[7]}));
const CT=(window.DR_CFG||{}).tienda||{};for(const r of R){const c=CT[r.id];if(c){if(c.precio!=null)r.p=+c.precio;if(c.moneda)r.m=c.moneda;if(c.nombre)r.n=c.nombre;if(c.texto)r.tx=c.texto}}
const de=id=>R.find(r=>r.id===id),MON={c:"🪙",g:"🌟",f:"🦴"},ICO=id=>(window.DR_ROPA_ICO||{})[id]||"";
const mio=r=>{const s=S();return!!s&&(r.w!=null?!!(s.m1R&&s.m1R[r.w]):r.o?!!(window.drExp&&window.drExp.tengo(r.o)):(s.shopOwn||[]).includes(r.id))};
const saldo=m=>{const s=S()||{};return m==="g"?s.gold|0:s.coins|0};
/* lo que lleva puesto: {lugar: id}. Descarta lo que ya no es suyo y lo repetido en un mismo lugar */
function puesto(){const s=S(),L={};if(!s)return L;if(!s.accEq||typeof s.accEq!=="object")s.accEq={};for(const k of Object.keys(s.accEq)){const r=de(k);if(!r||!s.accEq[k]||!mio(r)||L[r.l]&&L[r.l]!==k){delete s.accEq[k];continue}L[r.l]=k}return L}
function pon(id,si){const s=S(),r=de(id);if(!s||!r)return;puesto();for(const q of R)if(q.l===r.l)delete s.accEq[q.id];if(si)s.accEq[id]=true;save();aplica()}
/* de dónde sale lo que no se compra */
const visto=r=>r.w==null||mio(r)||!!(window.drM100&&window.drM100.cayo(r.w));
const saleDe=r=>{if(r.w!=null)return"Completa "+window.drWN[r.w]+" al 100\u00a0% (llevas "+window.drM100.pct(r.w)+"\u00a0%)";const i=window.drExp&&window.drExp.info(r.o);return i&&i.niv?"Premio del nivel "+i.niv+" de la temporada (Misiones)":"Sale en los cofres fosilizados (Misiones)"};

/* ---------- prendas en 3D ---------- */
let KIT=null,espera=null;
function kit(cb){if(KIT)return cb(KIT);if(espera)return espera.push(cb);espera=[cb];const e=$("drRopaKit"),GL=window.GLTFLoaderLocal||window.DR_GLTFLoader,fin=k=>{KIT=k;const L=espera;espera=null;for(const f of L)f(k)};if(!e||!GL)return fin(null);
 const tx=e.textContent.trim(),b=(window.drB64?window.drB64(tx):Uint8Array.from(atob(tx),c=>c.charCodeAt(0))).buffer;
 new GL().parse(b,"",g=>{const k={g:{}},x=g.asset.extras,c=atob(x.caras),n=c.length;k.caras=new Uint8Array(n*2);for(let i=0;i<n;i++){const v=c.charCodeAt(i);k.caras[i*2]=v&15;k.caras[i*2+1]=v>>4}
  k.huesos=x.huesos;k.esconde=x.esconde;k.correa=x.regiones.indexOf("correa");k.casco=x.regiones.indexOf("casco");g.scene.traverse(o=>{if(o.isMesh)k.g[o.name]=o.geometry});fin(k)},er=>{console.warn("ropa",er);fin(null)})}
/* junta las prendas en una sola geometría, con los huesos en el orden del esqueleto que las va a llevar */
function junta(L,esq){const t=T(),Q=L.map(n=>KIT.g[n]).filter(Boolean);let nv=0,ni=0;for(const g of Q){nv+=g.attributes.position.count;ni+=g.index.count}
 const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),W=new Float32Array(nv*4),J=new Uint16Array(nv*4),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);
 const lim=n=>n.replace(/[^A-Za-z0-9]/g,""),mapa=KIT.huesos.map(h=>esq.bones.findIndex(b=>lim(b.name)===lim(h)));if(mapa.some(x=>x<0))return null;
 let v=0,q=0;for(const g of Q){const a=g.attributes,n=a.position.count;P.set(a.position.array,v*3);N.set(a.normal.array,v*3);
  for(let i=0;i<n;i++){C[(v+i)*3]=a.color.getX(i);C[(v+i)*3+1]=a.color.getY(i);C[(v+i)*3+2]=a.color.getZ(i);for(let c=0;c<4;c++){J[(v+i)*4+c]=mapa[a.skinIndex.getComponent(i,c)];W[(v+i)*4+c]=a.skinWeight.getComponent(i,c)}}
  const x=g.index.array;for(let i=0;i<x.length;i++)I[q+i]=x[i]+v;v+=n;q+=x.length}
 const G=new t.BufferGeometry(),B=t.BufferAttribute;G.setAttribute("position",new B(P,3));G.setAttribute("normal",new B(N,3));G.setAttribute("color",new B(C,3));G.setAttribute("skinIndex",new B(J,4));G.setAttribute("skinWeight",new B(W,4));G.setIndex(new B(I,1));return G}
/* viste a un Alan: raiz = escena de su GLB */
const VIVOS=new Set();
function viste(raiz,eq){if(!raiz||!T())return;let sk=null;raiz.traverse(o=>{if(o.isSkinnedMesh&&!o.userData.ropa&&!sk)sk=o});if(!sk)return;const L=Object.values(eq||puesto()),D=sk.userData,clave=L.slice().sort().join();if(D.clave===clave)return;D.clave=clave;
 if(!L.length)return cambia(sk,null,[]);
 kit(k=>{if(D.clave!==clave)return;if(!k||!k.caras)return cambia(sk,null,[]);const F=(D.idx0||sk.geometry.index).count/3;if(k.caras.length<F||k.caras.length>F+1){console.warn("ropa: esta malla de Alan no es la del kit",F,k.caras.length);return}cambia(sk,k,L)})}
function cambia(sk,k,L){const D=sk.userData,G=sk.geometry,t=T();if(!D.idx0)D.idx0=G.index;if(D.prenda){D.prenda.removeFromParent();D.prenda.geometry.dispose();D.prenda.material.dispose();D.prenda=null}
 if(G.index!==D.idx0)G.setIndex(D.idx0);if(!L.length)return;
 const fuera=new Set,M=L.slice();for(const n of L){for(const r of k.esconde[n]||[])fuera.add(r);if(k.g["tir_"+n])M.push("tir_"+n)}if(fuera.has(k.casco)){fuera.add(k.correa);M.push("correa","pelo")}
 const g=junta(M,sk.skeleton);if(!g){console.warn("ropa: los huesos no calzan");return}
 if(fuera.size){const a=D.idx0.array,q=new a.constructor(a.length);let n=0;for(let f=0;f<a.length/3;f++)if(!fuera.has(k.caras[f])){q[n++]=a[f*3];q[n++]=a[f*3+1];q[n++]=a[f*3+2]}G.setIndex(new t.BufferAttribute(q.slice(0,n),1))}
 const m0=sk.material,mt=new t.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0,side:t.DoubleSide});mt.envMapIntensity=m0.envMapIntensity==null?1:m0.envMapIntensity;
 const p=new t.SkinnedMesh(g,mt);p.name="ropa";p.userData.ropa=true;p.userData.drShadowCaster=sk.userData.drShadowCaster;p.castShadow=sk.castShadow;p.receiveShadow=sk.receiveShadow;p.frustumCulled=false;p.layers.mask=sk.layers.mask;p.position.copy(sk.position);p.quaternion.copy(sk.quaternion);p.scale.copy(sk.scale);sk.parent.add(p);p.bind(sk.skeleton,sk.bindMatrix);D.prenda=p}
function aplica(){for(const r of VIVOS)try{viste(r)}catch(e){console.warn("ropa",e)}}
/* los Alan del juego se registran aquí al cargarse (alan_inmodule.js y diorama.js) */
window.drViste=raiz=>{if(!raiz)return;VIVOS.add(raiz);try{viste(raiz)}catch(e){console.warn("ropa",e)}};

/* ---------- Ropero ---------- */
const css=document.createElement("style");css.textContent=`
#drRop{position:fixed;inset:0;z-index:2147483645;display:none}#drRop.on{display:block}
#drRop .rV{position:relative;flex:1 1 0;min-height:calc(var(--u)*52);width:100%;border-radius:calc(var(--u)*4);overflow:hidden;background:radial-gradient(circle at 50% 38%,#fff3cf,#eccb8c 52%,#c08a4a);box-shadow:0 0 0 calc(var(--u)*1.1) #6b3410,0 0 0 calc(var(--u)*1.7) #d9a441,0 calc(var(--u)*2) calc(var(--u)*3) #0008}
#drRop canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#drRop .rW{position:absolute;left:calc(var(--u)*2);top:calc(var(--u)*2);display:flex;flex-direction:column;gap:calc(var(--u)*1.2);pointer-events:none}
#drRop .rW span{padding:calc(var(--u)*.8) calc(var(--u)*2.6);border-radius:99px;background:#2a1608e0;box-shadow:0 0 0 calc(var(--u)*.4) #d9a441;color:#fff;font:800 calc(var(--u)*4)/1.2 DRBaloo,sans-serif}
#drRop .rC{position:absolute;inset:0;display:grid;place-items:center;color:#6a3206;font:800 calc(var(--u)*4.6)/1.2 DRBaloo,sans-serif}
#drRop .rT{flex:none;width:100%;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:calc(var(--u)*1)}
#drRop .rT .kB{--bh:calc(var(--u)*10.5);font-size:calc(var(--u)*3.45);padding:0;min-width:0;letter-spacing:-.01em}#drRop .rT .kB:not(.g){filter:saturate(.75) brightness(.88)}
#drRop .rG{flex:none;width:100%;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:calc(var(--u)*1.3)}
#drRop .rG.mas{display:flex;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:calc(var(--u)*1.4) calc(var(--u)*1) calc(var(--u)*1) 0;margin-top:calc(var(--u)*-1.4);box-sizing:border-box}#drRop .rG.mas::-webkit-scrollbar{display:none}#drRop .rG.mas .rI{flex:0 0 17.6%}/* más de 5: se desliza y la última asoma */
#drRop .rI{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:calc(var(--u)*.6);min-width:0;height:calc(var(--u)*30);box-sizing:border-box;margin:0;padding:calc(var(--u)*1.2) calc(var(--u)*.8);border:0;border-radius:calc(var(--u)*3);background:#fff6dcee;box-shadow:inset 0 0 0 calc(var(--u)*.5) #c98a3a,0 calc(var(--u)*.8) calc(var(--u)*1.2) #0006;color:#4a2306;font:800 calc(var(--u)*2.9)/1.05 DRBaloo,sans-serif;text-align:center}
#drRop .rI img{height:calc(var(--u)*14);max-width:100%;object-fit:contain;filter:drop-shadow(0 2px 2px #0005)}#drRop .rI em{height:calc(var(--u)*14);display:grid;place-items:center;font-style:normal;font-size:calc(var(--u)*8)}
#drRop .rI u{text-decoration:none;white-space:nowrap;font:800 calc(var(--u)*3.1)/1.1 DRBaloo,sans-serif;color:#8a4a14}#drRop .rI.sel{background:#ffe9a0;box-shadow:inset 0 0 0 calc(var(--u)*1) #e0861c,0 calc(var(--u)*.8) calc(var(--u)*1.2) #0006}
#drRop .rI.on::after{content:"✓";position:absolute;right:calc(var(--u)*-.8);top:calc(var(--u)*-1.2);width:calc(var(--u)*5.6);height:calc(var(--u)*5.6);border-radius:50%;background:#4f9a14;box-shadow:0 0 0 calc(var(--u)*.6) #fff;color:#fff;font:900 calc(var(--u)*3.8)/calc(var(--u)*5.6) sans-serif}
#drRop .rI.no img{filter:brightness(.92)}
#drRop .rP{flex:none;width:100%;box-sizing:border-box;border-radius:calc(var(--u)*4);background:var(--k-inner) center/cover,#e6cf9f;box-shadow:0 0 0 calc(var(--u)*1.1) #6b3410,0 0 0 calc(var(--u)*1.7) #d9a441;padding:calc(var(--u)*2.4) calc(var(--u)*3);color:#4a2306;display:grid;grid-template-columns:1fr calc(var(--u)*33);gap:calc(var(--u)*2.4);align-items:center;height:calc(var(--u)*29)}
#drRop .rP b{display:block;font:400 calc(var(--u)*5)/1.05 DRLilita,sans-serif;color:#7a3208}#drRop .rP p{margin:calc(var(--u)*.6) 0 0;font:700 calc(var(--u)*3.5)/1.2 DRBaloo,sans-serif}#drRop .rP i{display:block;margin-top:calc(var(--u)*.6);font:800 calc(var(--u)*3.6)/1.15 DRBaloo,sans-serif;color:#a03c08}
#drRop .rP .kB{--bh:calc(var(--u)*13);font-size:calc(var(--u)*4.6);width:100%;padding:0 calc(var(--u)*1)}#drRop .rP .kB:disabled{opacity:1}
#drRop .uiFg>div{gap:calc(var(--u)*3)}
`;document.head.appendChild(css);
let root=null,V={},lug="cabeza",sel="",alVolver=null;
const deLug=l=>R.filter(r=>visto(r)&&(l==="equipo"?r.l==="piernas"||r.l==="espalda":r.l===l));
function arma(){const k=K();root=mk("div","uiSkin");root.id="drRop";root.setAttribute("role","dialog");root.setAttribute("aria-label","Ropero de Alan");for(const v of["pointerdown","pointerup","pointermove","touchstart","touchend","touchmove","keydown","keyup","wheel","click"])root.addEventListener(v,e=>e.stopPropagation());
 const bg=mk("div","uiBg"),fg=mk("div","uiFg");bg.appendChild(k.kBg());root.append(bg,fg);const c=k.kCol(fg);c.append(k.kHdr(cierra),k.kPlq("Ropero de Alan","Toca algo para probárselo",18));
 V.v=mk("div","rV");V.w=mk("div","rW");V.v.append(V.w);V.t=mk("div","rT");V.g=mk("div","rG");V.p=mk("div","rP");c.append(V.v,V.t,V.g,V.p,mk("div","uiPad"));document.body.appendChild(root)}
/* lo que se ve en la vista previa: lo puesto más lo que se está probando */
function prueba(){const L=puesto(),r=de(sel);if(r)L[r.l]=r.id;else if(sel==="-")delete L[lug];return L}
function pinta(){const k=K(),P=puesto(),r=de(sel);V.w.innerHTML="<span>🪙 "+fmt(saldo("c"))+"</span><span>🌟 "+fmt(saldo("g"))+"</span>";
 V.t.innerHTML="";for(const[l,n]of LUG)V.t.appendChild(k.kB((l===lug?"g":"s")+" noBite",n,()=>{lug=l;sel=l==="equipo"?"":puesto()[l]||"-";pinta()}));
 V.g.innerHTML="";const L=deLug(lug),L0=LUG.find(x=>x[0]===lug);
 if(lug!=="equipo"){const b=mk("button","rI"+(!P[lug]?" on":"")+(sel==="-"?" sel":""),(ICO("o_"+lug)?'<img alt="" src="'+ICO("o_"+lug)+'">':"<em>🚫</em>")+"<span>"+L0[2]+"</span><u>Gratis</u>");b.type="button";b.onclick=()=>{vib(8);sel="-";pinta()};V.g.appendChild(b)}
 for(const q of L){const si=mio(q),b=mk("button","rI"+(si?"":" no")+(P[q.l]===q.id?" on":"")+(sel===q.id?" sel":""),'<img alt="" src="'+ICO(q.id)+'"><span>'+q.n+"</span><u>"+(q.p?fmt(q.p)+" "+MON[q.m]:si?"Premio":"🔒 Premio")+"</u>");b.type="button";b.onclick=()=>{vib(8);sel=q.id;pinta()};V.g.appendChild(b)}
 V.g.classList.toggle("mas",V.g.children.length>5);{const e=V.g.querySelector(".sel"),w=V.g.clientWidth;if(e)V.g.scrollLeft=e.offsetLeft-V.g.offsetLeft+e.offsetWidth/2-w/2}
 const D=mk("div");V.p.innerHTML="";let bt;
 if(r){const si=mio(r),on=P[r.l]===r.id,falta=r.p-saldo(r.m);D.innerHTML="<b>"+r.n+"</b><p>"+r.tx+"</p><i>"+(r.w!=null&&si?"Completaste "+window.drWN[r.w]+" al 100\u00a0%":r.o||r.w!=null?(si?"Lo ganaste como explorador":saleDe(r)):si?"Ya es tuyo · cuesta "+fmt(r.p)+" "+MON[r.m]:falta>0?"Te faltan "+fmt(falta)+" "+(r.m==="g"?"huevos dorados 🌟":"monedas 🪙"):"Se compra con "+(r.m==="g"?"huevos dorados 🌟":"monedas 🪙"))+"</i>";
  bt=si?k.kB(on?"o":"g",on?"Quitar":"Ponerse",()=>{pon(r.id,!on);if(on)sel=r.l===lug?"-":"";vib(14);pinta();if(!on&&A.pb)A.pb.gesto("alegre",1.9)}):r.w!=null?k.kB("p","Ver avance",()=>{cierra();window.drViaje&&window.drViaje()}):r.o?k.kB("p","Misiones",()=>{cierra();window.drOpenMis&&window.drOpenMis("t")}):k.kB(falta>0?"s":"o",fmt(r.p)+" "+MON[r.m],()=>compra(r));if(!si&&!r.o&&r.w==null&&falta>0)bt.disabled=true}
 else if(sel==="-"){D.innerHTML="<b>"+L0[2]+"</b><p>"+(lug==="ojos"?"Alan sin nada en los ojos.":"Lo que Alan lleva desde el primer día.")+"</p>";if(P[lug])bt=k.kB("g",lug==="ojos"?"Quitar":"Ponerse",()=>{pon(P[lug],false);vib(14);pinta()});else{bt=k.kB("s","✓ Puesto",()=>{});bt.disabled=true}}
 else{D.innerHTML="<b>Equipo de explorador</b><p>Se gana jugando la temporada del Explorador. Toca una prenda para ver cómo le queda.</p>";bt=k.kB("p","Misiones",()=>{cierra();window.drOpenMis&&window.drOpenMis("t")})}
 V.p.append(D,bt);viste1()}
/* se cambia con los brazos abiertos (probador.js); si nada cambió, no se mueve */
let antes="";
function viste1(){if(!A.m)return;const L=prueba(),c=Object.values(L).sort().join();if(!A.pb)return viste(A.m,L);if(c===antes)return;antes=c;const r=de(sel),m=A.m;A.pb.cambia(r?r.l:lug,()=>{if(A.m===m)viste(m,prueba())})}
function compra(r){const s=S();if(!s||r.o||r.w!=null||mio(r)||saldo(r.m)<r.p)return;if(r.m==="g")s.gold-=r.p;else s.coins-=r.p;s.shopOwn=s.shopOwn||[];s.shopOwn.push(r.id);pon(r.id,true);vib([20,30,60]);try{window.drFx2.snd([523,659,784,1047],"triangle",.11)}catch(e){}try{window.drShopChanged&&window.drShopChanged()}catch(e){}pinta();if(A.pb)A.pb.gesto("alegre",1.9)}
/* vista previa: otro Alan en su propio lienzo. Se suelta todo al cerrar */
let A={},raf=0,tA=0,rot=.35,vel=0,drag=null;
function abreVista(){if(A.R||A.vista)return;const cv=mk("canvas"),c=mk("div","rC","Cargando…");V.v.prepend(cv);V.v.appendChild(c);const yo=A={vista:1,cv,c};
 cv.onpointerdown=e=>{drag={x:e.clientX,x0:e.clientX,t:performance.now()};try{cv.setPointerCapture(e.pointerId)}catch(_){}};cv.onpointermove=e=>{if(!drag)return;const d=e.clientX-drag.x;drag.x=e.clientX;rot+=d*.012};cv.onpointercancel=()=>{drag=null};cv.onpointerup=e=>{if(drag&&drag.x0!=null&&Math.abs(e.clientX-drag.x0)<8&&performance.now()-drag.t<350&&A.pb)A.pb.gesto("saludo",1.8);drag=null};
 setTimeout(()=>{if(A!==yo)return;const t=T(),GL=window.GLTFLoaderLocal||window.DR_GLTFLoader,e=$("drChi_alan");if(!t||!GL||!e){c.textContent="";return}
  try{A.R=new t.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:"high-performance"})}catch(er){console.warn("ropero",er);c.textContent="";return}
  A.R.outputColorSpace=t.SRGBColorSpace;A.R.toneMapping=t.ACESFilmicToneMapping;A.R.toneMappingExposure=1.12;A.R.setClearColor(0,0);A.s=new t.Scene;A.cam=new t.PerspectiveCamera(26,1,.1,30);
  A.s.add(new t.HemisphereLight(0xfff6e4,0x9a8258,2.1));const s=new t.DirectionalLight(0xffedcc,2.5);s.position.set(-2.5,4,5);A.s.add(s);const q=new t.DirectionalLight(0xcfe6ff,1.3);q.position.set(3,2.5,-4);A.s.add(q);
  const cs=document.createElement("canvas");cs.width=cs.height=128;const x=cs.getContext("2d"),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"#4a2306b0");g.addColorStop(1,"#4a230600");x.fillStyle=g;x.fillRect(0,0,128,128);const sm=new t.Mesh(new t.PlaneGeometry(.75,.6),new t.MeshBasicMaterial({map:new t.CanvasTexture(cs),transparent:true,depthWrite:false}));sm.rotation.x=-Math.PI/2;sm.position.y=.002;A.s.add(sm);
  const tx=e.textContent.trim(),b=(window.drB64?window.drB64(tx):Uint8Array.from(atob(tx),c=>c.charCodeAt(0))).buffer;
  new GL().parse(b,"",gl=>{if(A!==yo)return;c.remove();const m=gl.scene,bx=new t.Box3().setFromObject(m);m.position.y=-bx.min.y;m.traverse(o=>{if(o.isMesh)o.frustumCulled=false});A.m=m;A.g=new t.Group;A.g.add(m);A.s.add(A.g);
   {const L=prueba();antes=Object.values(L).sort().join();viste(m,L)}A.pb=window.drProbador?window.drProbador(m):null;tA=performance.now();if(!raf)raf=requestAnimationFrame(cuadro)},er=>{console.warn("ropero",er);c.textContent=""})},60)}
function cierraVista(){if(raf){cancelAnimationFrame(raf);raf=0}const a=A;A={};if(a.m)a.m.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const q of[].concat(o.material)){for(const p of["map","normalMap","roughnessMap","metalnessMap"])if(q[p])q[p].dispose();q.dispose()}}});if(a.R)try{a.R.dispose();a.R.forceContextLoss()}catch(e){}if(a.cv)a.cv.remove();if(a.c)a.c.remove()}
function dibuja(dt){const w=V.v.clientWidth,h=V.v.clientHeight,d=Math.min(window.devicePixelRatio||1,2.5),q=A.R.getSize(new(T().Vector2)());if(!w||!h)return;if(A.R.getPixelRatio()!==d)A.R.setPixelRatio(d);if(Math.abs(q.x-w)>1||Math.abs(q.y-h)>1)A.R.setSize(w,h,false);
 const cam=A.cam;cam.aspect=w/h;const f=Math.tan(cam.fov*Math.PI/360),cerca=lug==="ojos"||lug==="cabeza",pies=lug==="pies",meta=cerca?[.80,.30]:pies?[.26,.32]:lug==="torso"?[.62,.40]:[.52,.58];/* con los brazos en cruz se ve entero */if(A.pb&&A.pb.en()==="cruz"){meta[0]=.52;meta[1]=.56}A.z=A.z||meta.slice();for(let i=0;i<2;i++)A.z[i]+=(meta[i]-A.z[i])*Math.min(1,dt*6);const z=Math.max(A.z[1]/f,.36*A.z[1]/.3/(f*cam.aspect)*.6);cam.position.set(0,A.z[0]+.1,z);cam.lookAt(0,A.z[0],0);cam.updateProjectionMatrix();
 if(!drag&&!matchMedia("(prefers-reduced-motion:reduce)").matches)rot+=(Math.sin(tA/1700)*.55-(espalda()?Math.PI:0)-rot)*Math.min(1,dt*1.6);A.g.rotation.y=rot;if(A.pb)A.pb.mueve(dt);A.R.render(A.s,cam)}
const espalda=()=>sel==="mochila"||sel==="w4";
function cuadro(now){raf=0;if(!root||!root.classList.contains("on")||!A.m)return;raf=requestAnimationFrame(cuadro);const dt=Math.min((now-tA)/1000||0,.05);tA=now;dibuja(dt)}
document.addEventListener("visibilitychange",()=>{if(!A.m)return;if(document.hidden){if(raf){cancelAnimationFrame(raf);raf=0}}else if(!raf){tA=performance.now();raf=requestAnimationFrame(cuadro)}});
function cierra(){if(!root)return;root.classList.remove("on");cierraVista();const f=alVolver;alVolver=null;if(f)f()}
window.drOpenRop=function(id,volver){if(!K()||!S())return false;if(!root)arma();alVolver=volver||null;const r=de(id);lug=r?(r.l==="piernas"||r.l==="espalda"?"equipo":r.l):"cabeza";sel=r?r.id:puesto()[lug]||"-";root.classList.add("on");pinta();abreVista();return true};
window.drRopCnt=()=>R.filter(mio).length+" de "+R.filter(visto).length+" conseguidos";
window.drRopa={R,de,mio,puesto,pon,kit,viste,VIVOS,saleDe,/* pruebas */para:()=>{cancelAnimationFrame(raf);raf=1},dibuja:d=>dibuja(d),A:()=>A,rota:r=>{rot=r;drag={x:0}}};
})();
