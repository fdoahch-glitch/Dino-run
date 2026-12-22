(async()=>{const {pg,close}=await require('./pl.cjs')();
const P={S:.86,x:0,y:0,foot:-15,splay:0,z:.3,seat:.05,abd:62.92,thigh:-48.64,calf:95.99,lean:14.89,armF:-76.95,armD:49.93,elb:12.97,duckLean:28};

const d=await pg.evaluate(p=>window.poseDump(p),P);d.P=P;{const r=await pg.evaluate(p=>window.evalP(p),P);console.log(JSON.stringify({sum:r.sum,worst:r.worst,yTop:r.yTop}))}require('fs').writeFileSync('/tmp/mt/pose.json',JSON.stringify(d));console.log(Object.keys(d.q).length,d.parent,d.rel.map(x=>+x.toFixed(3)).join(','));
await close()})()
