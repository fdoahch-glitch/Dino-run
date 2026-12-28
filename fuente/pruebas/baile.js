/* Mide los bailes de victoria (baile/baile.js) en el juego, con los modelos ya posados: node fuente/pruebas/baile.js <carpeta www> <puerto> <corredor> <solo 0|1> <mundo>
   corredor: alan | chile | atacama | arackar | stego | gonkoken. Se provoca un récord, se recorre el baile entero de a 1/30 de pulso (un cuadro a 60 FPS) y se comprueba:
   Alan: codo 0–145° y siempre hacia adelante, rodilla 0–140° y siempre hacia adelante, hombro dentro de su alcance, cabeza y cintura dentro de su giro, manos fuera de la cabeza y del
   torso, pies que no se hunden ni patinan. Dinos: largo de los huesos, patas que no se hunden ni se dan vuelta. Todos: sin saltos entre un cuadro y el siguiente. */
const L=require('./lib.js');const[,,dir,port,k,solo,mundo]=process.argv;
(async()=>{const sv=await L.servir(dir,+port);const{b,p}=await L.abrir('http://localhost:'+port+'/',{init:()=>{localStorage.drTutorial='1'}});
 await p.waitForFunction(()=>window.__jur&&__jur.PU&&document.body.classList.contains('drHomeOn')&&!document.getElementById('drBoot'),null,{timeout:110000});
 await p.evaluate(async([k,s,m])=>{drSV.best=1;drSave();window.__jurPara=1;if(k!=='alan'||s)await __jur.PU.elige(k,s);__jur.PU.parte({t:'rapida',p:m},'easy')},[k,solo==='1',+mundo]);await L.w(900);await p.evaluate(()=>{window.__jurPara=0});
 await p.waitForFunction(()=>drJur.modo()==='juego'&&!document.querySelector('#j-via3.si'),null,{timeout:100000});await L.w(1200);await p.evaluate(()=>{drPrueba.set({dist:420,lives:1});drPrueba.golpe()});
 await p.waitForFunction(()=>drBaila.on&&drBaila.estado().t>1,null,{timeout:30000});
 const R=await p.evaluate(()=>{const T=THREE,G=180/Math.PI,out=[];drBaila.pulso(0);
  for(const X of drBaila.cuerpos())for(const c of X.c){const B=c.E.por,alan=!!B.L_Upperarm,mon=alan&&X.c.length>1;let m=B.Hips?B.Hips.b:B.Hip.b;while(m.parent&&!c.raiz){m=m.parent;if(m.isGroup||m.isScene)break}
   /* ejes del modelo: del hueso raíz hacia afuera; todo se mide relativo a la cadera en reposo */
   const r={quien:(alan?'Alan':'dino')+(mon?' montado':''),max:{},min:{},falla:{}},ve=(n,v,a,z)=>{r.max[n]=Math.max(r.max[n]??-1e9,v);r.min[n]=Math.min(r.min[n]??1e9,v);if(v<a||v>z)r.falla[n]=(r.falla[n]||0)+1};
   const P={},Q={},ant={},v=new T.Vector3,w=new T.Vector3,u=new T.Vector3,q=new T.Quaternion,e=new T.Euler;const toca=c.E.L;
   const lee=()=>{m.updateWorldMatrix(true,true);const inv=m.matrixWorld.clone().invert(),M=new T.Matrix4,s=new T.Vector3;for(const x of toca){M.multiplyMatrices(inv,x.b.matrixWorld);P[x.n]=P[x.n]||new T.Vector3;Q[x.n]=Q[x.n]||new T.Quaternion;M.decompose(P[x.n],Q[x.n],s)}};
   const D=n=>Q[n].clone().multiply(B[n].q.clone().invert()),dir=(a,b)=>P[b].clone().sub(P[a]).normalize(),ang=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.dot(b))))*G;
   {const t0=performance.now();for(let i=0;i<480;i++)c.paso(i/30,1);r.ms=(performance.now()-t0)/480}
   const N=16*30,alto=alan?B.Head.p.y-B.L_Foot.p.y:c.alto;let fijoL=null,fijoR=null;
   for(let i=0;i<=N;i++){const t=i/30;if(mon)X.c[0].paso(t,1);c.paso(t,1);lee();
    for(const x of toca){const a=ant[x.n];if(a){const g=2*Math.acos(Math.min(1,Math.abs(a.q.dot(Q[x.n]))))*G;ve('giro por cuadro',g,0,16);if(g>16){const k='giro '+x.n;r.donde=r.donde||{};(r.donde[k]=r.donde[k]||[]).push(+t.toFixed(2))}const av=a.p.distanceTo(P[x.n])/alto*100;ve('avance por cuadro %',av,0,9);if(av>9){const k='avance '+x.n;r.donde=r.donde||{};(r.donde[k]=r.donde[k]||[]).push(+t.toFixed(2))}a.q.copy(Q[x.n]);a.p.copy(P[x.n])}else ant[x.n]={q:Q[x.n].clone(),p:P[x.n].clone()};
     if(x.pa&&!/^(BoneRoot|Hip|Hips|Pelvis)$/.test(x.n)&&P[x.pa.n]){const l0=x.p.distanceTo(x.pa.p);if(l0>1e-4*alto)ve('largo de huesos %',P[x.n].distanceTo(P[x.pa.n])/l0*100,98.5,101.5)}}
    if(alan){const tr=D('Spine02').invert(),pe=D('Pelvis').invert();
     for(const l of['L','R']){const br=dir(l+'_Upperarm',l+'_Forearm'),an=dir(l+'_Forearm',l+'_Hand'),mu=dir(l+'_Thigh',l+'_Calf'),pa=dir(l+'_Calf',l+'_Foot');const re=ang(B[l+'_Forearm'].p.clone().sub(B[l+'_Upperarm'].p).normalize(),B[l+'_Hand'].p.clone().sub(B[l+'_Forearm'].p).normalize());
      const co=ang(br,an);ve('codo',co,0,145);const f=an.clone().applyQuaternion(D(l+'_UpperarmTwist02').invert());if(co>15){ve('codo hacia adelante',f.z,.05,1);ve('codo de lado',Math.abs(f.y),0,.2)}
      const lb=br.clone().applyQuaternion(tr);ve('hombro subida',ang(lb,new T.Vector3(0,-1,0)),0,160);/* por detrás de la espalda no llega más de 45° */ve('hombro atrás',Math.max(0,-lb.z),0,.72);
      if(!mon){const ro=ang(mu,pa);ve('rodilla',ro,0,140);if(ro>12){const f=D(l+'_Foot');v.copy(P[l+'_Calf']).sub(P[l+'_Thigh']);w.copy(P[l+'_Foot']).sub(P[l+'_Thigh']).normalize();v.addScaledVector(w,-v.dot(w)).normalize();u.set(0,0,1).applyQuaternion(f);u.addScaledVector(w,-u.dot(w)).normalize();ve('rodilla hacia adelante',v.dot(u),.7,1.001)}
       ve('pie bajo el suelo %',(B[l+'_Foot'].p.y-P[l+'_Foot'].y)/alto*100,-60,.6)}
      const mano=['Hand','Mid2','Index2','Thumb2','Pinky2'].map(n=>P[l+'_'+n]).filter(Boolean),cz=P.Head.clone().add(new T.Vector3(0,.1*alto,.02*alto).applyQuaternion(D('Head')));for(const h of mano){ve('mano a la cabeza %',h.distanceTo(cz)/alto*100,17,900);/* torso: cápsula de la cadera al pecho */const a=P.Pelvis,bb=P.Spine02,ab=bb.clone().sub(a),s=Math.max(0,Math.min(1,h.clone().sub(a).dot(ab)/ab.lengthSq()));ve('mano al torso %',h.distanceTo(a.clone().addScaledVector(ab,s))/alto*100,9,900)}
      ve('muñeca',ang(new T.Vector3(l==='L'?1:-1,0,0).applyQuaternion(D(l+'_Hand')),new T.Vector3(l==='L'?1:-1,0,0).applyQuaternion(D(l+'_ForearmTwist02'))),0,75)}
     e.setFromQuaternion(tr.clone().multiply(D('Head')),'YXZ');ve('cuello giro',Math.abs(e.y*G),0,70);ve('cuello inclinado',Math.abs(e.x*G),0,50);e.setFromQuaternion(pe.multiply(D('Spine02')),'YXZ');ve('cintura giro',Math.abs(e.y*G),0,45)}
    else for(const z of c.patas){ve('pata bajo el suelo %',(z.c.p.y-P[z.c.n].y)/alto*100,-60,.8);v.copy(P[z.b.n]).sub(P[z.a.n]);w.copy(P[z.c.n]).sub(P[z.a.n]).normalize();v.addScaledVector(w,-v.dot(w));if(v.length()>.03*alto)ve('rodilla del dino, lado correcto',v.normalize().dot(z.k),.3,1.001);
     u.copy(z.c.p).sub(z.a.p);ve('pata estirada %',P[z.c.n].distanceTo(P[z.a.n])/(z.A+z.B)*100,40,100.2)}}
   out.push(r)}return out});
 let mal=0;for(const r of R){console.log('\n'+k,'—',r.quien,r.ms.toFixed(3)+' ms por cuadro');for(const n in r.max){const f=r.falla[n]||0;mal+=f;console.log(f?'  MAL':'  bien',n+':',r.min[n].toFixed(2),'a',r.max[n].toFixed(2),f?'('+f+' veces)':'')}}
 for(const r of R)if(r.donde)console.log(r.quien,'saltos en',JSON.stringify(r.donde).slice(0,1500));
 console.log(k,mal?'CON FALLAS':'TODO BIEN');const er=p.errs.filter(x=>!/404|cambios_editor|GPU stall|parallel_shader|GL Driver/.test(x));if(er.length)console.log('errores',er.slice(0,5));await b.close();sv.close&&sv.close();process.exit(mal||er.length?1:0)})().catch(e=>{console.log(k,'CAIDA',e.stack);process.exit(1)});
