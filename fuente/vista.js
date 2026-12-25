/* ===== VISTA (22-dic, auditoría): dibujar solo lo que la cámara ve =====
   Los mundos hechos en Blender (mundo3..7) mandaban a la GPU TODOS sus árboles, rocas y tramos, también los que quedaban
   detrás de la cámara o fuera de los bordes (en un teléfono vertical, casi la mitad). Aquí se decide, objeto por objeto y con la
   cámara real de ese cuadro, cuáles pueden verse. No cambia ningún modelo, textura ni distancia: la imagen es la misma.
   - ve(x,z,r): ¿un objeto en (x,z) de radio r puede salir en pantalla? Tiene en cuenta la curva de la pista (window.drBend).
   - tramo(z,l): ¿se ve el tramo de pista centrado en z y de largo l? Solo descarta los que ya quedaron atrás.
   - radio(geo): radio del modelo medido desde su punto de apoyo.
   - limpia(sc): la escena deja de recalcular posiciones de lo que está apagado (unos 2.000 objetos por cuadro). */
(function(){
const V=window.drVista={on:true};
let cam=null,fz=1,a00=0,a01=0,a02=0,a03=0,a20=0,a21=0,a22=0,a23=0,tx=1,sx=1,cx=0,cy=0,cz=0,suelo=-99,bx=0,bz=20;
V.prep=function(c){if(!c||!c.isPerspectiveCamera){cam=null;return}cam=c;c.updateMatrixWorld();const m=c.matrixWorldInverse.elements,p=c.projectionMatrix.elements;
 a00=m[0];a01=m[4];a02=m[8];a03=m[12];a20=m[2];a21=m[6];a22=m[10];a23=m[14];
 tx=1/p[0];sx=Math.sqrt(1+tx*tx);const b=window.drBend&&window.drBend.value;bx=b?b.x:0;bz=b?b.z:20;
 cy=c.position.y;cz=c.position.z;
 /* punto del suelo más cercano que alcanza a verse por el borde de abajo (rayo inferior de la cámara) */
 const w=c.matrixWorld.elements,t=1/p[5],dy=-w[9]-t*w[5],dz=-w[10]-t*w[6];suelo=dy<-.02?cz+dz*(cy+3)/-dy:-99;if(dz<0)suelo=-99};
V.ve=function(x,z,r){if(!cam||!V.on)return true;const d=-(a20*x+a21+a22*z+a23);if(d<-r)return false;
 let vx=a00*x+a01+a02*z+a03,q=d-bz;if(q>0){vx+=bx*q*q;r+=2*Math.abs(bx)*(q+r)*r}else if(q+r>0)r+=Math.abs(bx)*(q+r)*(q+r);
 return Math.abs(vx)<=Math.max(0,d)*tx+r*sx};
V.tramo=function(z,l){return !cam||!V.on||z+l*.5+1.5>suelo};
const porZ=(a,b)=>a.z-b.z;V.orden=a=>a.slice().sort(porZ);/* de cerca a lejos: lo tapado no se pinta dos veces */
V.radio=function(g){if(!g)return 5;if(g.userData.drRad)return g.userData.drRad;if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere;return g.userData.drRad=s.center.length()+s.radius};
V.limpia=function(sc){if(!sc||sc._drLimpia)return;sc._drLimpia=1;
 sc.updateMatrixWorld=function(f){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||f){this.matrixWorld.copy(this.matrix);this.matrixWorldNeedsUpdate=false;f=true}
  const h=this.children;for(let i=0,n=h.length;i<n;i++)if(h[i].visible)h[i].updateMatrixWorld(f)}};
/* deja puesto el escenario del mundo actual (y saca el anterior) ANTES de precargar; espera al modelo si aún se está leyendo */
V.mundo=async function(){for(const k of["drM3","drM4","drM5","drM6","drM7"]){const M=window[k],g=window.drGet&&window.drGet();if(!M||!g||!M.sync)continue;
  if(g.WIN===M.WIN&&(!M.aqui||M.aqui())&&!M.ready&&M.load)try{await M.load()}catch(e){console.warn(k,e)}try{M.sync()}catch(e){console.warn(k,e)}}};
/* COPIAS LIVIANAS PARA LO LEJANO (24-dic). A más de LEJ metros cada árbol, roca o tramo usa una copia con menos triángulos cuya forma se aparta menos de
   DIF metros de la original: a esa distancia es menos de un píxel, así que la imagen no cambia y la GPU trabaja bastante menos. Lo mismo con el corredor
   en carrera (Alan trae 47.000 triángulos; a la distancia de la cámara un milésimo de su tamaño no llega a un píxel); de cerca, en los menús y al perder, va el original.
   Las copias las calcula meshopt en un hilo aparte (Worker): no quitan ni un cuadro. Mientras no están, o si no se pueden calcular, se dibuja el modelo completo.
   - prepara(l): deja en cola los grupos de un mundo (gr = {near: InstancedMesh}); crea gr.far · lejos(gr,z): ¿este objeto va con la copia? · fin(gr,n,f): cuántos hay de cada uno
   - actor(o): malla con huesos del corredor. */
const LEJ=V.LEJ=50,DIF=.02,copias=new WeakMap,cola=new Map;let obr=null,num=0;V.lod=true;
function obrero(){if(obr!==null)return obr;obr=false;try{const m=JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports["three/addons/libs/meshopt_simplifier.module.js"],u=new URL(m,document.baseURI).href;
 const w=new Worker(URL.createObjectURL(new Blob(["import{MeshoptSimplifier as M}from"+JSON.stringify(u)+";onmessage=async e=>{const d=e.data;let r=null;try{await M.ready;r=(d.a?M.simplifyWithAttributes(d.i,d.p,3,d.a,5,[.02,.02,.02,1,1],null,0,d.e,[]):M.simplify(d.i,d.p,3,0,d.e,[\"LockBorder\"]))[0];if(d.c)r=new Uint16Array(r)}catch(x){}postMessage({n:d.n,r},r?[r.buffer]:[])}"],{type:"text/javascript"})),{type:"module"});
 w.onmessage=e=>{const f=cola.get(e.data.n);cola.delete(e.data.n);if(f)f(e.data.r)};w.onerror=e=>{console.warn("copias lejanas: sin hilo aparte",e.message||"");obr=false;cola.clear()};obr=w}catch(e){console.warn("copias lejanas",e)}return obr}
/* ya(c): recibe la geometría liviana (mismos vértices, menos triángulos) */
function copia(g,rel,atr,ya){const l=copias.get(g);if(l){l.c?ya(l.c):l.q.push(ya);return}const P=g.attributes.position,I=g.index,w=I&&I.count>=1500&&obrero();if(!w)return;
 const n=P.count,p=new Float32Array(n*3),b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<n;i++){const x=p[i*3]=P.getX(i),y=p[i*3+1]=P.getY(i),z=p[i*3+2]=P.getZ(i);if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(z<b[2])b[2]=z;if(x>b[3])b[3]=x;if(y>b[4])b[4]=y;if(z>b[5])b[5]=z}
 let a=null;const N=g.attributes.normal,U=g.attributes.uv;if(atr&&N&&U){a=new Float32Array(n*5);for(let i=0;i<n;i++){a[i*5]=N.getX(i);a[i*5+1]=N.getY(i);a[i*5+2]=N.getZ(i);a[i*5+3]=U.getX(i);a[i*5+4]=U.getY(i)}}
 const e=rel||DIF/Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]),r={c:null,q:[ya]},id=++num;copias.set(g,r);
 cola.set(id,x=>{if(!x||x.length>I.count*.8||x.length<12)return;const c=new g.constructor;c.setIndex(new I.constructor(x,1));for(const k in g.attributes)c.setAttribute(k,g.attributes[k]);c.boundingBox=g.boundingBox;c.boundingSphere=g.boundingSphere;c.name=g.name;r.c=c;for(const f of r.q)f(c);r.q=[]});
 const i=new Uint32Array(I.array);w.postMessage({n:id,i,p,a,e,c:n<65536},[i.buffer,p.buffer].concat(a?[a.buffer]:[]))}
V.prepara=function(l){for(const gr of l){if(gr.far!==undefined)continue;gr.far=null;const q=gr.near;try{copia(q.geometry,0,false,c=>{if(!q.parent)return;const m=new q.constructor(c,q.material,q.instanceMatrix.count);m.count=0;m.visible=false;m.frustumCulled=false;m.renderOrder=q.renderOrder;m.castShadow=q.castShadow;m.receiveShadow=q.receiveShadow;Object.assign(m.userData,q.userData);q.parent.add(m);gr.far=m})}catch(e){console.warn("copia lejana",e)}}};
V.lejos=function(gr,z){return z>=LEJ&&V.lod&&!!gr.far};
V.fin=function(gr,n,f){const a=gr.near;a.count=n;a.instanceMatrix.needsUpdate=true;const b=gr.far;if(b){b.count=f;b.visible=f>0;if(f)b.instanceMatrix.needsUpdate=true}};
const actores=new Set;V.actor=function(o){if(!o.isSkinnedMesh||actores.has(o)||!o.geometry.index||o.geometry.index.count<30000)return;const g=o.geometry;try{copia(g,.001,true,c=>{actores.add(o);o.userData.drGeo=[g,c]})}catch(e){console.warn("copia del corredor",e)}};
setInterval(()=>{if(!actores.size)return;const k=V.lod&&window.drRunning&&window.drRunning()&&!window.drMide?1:0;for(const o of actores){const g=o.userData.drGeo[k];if(o.geometry!==g)o.geometry=g}},200);
const iv=setInterval(()=>{const g=window.drGet&&window.drGet();if(g&&g.sc){clearInterval(iv);V.limpia(g.sc)}},300);
})();
