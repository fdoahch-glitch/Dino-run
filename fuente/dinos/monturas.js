/* ===== ALAN MONTADO EN CUALQUIER DINO (24-dic) =====
   Une en memoria tres modelos que el juego ya trae: el dino (drChi_…), Alan y la montura hecha en Blender a la medida de ese dino
   (dinos/monturas_kit.glb, ver dinos/montura3d). La montura usa el MISMO esqueleto del dino: se mueve con él y cuesta una llamada de dibujo;
   las riendas van aparte porque cambian al saludar. Alan cuelga del hueso del lomo, sentado con la pose que calculó Blender.
   drMontar(clave,{saludo,alan}) → promesa de {scene,animations,_esc,_alan,_gs,_gd}, igual que un GLB cargado. */
(function(){
/* k: clave del modelo · sp: ficha del dino en el juego · esc: tamaño en la carrera · h, ry, dx: alto en px, giro y lugar en el inicio */
const M=window.DR_MONTAS={
 chile:{k:"tripo",sp:4,n:"Chilesaurio",esc:2.6,h:430,ry:.42,dx:-58},
 atacama:{k:"atacamatitan",sp:1,n:"Atacamatitán",esc:3.3,h:430,ry:.42,dx:-58},
 arackar:{k:"meshy",sp:2,n:"Arackar",esc:3.3,h:450,ry:.42,dx:-58},
 stego:{k:"stego",sp:3,n:"Stegouros",esc:2.35,h:420,ry:.42,dx:-58},
 gonkoken:{k:"gonkoken",sp:5,n:"Gonkoken",esc:2.5,h:430,ry:.42,dx:-58}};
/* dino elegido para montar ("" = Alan va a pie) */
window.drMonta=()=>{let h="";try{h=localStorage.getItem("drHomeHero")||""}catch(e){}return M[h]?h:""};
/* corredor elegido en «Correr con»: "alan" o la clave de una montura */
window.drCorrerCon=h=>{try{localStorage.setItem("drHomeHero",h)}catch(e){}if(window.drSetSp)window.drSetSp(0)};
const lee=id=>new Promise((ok,mal)=>{const e=document.getElementById(id),GL=window.GLTFLoaderLocal||window.DR_GLTFLoader;if(!e||!GL)return mal(new Error("falta "+id));
 const x=e.textContent.trim();new GL().parse((window.drB64?window.drB64(x):Uint8Array.from(atob(x),c=>c.charCodeAt(0))).buffer,"",ok,mal)});
let kit=null;
/* riendas: al soltar la mano izquierda se usan las de una mano; si suelta las dos, quedan apoyadas en la silla (misma malla, otra forma: ninguna llamada de dibujo más) */
const SUE={};
function sueltas(g,k){if(SUE[k])return SUE[k];const c=g.clone(),p=c.attributes.position;let a=1e9,b=-1e9;for(let i=0;i<p.count;i++){const z=p.getZ(i);a=Math.min(a,z);b=Math.max(b,z)}
 for(let i=0;i<p.count;i++){const u=1-Math.min(1,(p.getZ(i)-a)/((b-a)*.5));if(u>0){const s=u*u*(3-2*u);p.setY(i,p.getY(i)-.07*s);p.setX(i,p.getX(i)*(1-.35*s))}}return SUE[k]=c}
function riendas(s,K,k){const g0=s.geometry,una=K.scene.getObjectByName(k+"_s").geometry,dos=K.scene.getObjectByName(k+"_r").geometry;return(l,r)=>{const g=r>.3?sueltas(dos,k):l>.3?una:g0;if(s.geometry!==g)s.geometry=g}}
window.drMontar=async(clave,o)=>{o=o||{};const m=M[clave],T=window.THREE;
 const[K,D,A]=await Promise.all([kit||(kit=lee("drMonturas").catch(e=>{kit=null;throw e})),lee("drChi_"+m.k),lee(o.alan&&document.getElementById(o.alan)?o.alan:"drChi_alan")]);
 window.drAgacha&&window.drAgacha(D,m.k);
 const X=K.asset.extras[m.k],raiz=D.scene,alan=A.scene;let piel=null;raiz.traverse(q=>{if(q.isSkinnedMesh&&!piel)piel=q});
 /* gestos (gestos.js): se crean con los dos esqueletos en reposo, antes de sentar a Alan */
 let rie=null;const gs=window.drGestos&&window.drGestos(alan,{monta:true,azar:o.saludo&&window.drGestos.MONTADO,hueco:[2.2,4.2],riendas:(l,r)=>rie&&rie(l,r)}),gd=o.saludo&&window.drGestosDino&&window.drGestosDino(raiz,m.k,{azar:true});
 /* montura y riendas sobre el esqueleto del dino */
 for(const n of[m.k,m.k+(o.saludo?"_s":"_r")]){const g=K.scene.getObjectByName(n),s=new T.SkinnedMesh(g.geometry,g.material);s.name="montura";s.position.copy(piel.position);s.quaternion.copy(piel.quaternion);s.scale.copy(piel.scale);piel.parent.add(s);s.bind(piel.skeleton,piel.bindMatrix);if(n!==m.k)rie=riendas(s,K,m.k)}
 /* Alan sentado */
 const B={};alan.traverse(q=>{if(q.isBone)B[q.name]=q});
 for(const n in X.pose){const b=B[n],v=X.pose[n];if(b){b.quaternion.fromArray(v);b.position.fromArray(v,4)}}
 if(o.saludo)for(const n in X.saludo)if(B[n])B[n].quaternion.fromArray(X.saludo[n]);
 const asiento=new T.Group;asiento.name="asiento";asiento.position.fromArray(X.t);asiento.quaternion.fromArray(X.q);asiento.scale.setScalar(X.e);asiento.add(alan);
 /* el dino y Alan tienen huesos con el mismo nombre (Head, LeftArm…): cada pista apunta a su hueso por uuid y no se mezclan */
 const N={};raiz.traverse(q=>{if(q.name&&!N[q.name])N[q.name]=q});
 for(const c of D.animations)for(const t of c.tracks){const i=t.name.lastIndexOf("."),q=N[t.name.slice(0,i)];if(q)t.name=q.uuid+t.name.slice(i)}
 N[X.hueso].add(asiento);
 /* Alan acompaña los clips: se inclina al agacharse y el torso amortigua el galope */
 const Q=T.QuaternionKeyframeTrack;
 for(const c of D.animations){
  if(c.name==="Duck"&&c._dr&&c._dr.k1<1){const e=X.e,a=[e/c._dr.z,e/c._dr.k1,e/c._dr.z];c.tracks.push(new T.VectorKeyframeTrack(asiento.uuid+".scale",[0,c.duration],[...a,...a]))}/* el dino se achata, Alan no */
  if(c.name==="Duck")for(const n in X.agacha)if(B[n]){const q=X.agacha[n];c.tracks.push(new Q(B[n].uuid+".quaternion",[0,c.duration],[...q,...q]))}
  if(c.name==="Run")for(const[n,a]of[["Spine01",.05],["NeckTwist01",-.045]])if(B[n]){const t=[],v=[],b=new T.Quaternion().fromArray(X.pose[n]),d=new T.Quaternion,e=new T.Vector3(1,0,0);
   for(let i=0;i<=16;i++){t.push(c.duration*i/16);d.setFromAxisAngle(e,a*Math.sin(i/16*Math.PI*4)).premultiply(b);v.push(d.x,d.y,d.z,d.w)}c.tracks.push(new Q(B[n].uuid+".quaternion",t,v))}}
 return{scene:raiz,animations:D.animations,_esc:m.esc,_alan:alan,_gs:gs,_gd:gd}};
})();
