/* ===== ROPA DE ALAN (23-dic) =====
   Alan se pone de verdad lo que se compra: el que corre, el del inicio y el del Ropero. Prendas hechas en Blender a su medida (blender/kit_ropa.py → ropa_kit.glb).
   Cada prenda trae los pesos de los huesos de Alan, así que corre, salta y se agacha con él. Lo que la prenda reemplaza (casco, polera, zapatos…) se esconde
   sacando esas caras de la malla original. Todo lo puesto se junta en UNA malla: vestirlo cuesta una sola llamada de dibujo más; sin ropa no se carga nada.
   Guardado (drSV): shopOwn compradas (a1…a12) · accEq {id:true} puestas, una por lugar del cuerpo. Los precios están en cfg.js (tienda). */
(function(){
const S=()=>window.drSV||null,$=i=>document.getElementById(i),T=()=>window.THREE;
const save=()=>{try{window.drSave&&window.drSave()}catch(e){}};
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
const de=id=>R.find(r=>r.id===id);
const mio=r=>{const s=S();return!!s&&(r.w!=null?!!(s.m1R&&s.m1R[r.w]):r.o?!!(window.drExp&&window.drExp.tengo(r.o)):(s.shopOwn||[]).includes(r.id))};
/* lo que lleva puesto: {lugar: id}. Descarta lo que ya no es suyo y lo repetido en un mismo lugar */
function puesto(){const s=S(),L={};if(!s)return L;if(!s.accEq||typeof s.accEq!=="object")s.accEq={};for(const k of Object.keys(s.accEq)){const r=de(k);if(!r||!s.accEq[k]||!mio(r)||L[r.l]&&L[r.l]!==k){delete s.accEq[k];continue}L[r.l]=k}return L}
function pon(id,si){const s=S(),r=de(id);if(!s||!r)return;puesto();for(const q of R)if(q.l===r.l)delete s.accEq[q.id];if(si)s.accEq[id]=true;save();aplica()}
/* de dónde sale lo que no se compra */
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
/* los Alan del juego se registran aquí al cargarse (alan_inmodule.js y jurasico/escena.js) */
window.drViste=raiz=>{if(!raiz)return;VIVOS.add(raiz);try{viste(raiz)}catch(e){console.warn("ropa",e)}};

window.drRopa={R,de,mio,puesto,pon,kit,viste,VIVOS,saleDe};
})();
