/* ===== AGACHARSE DE VERDAD (24-dic) =====
   Los cinco dinos traían la animación "Duck", pero bajaban tan poco (Gonkoken y Stegouros, un 12 %) que parecía que no se agachaban.
   Al leer el modelo se rehace ese movimiento con su propio esqueleto: el cuerpo baja la fracción «baja» del alto de la cadera, las patas se doblan
   lo justo para seguir pisando, el cuello y la cabeza van adelante y siguen trotando. Al final se corrige cuadro por cuadro para que nada quede bajo el suelo.
   drAgacha({scene,animations},clave): cambia el clip "Duck" en el lugar. Los choques no cambian. */
(function(){
/* baja: cuánto baja la cadera · cuello y cabeza: giro extra hacia adelante, en total (radianes) · paso: cuánto del trote conserva
   aplasta: los de patas cortas y panza baja no tienen más hueco para bajar; además se achatan un poco, como un resorte (el jinete no se deforma) */
const D={tripo:{baja:.5,cuello:.45,cabeza:-.3,paso:.5},meshy:{baja:.5,cuello:.35,cabeza:-.3,paso:.5},atacamatitan:{baja:.45,cuello:.5,cabeza:-.4,paso:.5},
 stego:{baja:.55,cuello:.45,cabeza:-.2,paso:.5,aplasta:.78},gonkoken:{baja:.55,cuello:.5,cabeza:-.25,paso:.5,aplasta:.84}};
window.drAgacha=function(gl,clave){{const h=gl.scene.getObjectByName("Hips");if(h&&!gl.scene.userData.cadera)gl.scene.userData.cadera=h.position.toArray()}/* altura en reposo: la usa baile/baile.js */
 const c=D[clave],T=window.THREE;if(!c||!T)return;try{
 const run=gl.animations.find(a=>a.name==="Run"),duck=gl.animations.find(a=>a.name==="Duck");if(!run||!duck||duck._dr)return;
 let piel=null;const B={};gl.scene.traverse(o=>{if(o.isSkinnedMesh&&!piel)piel=o;if(o.isBone)B[o.name]=o});if(!piel||!B.Hips||!B.L_Hind3)return;
 const lee=a=>{const m={};for(const t of a.tracks)m[t.name]=t.createInterpolant();return m},R=lee(run),K=lee(duck),nom=Object.keys(B),guarda=nom.map(n=>[B[n],B[n].position.clone(),B[n].quaternion.clone()]);
 for(const n of nom)B[n].quaternion.identity();gl.scene.updateMatrixWorld(true);
 const w=n=>B[n].getWorldPosition(new T.Vector3()),v=new T.Vector3,pos=piel.geometry.attributes.position,todos=[];
 const punto=i=>{piel.getVertexPosition(i,v);return v.applyMatrix4(piel.matrixWorld)};
 let suelo=1e9,alto=-1e9;for(let i=0;i<pos.count;i+=5){const y=punto(i).y;todos.push([i,y]);suelo=Math.min(suelo,y);alto=Math.max(alto,y)}
 const H=alto-suelo,pies=todos.filter(p=>p[1]<suelo+H*.09),panza=todos.filter(p=>p[1]>=suelo+H*.09&&p[1]<suelo+H*.5),toma=(l,n)=>l.filter((_,i)=>i%Math.max(1,Math.ceil(l.length/n))===0).map(p=>p[0]),mira=[...toma(pies,220),...toma(panza,160)];
 /* cada pata se dobla lo que haga falta para que su pie siga a la misma altura (muslo hacia un lado, canilla hacia el otro); si una pata corta no alcanza, el cuerpo baja solo hasta donde ella puede */
 const cuad=!!B.L_Front1,patas=[];let baja=c.baja*(w("L_Hind1").y-suelo);
 for(const l of["L_","R_"])for(const p of cuad?["Hind","Front"]:["Hind"]){const a=l+p,h=w(a+"1"),r=w(a+"2"),t=w(a+"3"),d=p==="Front"?-1:1,m=r.clone().sub(h),n=t.clone().sub(r),
   sube=g=>(m.y*Math.cos(g)+m.z*Math.sin(d*g))+(n.y*Math.cos(g)-n.z*Math.sin(d*g))-m.y-n.y;patas.push([a,d,sube]);baja=Math.min(baja,sube(1.4))}
 const giro={};for(const[a,d,sube]of patas){let x=0,y=1.4;for(let i=0;i<18;i++){const g=(x+y)/2;if(sube(g)<baja)x=g;else y=g}giro[a+"1"]=-d*x;giro[a+"2"]=2*d*x;giro[a+"3"]=-d*x}
 const k1=c.aplasta||1,z=1+(1-k1)*.35,cuello=nom.filter(n=>/^Neck/.test(n)),X=new T.Vector3(1,0,0),q=new T.Quaternion,e=new T.Quaternion,N=20,esc=B.Hips.parent.getWorldScale(new T.Vector3()).y,y0=B.Hips.position.y,t=[],V={},P=[];for(const n of nom)V[n]=[];
 for(let f=0;f<=N;f++){const s=run.duration*f/N;t.push(s);
  for(const n of nom){const k=n+".quaternion",r=R[k],a=K[k];
   if(giro[n]!==void 0){q.identity();if(r)q.slerp(e.fromArray(r.evaluate(s)),c.paso);q.premultiply(e.setFromAxisAngle(X,giro[n]))}
   else{if(a)q.fromArray(a.evaluate(s*duck.duration/run.duration));else q.identity();const m=/^Neck/.test(n)?c.cuello/cuello.length:n==="Head"?c.cabeza:0;if(m)q.premultiply(e.setFromAxisAngle(X,m))}
   B[n].quaternion.copy(q);V[n].push(q.x,q.y,q.z,q.w)}
  B.Hips.position.y=y0-baja/esc;B.Hips.scale.set(z,k1,z);gl.scene.updateMatrixWorld(true);let m=1e9;for(const i of mira)m=Math.min(m,punto(i).y);
  P.push(B.Hips.position.x,B.Hips.position.y+(suelo-m)/esc,B.Hips.position.z)}
 for(const[b,p,g]of guarda){b.position.copy(p);b.quaternion.copy(g)}B.Hips.scale.set(1,1,1);gl.scene.updateMatrixWorld(true);
 duck.tracks=nom.map(n=>new T.QuaternionKeyframeTrack(n+".quaternion",t,V[n]));duck.tracks.push(new T.VectorKeyframeTrack("Hips.position",t,P));if(k1<1)duck.tracks.push(new T.VectorKeyframeTrack("Hips.scale",[0,run.duration],[z,k1,z,z,k1,z]));duck.duration=run.duration;duck._dr={z,k1}}catch(x){console.warn("agacharse",clave,x)}};
})();
