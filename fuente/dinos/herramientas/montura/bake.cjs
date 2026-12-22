const {NodeIO}=require('@gltf-transform/core'),{ALL_EXTENSIONS}=require('@gltf-transform/extensions'),{mergeDocuments}=require('@gltf-transform/functions');
const fs=require('fs');const {mat4,vec3}=require('gl-matrix');const AN=JSON.parse(fs.readFileSync('anchors.json'));
const mul=(a,b)=>{const o=new Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
(async()=>{
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const dino=await io.read('n_chile.glb'),alan=await io.read('Alan_Principal_liviano.glb');
const pose=JSON.parse(fs.readFileSync('pose.json'));
for(const a of alan.getRoot().listAnimations())a.dispose();
const aSkin=alan.getRoot().listSkins()[0];const joints=new Set(aSkin.listJoints());
const aRoot=alan.getRoot().listScenes()[0].listChildren()[0];
for(const j of joints){const q=pose.q[j.getName()];if(q)j.setRotation(q)}
const dSpine=dino.getRoot().listNodes().find(n=>n.getName()===pose.parent);const dHead=dino.getRoot().listNodes().find(n=>n.getName()==='Head');
const dScene=dino.getRoot().listScenes()[0];
const nameOf=new Map([...joints].map(j=>[j.getName(),j]));
const map=mergeDocuments(dino,alan);
for(const s of dino.getRoot().listScenes())if(s!==dScene)s.dispose();
const arm=map.get(aRoot);
for(const p of dScene.listChildren())if(p===arm)dScene.removeChild(arm);
arm.getParentNode&&arm.getParentNode()&&arm.getParentNode().removeChild(arm);
const local=arm.getMatrix();arm.setMatrix(mul(pose.rel,local));
dSpine.addChild(arm);
// Agacharse: Alan se inclina hacia adelante (Spine01/Spine02/Head)
const duck=dino.getRoot().listAnimations().find(a=>a.getName()==='Duck');
const buf=dino.getRoot().listBuffers()[0];
for(const n of Object.keys(pose.duck)){const node=map.get(nameOf.get(n));
 const inp=dino.createAccessor().setType('SCALAR').setArray(new Float32Array([0,.5])).setBuffer(buf);
 const q=pose.duck[n];const out=dino.createAccessor().setType('VEC4').setArray(new Float32Array([...q,...q])).setBuffer(buf);
 const sm=dino.createAnimationSampler().setInput(inp).setOutput(out).setInterpolation('LINEAR');
 const ch=dino.createAnimationChannel().setTargetNode(node).setTargetPath('rotation').setSampler(sm);
 duck.addSampler(sm);duck.addChannel(ch)}

// ---- accesorios de cuero como en el Alan del dinosaurio azul: silla, cabezada y riendas ----
const leather=dino.createMaterial('cuero').setBaseColorFactor([.34,.19,.09,1]).setRoughnessFactor(.78).setMetallicFactor(0);
const dark=dino.createMaterial('cuero_oscuro').setBaseColorFactor([.2,.11,.05,1]).setRoughnessFactor(.8).setMetallicFactor(0);
function mk(name,pos,nor,idx,mat,extra){const P=dino.createPrimitive().setMaterial(mat)
 .setAttribute('POSITION',dino.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buf))
 .setAttribute('NORMAL',dino.createAccessor().setType('VEC3').setArray(new Float32Array(nor)).setBuffer(buf))
 .setIndices(dino.createAccessor().setType('SCALAR').setArray(new Uint16Array(idx)).setBuffer(buf));
 if(extra){P.setAttribute('JOINTS_0',dino.createAccessor().setType('VEC4').setArray(new Uint8Array(extra.j)).setBuffer(buf)).setAttribute('WEIGHTS_0',dino.createAccessor().setType('VEC4').setArray(new Float32Array(extra.w)).setBuffer(buf))}
 return dino.createMesh(name).addPrimitive(P)}
function ellipsoid(rx,ry,rz,nu=18,nv=10){const pos=[],nor=[],idx=[];for(let j=0;j<=nv;j++){const th=Math.PI*j/nv;for(let i=0;i<=nu;i++){const ph=2*Math.PI*i/nu;const x=Math.sin(th)*Math.cos(ph),y=Math.cos(th),z=Math.sin(th)*Math.sin(ph);pos.push(x*rx,y*ry,z*rz);const n=[x/rx,y/ry,z/rz],l=Math.hypot(...n);nor.push(n[0]/l,n[1]/l,n[2]/l)}}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;idx.push(a,b,a+1,b,b+1,a+1)}return{pos,nor,idx}}
function torus(R,r,sx,sy,nu=28,nv=8){const pos=[],nor=[],idx=[];for(let i=0;i<=nu;i++){const u=2*Math.PI*i/nu;for(let j=0;j<=nv;j++){const v=2*Math.PI*j/nv;const cx=Math.cos(u)*R,cy=Math.sin(u)*R;const nx=Math.cos(v)*Math.cos(u),ny=Math.cos(v)*Math.sin(u),nz=Math.sin(v);
  pos.push((cx+r*nx)*sx,(cy+r*ny)*sy,r*nz);nor.push(nx/sx,ny/sy,nz);}}
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1)}return{pos,nor,idx}}
function addPart(parent,name,g,mat,t,rot){const n=dino.createNode(name).setMesh(mk(name,g.pos,g.nor,g.idx,mat));n.setTranslation(t);if(rot)n.setRotation(rot);parent.addChild(n);return n}
const S=AN.seatS;
// silla: asiento, rollo trasero y pomo delantero (nodo hijo de Spine1: sigue al cuerpo)
const sad=dino.createNode('silla');dSpine.addChild(sad);sad.setTranslation([S[0],S[1]-.012,S[2]]);
addPart(sad,'asiento',ellipsoid(.115,.022,.15),leather,[0,0,0]);
addPart(sad,'rollo',ellipsoid(.105,.038,.03),dark,[0,.022,-.15]);
addPart(sad,'pomo',ellipsoid(.032,.035,.03),dark,[0,.026,.13]);
// cabezada: cinchas alrededor del hocico, la frente y anillos laterales (hijos del hueso Head)
const hd=dino.createNode('cabezada');dHead.addChild(hd);
addPart(hd,'naricera',torus(.06,.0075,1.0,.85),dark,[0,0,.11]);
addPart(hd,'frontal',torus(.075,.0075,1.0,.9),dark,[0,0,.015]);
const ringL=[.078,-.012,.075];
for(const sx of[1,-1])addPart(hd,'anillo'+sx,torus(.014,.004,1,1,16,6),leather,[sx*ringL[0],ringL[1],ringL[2]],[0,.7071068,0,.7071068]);
// riendas: tubos con piel de 2 huesos (Spine1 en la mano -> Head en el anillo), con un poco de holgura
const wS=dSpine.getWorldMatrix(),wH=dHead.getWorldMatrix();const toW=(m,p)=>{const o=vec3.create();vec3.transformMat4(o,p,m);return o};
const ibm=m=>{const o=mat4.create();mat4.invert(o,m);return Array.from(o)};
const skin=dino.createSkin('riendas').addJoint(dSpine).addJoint(dHead).setInverseBindMatrices(dino.createAccessor().setType('MAT4').setArray(new Float32Array([...ibm(wS),...ibm(wH)])).setBuffer(buf));
const rp=[],rn=[],ri=[],rj=[],rw=[];let vc=0;
for(const [hand,sx] of[[AN.handLS,1],[AN.handRS,-1]]){const a=toW(wS,hand),b=toW(wH,[sx*ringL[0],ringL[1],ringL[2]]);const N=14,R=.0055,SEG=6;
 const path=[];for(let k=0;k<=N;k++){const t=k/N,sn=Math.sin(Math.PI*t);path.push([a[0]+(b[0]-a[0])*t+sx*.045*sn,a[1]+(b[1]-a[1])*t-.012*sn+.01*sn,a[2]+(b[2]-a[2])*t])}
 for(let k=0;k<=N;k++){const p=path[k],q=path[Math.min(N,k+1)],o=path[Math.max(0,k-1)];const d=vec3.normalize(vec3.create(),vec3.sub(vec3.create(),q,o));
  const up=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];const u=vec3.normalize(vec3.create(),vec3.cross(vec3.create(),d,up)),v=vec3.cross(vec3.create(),d,u);
  const t=k/N,wh=t*t*(3-2*t);
  for(let s=0;s<=SEG;s++){const ph=2*Math.PI*s/SEG,c=Math.cos(ph),sn=Math.sin(ph);const nx=u[0]*c+v[0]*sn,ny=u[1]*c+v[1]*sn,nz=u[2]*c+v[2]*sn;rp.push(p[0]+nx*R,p[1]+ny*R,p[2]+nz*R);rn.push(nx,ny,nz);rj.push(0,1,0,0);rw.push(1-wh,wh,0,0)}}
 for(let k=0;k<N;k++)for(let s=0;s<SEG;s++){const A=vc+k*(SEG+1)+s,Bn=A+SEG+1;ri.push(A,Bn,A+1,Bn,Bn+1,A+1)}vc+=(N+1)*(SEG+1)}
const reinNode=dino.createNode('riendas').setMesh(mk('riendas',rp,rn,ri,dark,{j:rj,w:rw})).setSkin(skin);
dino.getRoot().listScenes()[0].addChild(reinNode);
dino.getRoot().listScenes()[0].setName('Scene');
{const bs=dino.getRoot().listBuffers();const b0=bs[0];for(const a of dino.getRoot().listAccessors())a.setBuffer(b0);for(const b of bs.slice(1))b.dispose();}
await io.write('out/n_chile_alan.glb',dino);
console.log('ok',fs.statSync('out/n_chile_alan.glb').size);
})().catch(e=>{console.error(e);process.exit(1)});
