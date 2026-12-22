(async()=>{const {pg,close}=await require('./pl.cjs')();
const P=JSON.parse(require('fs').readFileSync('pose.json')).P;
const a=await pg.evaluate(p=>window.anchors(p),P);require('fs').writeFileSync('anchors.json',JSON.stringify(a));console.log(JSON.stringify(a));await close()})()
