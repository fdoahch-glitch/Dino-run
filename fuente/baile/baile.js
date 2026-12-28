/* ===== BAILES DE VICTORIA (28-dic, pedido del dueño): los pasos de Alan y de los 5 dinos =====
   Aquí solo está el movimiento; cuándo se baila, la cámara y la música están en baile_inmodule.js.
   Cada paso se escribe con ángulos de articulaciones de verdad, no con giros sueltos de huesos:
   - hombro: subida (0 colgando, 90 en cruz) y rumbo (0 al lado, 90 al frente); el giro del brazo sobre sí mismo se reparte en los huesos de torsión.
   - codo y rodilla son bisagras: solo doblan hacia donde dobla un codo o una rodilla, nunca al revés ni de lado.
   - los pies pisan un punto fijo del suelo y la pierna se calcula desde ahí (cadera, rodilla, tobillo): no patinan ni se hunden.
   LIM guarda los topes de una persona; todo pasa por ellos antes de llegar al modelo. fuente/pruebas/baile.js los vuelve a medir en el modelo ya posado.
   drBaile.alan(modelo, {monta}) y drBaile.dino(modelo) → {pon(), paso(pulso, w), quita()}. pulso = tiempo de la música (120 por minuto).
   Mientras se baila nadie más mueve esos huesos; al terminar vuelven a como estaban. No hay modelos, texturas ni dibujos nuevos. */
(function(){
const G=Math.PI/180,S=Math.sin,C=Math.cos,PI=Math.PI,su=x=>x<=0?0:x>=1?1:x*x*(3-2*x),cl=(x,a,b)=>x<a?a:x>b?b:x,fr=x=>x-Math.floor(x);
const LIM={sube:[8,150],rumbo:[-40,95],giro:[-65,85],codo:[4,135],muneca:[-50,55],mano:[-70,75],rodilla:[4,125],tronco:[28,24,20],cabeza:[50,28,20]};
/* rebote al pulso: 0 arriba, 1 abajo justo en el golpe de la música */
const bote=t=>.5+.5*C(t*2*PI),lado=t=>S(t*PI);/* lado: va y vuelve en dos pulsos */
/* salto que cae en el pulso: a = agacharse, v = altura */
const brinco=(t,n)=>{const f=fr(t/n)*n;return{a:f<.42?S(f/.42*PI)**2:f>1.5?0:f>1.18?S((f-1.18)/.32*PI)**2*.7:0,v:f>.42&&f<1.18?S((f-.42)/.76*PI):0,f}};
const brazo=(o,l,sube,rumbo,giro,codo,x)=>{o["s"+l]=sube;o["r"+l]=rumbo;o["g"+l]=giro;o["c"+l]=codo;o["m"+l]=x&&x.m||0;o["p"+l]=x&&x.p||0;o["d"+l]=x&&x.d!=null?x.d:.35};

/* ---------- los pasos de Alan (x a su izquierda, y arriba, z al frente; largos en proporción a su pierna) ---------- */
const PASOS=[
 /* 1. ¡Gané!: dos saltos con los brazos en V */
 (o,t)=>{const b=brinco(t,2),k=su((b.f-.15)/.8)-su((b.f-1.15)/.8);/* los brazos suben con el impulso, a velocidad de persona */o.y=-.27*b.a;o.alto=.42*b.v;o.tp=13*b.a-5*k;o.kp=-10*k;
  for(const l of["L","R"])brazo(o,l,34+98*k,18-6*k,8+18*k,62-34*k,{d:1,p:55*k});
  o.eL=o.eR=.10*b.v;o.zL=.05*b.v;o.zR=-.05*b.v;o.puL=o.puR=26*b.v},
 /* 2. paso al lado: el pie sale, el otro lo sigue, y el puño de ese lado sube */
 (o,t)=>{const u=fr(t/4)*4,k=su(u/.75)-su((u-2)/.75),x=(k*2-1)*.2;/* a la izquierda y de vuelta a la derecha */
  const pie=(a,b)=>u>a&&u<b?S((u-a)/(b-a)*PI):0;o.x=x;o.y=-.05-.05*bote(t);
  /* el pie que guía sale en el pulso y el que sigue llega un pulso después */
  const g1=su(u/.6),g2=su((u-1)/.6),g3=su((u-2)/.6),g4=su((u-3)/.6);o.xL=-.2+.4*g1-.4*g4;o.xR=-.2+.4*g2-.4*g3;o.eL=.13*(pie(0,.6)+pie(3,3.6));o.eR=.13*(pie(1,1.6)+pie(2,2.6));
  const pL=su(u/.8)*(1-su((u-1.6)/.8)),pR=su((u-1.9)/.8)*(1-su((u-3.2)/.8)),b=bote(t);
  brazo(o,"L",30+96*pL,40-24*pL,10+20*pL,92-58*pL-10*b*(1-pL),{d:1,p:55*pL});brazo(o,"R",30+96*pR,40-24*pR,10+20*pR,92-58*pR-10*b*(1-pR),{d:1,p:55*pR});
  o.tr=-7*(pL-pR);o.hr=5*(pL-pR);o.ty=9*(pL-pR);o.ky=14*(pL-pR);o.kr=5*(pL-pR);o.kp=-6},
 /* 3. baile del T-Rex: bracitos cortos, pisotones y cabeza que va y viene */
 (o,t)=>{const v=lado(t),p=fr(t),sube=S(cl(p/.72,0,1)*PI),iz=Math.floor(t)%2===0;o.y=-.13-.05*bote(t);o.x=-.06*lado(t+.5);
  o[iz?"eL":"eR"]=.30*sube;o[iz?"puL":"puR"]=10*sube;o.xL=.05;o.xR=-.05;o.aL=12;o.aR=-12;o.hy=9*v;o.tp=13;o.ty=-7*v;o.kp=-9+9*S(t*2*PI);o.kz=1;o.ky=10*v;o.kr=-5*v;
  const c=8*S(t*2*PI);brazo(o,"L",24,20,26,104+c,{m:36,p:-60,d:.6});brazo(o,"R",24,20,26,104-c,{m:36,p:-60,d:.6})},
 /* 4. brazos en alto que se mecen; después una vuelta entera y pose final con el puño arriba y la otra mano en la cadera */
 (o,t)=>{const u=fr(t/4)*4,g=su((u-1.4)/1.7),v=lado(t+.5)*(1-su((u-1)/.5)),f=su((u-2.75)/.65),b=bote(t);o.giro=360*g;
  o.x=.09*v;o.y=-.06-.06*b*(1-f)-.03*f;o.hr=-7*v;o.tr=13*v+4*f;o.kr=-6*v-4*f;o.kp=-6-5*f;o.ky=8*f;
  const m=u>1.4&&u<3.1?1:0,q=(u-1.4)/1.7*4;o.eL=m*.10*Math.max(0,S(q*PI));o.eR=m*.10*Math.max(0,-S(q*PI));o.xL=.05+.05*f;o.xR=-.05-.05*f;o.aL=8+8*f;o.aR=-8-8*f;
  const j=su((u-.9)/.8)*(1-f);/* para girar, los brazos se recogen */const s0=122-74*j;brazo(o,"L",s0*(1-f)+50*f,14*(1-f)-22*f,20*(1-f)-58*f,(26+66*j)*(1-f)+92*f,{d:.15+.35*f,m:-14*f,p:55*(1-f)-15*f});brazo(o,"R",s0*(1-f)+136*f,14,20,(26+66*j)*(1-f)+20*f,{d:.15+.85*f,p:55})}];
const CAMPOS=["x","y","z","hy","hr","hp","tp","ty","tr","kp","ky","kr","kz","alto","giro"];for(const l of["L","R"])for(const c of["s","r","g","c","m","p","d","x","z","e","a","pu"])CAMPOS.push(c+l);
const LARGO=PASOS.length*4,MEZ=.7;/* 4 pasos de 4 pulsos; se funden en el último trozo */
const o1={},o2={};
function pose(pul,pasos,o){pul=Math.max(0,pul);const t=pul%LARGO,i=Math.floor(t/4),u=t-i*4,k=su((u-4+MEZ)/MEZ);for(const c of CAMPOS){o1[c]=0;o2[c]=0}
 pasos[i](o1,u);if(k>0){pasos[(i+1)%pasos.length](o2,0);if(o1.giro>180)o2.giro+=360;for(const c of CAMPOS)o[c]=o1[c]+(o2[c]-o1[c])*k}else for(const c of CAMPOS)o[c]=o1[c];return o}

/* ---------- esqueleto: reposo de cada hueso visto desde el modelo, y cadenas que se recorren del centro hacia afuera ---------- */
function esqueleto(m,T,deReposo){m.updateMatrixWorld(true);const inv=new T.Matrix4().copy(m.matrixWorld).invert(),L=[],por={},M=new T.Matrix4,s=new T.Vector3;let sk=null;m.traverse(b=>{if(b.isSkinnedMesh&&!sk)sk=b});
 /* la malla viene comprimida y su escala va dentro de boneInverses: se despeja con la cadera, cuya altura en reposo anota dinos/agacha.js al cargar */
 const M0=new T.Matrix4;if(deReposo){const i=sk.skeleton.bones.findIndex(b=>b.name==="Hips"),c=m.userData.cadera||sk.skeleton.bones[i].position.toArray();M0.makeTranslation(c[0],c[1],c[2]).multiply(sk.skeleton.boneInverses[i])}
 const lee=b=>{if(!b.isBone||por[b.name])return;/* deReposo: los clips ya movieron los huesos; el reposo se saca de la piel (boneInverses) */
  if(deReposo){const i=sk.skeleton.bones.indexOf(b);if(i<0)return;/* hueso de Alan, sentado encima */M.copy(sk.skeleton.boneInverses[i]).invert().premultiply(M0)}else M.multiplyMatrices(inv,b.matrixWorld);
  const x={b,n:b.name,p:new T.Vector3,q:new T.Quaternion,D:new T.Quaternion,P:new T.Vector3,pa:b.parent&&por[b.parent.name]||null,q0:new T.Quaternion,p0:new T.Vector3,off:new T.Vector3,puesto:false};M.decompose(x.p,x.q,s);if(x.pa)x.off.subVectors(x.p,x.pa.p);por[b.name]=x;L.push(x)};
 m.traverse(lee);
 return{L,por,
  guarda(){for(const x of L){x.q0.copy(x.b.quaternion);x.p0.copy(x.b.position)}},devuelve(){for(const x of L){x.b.quaternion.copy(x.q0);x.b.position.copy(x.p0)}},
  limpia(){for(const x of L)x.puesto=false},
  /* D = giro del hueso respecto de su reposo, en ejes del modelo */
  sigue(x){if(!x.puesto){if(x.pa)x.D.copy(x.pa.D);else x.D.identity()}if(x.pa)x.P.copy(x.off).applyQuaternion(x.pa.D).add(x.pa.P);return x}}}

window.drBaile={LIM,PASOS,LARGO,FINAL:LARGO-MEZ,/* hasta aquí se sostiene la pose final */pose,
alan(m,op){const T=window.THREE;op=op||{};const E=esqueleto(m,T,false),B=E.por;if(!B.L_Upperarm||!B.L_Thigh||!B.Hip)return null;
 const q=new T.Quaternion,q2=new T.Quaternion,q3=new T.Quaternion,e=new T.Euler,v=new T.Vector3,v1=new T.Vector3,v2=new T.Vector3,v3=new T.Vector3,X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),Mr=new T.Matrix4,Mn=new T.Matrix4,ri=new T.Quaternion,mi=new T.Matrix4,o={};
 const eu=(x,y,z,t)=>t.setFromEuler(e.set(x*G,y*G,z*G,"YXZ")),pierna=B.L_Calf.off.length()+B.L_Foot.off.length();
 const D={};for(const l of["L","R"]){D[l]={brazo:B[l+"_Forearm"].off.clone().normalize(),ante:B[l+"_Hand"].off.clone().normalize(),muslo:B[l+"_Calf"].off.clone().normalize(),pant:B[l+"_Foot"].off.clone().normalize(),a:B[l+"_Calf"].off.length(),b:B[l+"_Foot"].off.length()}}
 const dedos=E.L.map(x=>{const a=/^([LR])_(Index|Mid|Ring|Pinky|Thumb)(\d)/.exec(x.n);return a?{x,l:a[1],k:a[3]==="1"?1:1.25,pu:a[2]==="Thumb"}:null}).filter(Boolean);
 const pon=(x,d)=>{x.D.copy(d);x.puesto=true},lim=(k,x)=>cl(x,LIM[k][0],LIM[k][1]);
 /* marco de una bisagra: eje del hueso + hacia dónde mira la rodilla */
 const marco=(M,d,f)=>{v1.copy(d).negate();v2.crossVectors(v1,f).normalize();v3.crossVectors(v2,v1).normalize();return M.makeBasis(v2,v1,v3)};
 const dt0=new T.Vector3,rod=new T.Vector3,pie=new T.Vector3,eje=new T.Vector3,ade=new T.Vector3,Dh=new T.Quaternion,Dp=new T.Quaternion,U=new T.Quaternion;let hip0=new T.Quaternion;
 const A={E,pierna,alto:0,med:{},pon(){E.guarda();/* cadera con la que está sentado */m.updateMatrixWorld(true);B.Hip.b.getWorldQuaternion(q);m.getWorldQuaternion(q2).invert();hip0.copy(q2).multiply(q).multiply(q3.copy(B.Hip.q).invert())},quita(){E.devuelve()},
 paso(pul,w){pose(pul,PASOS,o);const mon=!!op.monta;E.limpia();m.getWorldQuaternion(ri).invert();const H=B.Hip,La=pierna;
  if(mon)Dh.copy(hip0);else eu(o.hp,o.hy+o.giro,o.hr,Dh);
  /* tronco: el giro se reparte entre cintura y espalda, dentro de lo que gira una espalda */
  const L3=LIM.tronco,tp=cl(o.tp,-12,L3[0]),ty=cl(o.ty,-L3[1],L3[1]),tr=cl(o.tr,-L3[2],L3[2]);
  pon(H,Dh);let ant=Dh;for(const n of["Waist","Spine01","Spine02"]){eu(tp/3,ty/3,tr/3,q);q2.copy(ant).multiply(q);pon(B[n],q2);ant=B[n].D}
  /* cabeza: mira a la cámara aunque el cuerpo se incline; el cuello pone la mitad */
  const K=LIM.cabeza,base=eu(0,mon?0:o.giro,0,q3);if(mon)base.copy(hip0);const kp=cl(o.kp,-K[1],K[1]),ky=cl(o.ky,-K[0],K[0]),kr=cl(o.kr,-K[2],K[2]);eu(kp,ky,kr,q);base.multiply(q);
  pon(B.NeckTwist01,q2.copy(ant).slerp(base,.4));B.NeckTwist02&&pon(B.NeckTwist02,q2.copy(ant).slerp(base,.65));pon(B.Head,q2.copy(ant).slerp(base,.95));
  /* cadera */
  H.P.copy(H.p);if(H.pa)H.pa.P.copy(H.pa.p);const giroY=o.giro*G,cg=C(giroY),sg=S(giroY);
  if(!mon){const x=o.x*La,z=o.z*La;H.P.x+=x*cg+z*sg;H.P.z+=z*cg-x*sg;H.P.y+=(o.y+o.alto)*La}
  for(const x of E.L)if(x!==H&&x.pa&&!x.puesto)x.D.copy(x.pa.D);
  if(!mon){B.Pelvis.D.copy(H.D);B.Pelvis.P.copy(B.Pelvis.off).applyQuaternion(H.D).add(H.P);
   const dest=l=>{const F=B[l+"_Foot"],g=l==="L"?1:-1,lx=F.p.x+(o["x"+l]*La),lz=F.p.z+o["z"+l]*La;return pie.set(lx*cg+lz*sg,F.p.y+(o["e"+l]+o.alto)*La,lz*cg-lx*sg)};
   /* si un pie queda lejos, baja la cadera: la pierna nunca se estira más de lo que mide */
   for(let v_=0;v_<2;v_++)for(const l of["L","R"]){const t=B[l+"_Thigh"];t.P.copy(t.off).applyQuaternion(H.D).add(B.Pelvis.P);dest(l);const mx=(D[l].a+D[l].b)*.997,hx=t.P.x-pie.x,hz=t.P.z-pie.z,h2=mx*mx-hx*hx-hz*hz,dy=t.P.y-pie.y-Math.sqrt(Math.max(.0001,h2));if(dy>0){H.P.y-=dy;B.Pelvis.P.y-=dy}}
   for(const l of["L","R"]){const g=l==="L"?1:-1,t=B[l+"_Thigh"],c=B[l+"_Calf"],f=B[l+"_Foot"],d=D[l];t.P.copy(t.off).applyQuaternion(H.D).add(B.Pelvis.P);dest(l);
    /* rodilla apuntando a donde mira el pie */
    const ay=(o.giro+g*6+o["a"+l]+o.hy*.4)*G;ade.set(S(ay),0,C(ay));dt0.subVectors(pie,t.P);const L0=dt0.length(),Lm=cl(L0,Math.sqrt(d.a*d.a+d.b*d.b+2*d.a*d.b*C(LIM.rodilla[1]*G)),(d.a+d.b)*.999);dt0.multiplyScalar(1/L0);
    const ca=(d.a*d.a+Lm*Lm-d.b*d.b)/(2*d.a*Lm),al=Math.acos(cl(ca,-1,1));eje.copy(ade).addScaledVector(dt0,-ade.dot(dt0)).normalize();
    rod.copy(dt0).multiplyScalar(C(al)).addScaledVector(eje,S(al));/* dirección del muslo */
    marco(Mr,d.muslo,Z);marco(Mn,rod,eje);Mn.multiply(Mr.transpose());q.setFromRotationMatrix(Mn);pon(t,q);
    c.P.copy(c.off).applyQuaternion(q).add(t.P);v.copy(t.P).addScaledVector(dt0,Lm).sub(c.P).normalize();
    const fr2=eje.addScaledVector(v,-eje.dot(v)).normalize();rod.copy(v);marco(Mr,d.pant,Z);marco(Mn,rod,ade.copy(fr2));Mn.multiply(Mr.transpose());q.setFromRotationMatrix(Mn);pon(c,q);
    /* tobillo: la suela queda plana; en el aire apunta un poco hacia abajo */
    eu(o["pu"+l],o.giro+g*2+o["a"+l]+o.hy*.4,0,q);pon(f,q);const k=B[l+"_KneeShareBone"];if(k)pon(k,q2.copy(t.D).slerp(c.D,.5));const tb=B[l+"_ToeBase"];if(tb)pon(tb,q)}}
  /* brazos */
  for(const l of["L","R"]){const g=l==="L"?1:-1,d=D[l],pe=B.Spine02.D,su_=lim("sube",o["s"+l]),ru=lim("rumbo",o["r"+l]),gi=lim("giro",o["g"+l]),co=lim("codo",o["c"+l]);
   /* clavícula: acompaña al brazo cuando pasa de la horizontal, como un hombro de verdad */
   eu(0,0,g*cl((su_-70)*.22,-2,16),q);Dp.copy(pe).multiply(q);pon(B[l+"_Clavicle"],Dp);
   const a=su_*G,r=ru*G;v.set(g*S(a)*C(r),-C(a),S(a)*S(r));U.setFromUnitVectors(d.brazo,v);U.premultiply(pe);pon(B[l+"_Upperarm"],U);
   /* giro del brazo: la mitad a medio brazo y entero en el codo; así la piel no se retuerce en el hombro */
   for(const[n,k]of[["_UpperarmTwist01",.5],["_UpperarmTwist02",1]]){const x=B[l+n];if(x){q.setFromAxisAngle(d.brazo,-g*gi*k*G);pon(x,q2.copy(U).multiply(q))}}
   q.setFromAxisAngle(d.brazo,-g*gi*G);q2.copy(U).multiply(q);const F=B[l+"_Forearm"];q.setFromAxisAngle(Y,-g*co*G);const f2=B[l+"_ElbowShareBone"];if(f2){q3.copy(q2).multiply(U.setFromAxisAngle(Y,-g*co*.5*G));pon(f2,q3)}
   q2.multiply(q);pon(F,q2);
   const ro=cl(o["p"+l],...LIM.mano);for(const[n,k]of[["_ForearmTwist01",.5],["_ForearmTwist02",1]]){const x=B[l+n];if(x){q.setFromAxisAngle(d.ante,-g*ro*k*G);pon(x,q3.copy(q2).multiply(q))}}
   q.setFromAxisAngle(d.ante,-g*ro*G);q2.multiply(q);q.setFromAxisAngle(Z,-g*lim("muneca",o["m"+l])*G);q2.multiply(q);pon(B[l+"_Hand"],q2)}
  for(const x of E.L)if(!x.puesto&&x.pa)x.D.copy(x.pa.D);
  /* dedos: se cierran hacia la palma */
  for(const f of dedos){const g=f.l==="L"?1:-1;const d=o["d"+f.l];f.pu?q.setFromAxisAngle(Y,g*(6+30*d)*G):q.setFromAxisAngle(Z,-g*(8+68*d)*f.k*G);f.x.D.copy(f.x.pa.D).multiply(q)}
  if(mon)for(const n in B)if(/^[LR]_(Thigh|Calf|Foot|Toe|Knee)|^(BoneRoot|Hip|Pelvis)$/.test(n))B[n].fijo=true;
  /* al modelo */
  for(const x of E.L){if(x.fijo)continue;q.copy(x.D).multiply(x.q);if(x.pa)q2.copy(x.pa.D).multiply(x.pa.q).invert();else{x.b.parent.getWorldQuaternion(q2);q2.premultiply(ri).invert()}q2.multiply(q);x.b.quaternion.copy(x.q0).slerp(q2,w)}
  if(!mon){const b=H.b.parent;b.updateWorldMatrix(true,false);mi.copy(m.matrixWorld).invert().multiply(b.matrixWorld).invert();v.copy(H.P).applyMatrix4(mi);H.b.position.copy(H.p0).lerp(v,w)}
  return o}};
 return A},

/* ---------- los dinosaurios: el cuerpo entero sigue el pulso con las patas apoyadas ---------- */
dino(m){const T=window.THREE,E=esqueleto(m,T,true),B=E.por;if(!B.Hips||!B.L_Hind1)return null;
 const q=new T.Quaternion,q2=new T.Quaternion,e=new T.Euler,v=new T.Vector3,ri=new T.Quaternion,mi=new T.Matrix4,Mr=new T.Matrix4,Mn=new T.Matrix4,v1=new T.Vector3,v2=new T.Vector3,v3=new T.Vector3,d=new T.Vector3,ej=new T.Vector3,mu=new T.Vector3,pie=new T.Vector3;
 const eu=(x,y,z,t)=>t.setFromEuler(e.set(x*G,y*G,z*G,"YXZ")),cuatro=!!B.L_Front1,H=B.Hips,alto=H.p.y,esp=E.L.filter(x=>/^(Spine\d|Chest)$/.test(x.n)),cue=E.L.filter(x=>/^Neck/.test(x.n)),col=E.L.filter(x=>/^Tail/.test(x.n));
 const patas=[];for(const l of["L","R"])for(const n of cuatro?["Hind","Front"]:["Hind"]){const a=B[l+"_"+n+"1"],b=B[l+"_"+n+"2"],c=B[l+"_"+n+"3"];if(!a||!b||!c)continue;const u=new T.Vector3().subVectors(c.p,a.p).normalize(),k=new T.Vector3().subVectors(b.p,a.p);k.addScaledVector(u,-k.dot(u));/* hacia dónde dobla su rodilla */
  if(k.length()<.02)k.set(0,0,n==="Hind"?1:-1).addScaledVector(u,-u.z*(n==="Hind"?1:-1));k.normalize();const dm=b.off.clone().normalize(),dp=c.off.clone().normalize();
  patas.push({l,n,a,b,c,k,dm,dp,A:b.off.length(),B:c.off.length(),r:a.p.distanceTo(c.p),g:l==="L"?1:-1,f:n==="Hind"?0:1})}
 const fino=cue.length?1/cue.length:0,larga=cue.length>2?.7:1.15,marco=(M,dd,k)=>{v1.copy(dd);v2.copy(k).addScaledVector(v1,-k.dot(v1)).normalize();v3.crossVectors(v1,v2);return M.makeBasis(v1,v2,v3)};
 const ac=(x,a,b,c)=>{eu(a,b,c,q);x.D.copy(x.pa.D).multiply(q);x.puesto=true;x.P.copy(x.off).applyQuaternion(x.pa.D).add(x.pa.P)};
 return{alto,patas,E,pon(){E.guarda()},quita(){E.devuelve()},
 paso(pul,w){const t=Math.max(0,pul)%LARGO,i=Math.floor(t/4),u=t-i*4;E.limpia();m.getWorldQuaternion(ri).invert();
  /* cuánto hay de cada paso (se funden de a poco) */
  const k=su((u-3.4)/.6),de=n=>(i===n?1-k:0)+((i+1)%4===n?k:0),a0=de(0),a1=de(1),a2=de(2),a3=de(3),bo=bote(t),la=lado(t+.5),l2=S(t*PI/2),br=brinco(t,2),fin=a3*su((u-2.9)/.5)*(i===3?1:0);
  const hop=a0*.22*br.v,x=(.15*a1*S(u*PI/2)+.07*a3*la+.04*a2*la)*alto,y=-(.05+.05*bo*(a1+a2+a3)+.09*a0*br.a)*alto;
  H.P.copy(H.p);if(H.pa)H.pa.D.identity();H.P.x+=x;H.P.y+=y+hop*alto;eu(-3*a0*br.v+2*bo,9*a2*la+6*a1*l2,(-6*a1-7*a3)*la,q);H.D.copy(q);H.puesto=true;
  const ne=esp.length;for(const s of esp)ac(s,(-2*a0*br.v+1.5*bo*a2-4*fin)/ne,(-8*a2*la-5*a1*l2)/ne,(5*a1+6*a3)*la/ne);
  /* cuello y cabeza: siguen la música y miran a la cámara; al final, rugido */
  for(const n of cue)ac(n,((7*bo-4)*(a1+a2)*larga-9*a0*br.v-13*fin+4*a3)*fino,(16*a1*S(u*PI/2-.5)+13*a3*lado(t+.25)*(1-fin)+9*a2*la)*fino*larga,(9*a3*la-7*a1*la)*fino*larga);
  if(B.Head)ac(B.Head,(11*S(t*2*PI)*(a2+.5*a1)-8*a0*br.v-13*fin),(8*a1*l2+4*a2*la+2*S(t*9*PI)*fin),(-9*a2-10*a3*(1-fin)+7*a1)*la);
  col.forEach((c,j)=>{const f=(j+1)/col.length;ac(c,-3*bo*f-4*a0*br.v+3*a0*br.a,(7+7*f)*S(t*PI-j*.55)*(a1+a2+a3*(1-.6*fin)+.5*a0),4*f*la*a3)});
  /* bracitos de los que corren en dos patas */
  if(!cuatro)for(const l of["L","R"]){const g=l==="L"?1:-1,b1=B[l+"_Arm1"],b2=B[l+"_Arm2"],b3=B[l+"_Arm3"];if(!b1)continue;const s=S(t*2*PI+(g>0?0:PI));ac(b1,-22-10*s*(a1+a2)-20*a0*br.v-22*fin-12*a3,0,g*(8+12*a0*br.v+10*fin));b2&&ac(b2,-16-10*s*(a1+a2)-8*fin,0,0);b3&&ac(b3,8*s,0,0)}
  for(const z of E.L)if(!z.puesto){if(z.pa){z.D.copy(z.pa.D);z.P.copy(z.off).applyQuaternion(z.pa.D).add(z.pa.P)}else z.P.copy(z.p)}
  /* patas: apoyadas en su lugar; se levantan de a una (en cuatro patas, en diagonal) */
  for(const p of patas){const tu=(Math.floor(t)+(p.l==="L"?0:1)+p.f)%2===0,s=tu?S(cl(fr(t)/.7,0,1)*PI):0,sube=(cuatro?.18:.24)*s*(a2+.55*a1+.3*a3*(1-fin))+hop;
   p.a.P.copy(p.a.off).applyQuaternion(p.a.pa.D).add(p.a.pa.P);pie.copy(p.c.p);pie.y+=sube*alto;pie.z+=.04*alto*s*a2;d.subVectors(pie,p.a.P);const L0=d.length(),Lm=cl(L0,p.r*.62,(p.A+p.B)*.998);d.multiplyScalar(1/L0);
   const al=Math.acos(cl((p.A*p.A+Lm*Lm-p.B*p.B)/(2*p.A*Lm),-1,1));ej.copy(p.k).addScaledVector(d,-p.k.dot(d)).normalize();mu.copy(d).multiplyScalar(C(al)).addScaledVector(ej,S(al));
   marco(Mr,p.dm,p.k);marco(Mn,mu,ej);Mn.multiply(Mr.transpose());p.a.D.setFromRotationMatrix(Mn);p.b.P.copy(p.b.off).applyQuaternion(p.a.D).add(p.a.P);v.copy(p.a.P).addScaledVector(d,Lm).sub(p.b.P).normalize();
   marco(Mr,p.dp,p.k);mu.copy(v);marco(Mn,mu,ej);Mn.multiply(Mr.transpose());p.b.D.setFromRotationMatrix(Mn);p.c.D.identity();eu(12*s*(a2+a1*.5)+16*a0*br.v,0,0,p.c.D);p.c.puesto=p.b.puesto=p.a.puesto=true}
  for(const z of E.L)if(!z.puesto&&z.pa)z.D.copy(z.pa.D);
  for(const z of E.L){q.copy(z.D).multiply(z.q);if(z.pa)q2.copy(z.pa.D).multiply(z.pa.q).invert();else{z.b.parent.getWorldQuaternion(q2);q2.premultiply(ri).invert()}q2.multiply(q);z.b.quaternion.copy(z.q0).slerp(q2,w)}
  const b=H.b.parent;b.updateWorldMatrix(true,false);mi.copy(m.matrixWorld).invert().multiply(b.matrixWorld).invert();v.copy(H.P).applyMatrix4(mi);H.b.position.copy(H.p0).lerp(v,w)}}}};
})();
