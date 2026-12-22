const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
module.exports=async function(){const s=http.createServer((q,res)=>{const f=path.join('/tmp/mt',decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'application/octet-stream'});res.end(d)}})}).listen(0);
const port=s.address().port;const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:900,height:600}});
pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('console',m=>{if(m.type()=='error')console.log(m.text())});
await pg.goto('http://localhost:'+port+'/place.html');await pg.waitForFunction('window.ready',null,{timeout:90000});
return{pg,close:async()=>{await b.close();s.close()}}};
