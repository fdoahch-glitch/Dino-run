const {NodeIO}=require('@gltf-transform/core'),{ALL_EXTENSIONS}=require('@gltf-transform/extensions'),{mergeDocuments}=require('@gltf-transform/functions');
const fs=require('fs');
const mul=(a,b)=>{const o=new Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
(async()=>{
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const dino=await io.read('n_chile.glb'),alan=await io.read('Alan_Principal_liviano.glb');
const pose=JSON.parse(fs.readFileSync('pose.json'));
for(const a of alan.getRoot().listAnimations())a.dispose();
const aSkin=alan.getRoot().listSkins()[0];const joints=new Set(aSkin.listJoints());
const aRoot=alan.getRoot().listScenes()[0].listChildren()[0];
for(const j of joints){const q=pose.q[j.getName()];if(q)j.setRotation(q)}
const dSpine=dino.getRoot().listNodes().find(n=>n.getName()===pose.parent);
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
dino.getRoot().listScenes()[0].setName('Scene');
{const bs=dino.getRoot().listBuffers();const b0=bs[0];for(const a of dino.getRoot().listAccessors())a.setBuffer(b0);for(const b of bs.slice(1))b.dispose();}
await io.write('out/n_chile_alan.glb',dino);
console.log('ok',fs.statSync('out/n_chile_alan.glb').size);
})().catch(e=>{console.error(e);process.exit(1)});
