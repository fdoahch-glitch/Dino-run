const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
exports.servir=(dir,port)=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(dir,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.css')?'text/css':'application/octet-stream'});a.end(b)})}).listen(port,()=>r(s))});
exports.INIT=()=>{
 const T=window.__T={oculta:false,raf:0,gl:0,frames:0,ints:new Map,intRun:0,noDraw:true,q:[]};
 const D=Document.prototype;Object.defineProperty(D,'hidden',{configurable:true,get(){return T.oculta}});Object.defineProperty(D,'visibilityState',{configurable:true,get(){return T.oculta?'hidden':'visible'}});
 const r0=window.requestAnimationFrame.bind(window);const pend=new Map;let n=0;
 window.requestAnimationFrame=cb=>{const id=++n;pend.set(id,cb);if(T.oculta)T.q.push(id);else r0(t=>{const f=pend.get(id);if(!f)return;if(T.oculta){T.q.push(id);return}pend.delete(id);T.raf++;f(t)});return id};
 window.cancelAnimationFrame=id=>pend.delete(id);
 T.ver=h=>{T.oculta=h;document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));if(!h){const q=T.q;T.q=[];for(const id of q)r0(t=>{const f=pend.get(id);if(f){pend.delete(id);T.raf++;f(t)}})}};
 const si=window.setInterval.bind(window),ci=window.clearInterval.bind(window);
 window.setInterval=(f,ms,...a)=>{const id=si(function(){T.intRun++;return f.apply(this,arguments)},ms,...a);T.ints.set(id,ms);return id};window.clearInterval=id=>{T.ints.delete(id);ci(id)};
 for(const P of [WebGL2RenderingContext.prototype,WebGLRenderingContext.prototype])for(const k of['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const o=P[k];if(!o)continue;P[k]=function(){T.gl++;if(!T.noDraw)return o.apply(this,arguments)}}
 const AC=window.AudioContext;T.acs=[];window.AudioContext=class extends AC{constructor(...a){super(...a);T.acs.push(this)}};
 navigator.vibrate=()=>{T.vib=(T.vib||0)+1;return true};
};
exports.abrir=async(url,o={})=>{const b=o.b||await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--js-flags=--expose-gc','--disable-features=WebRtcHideLocalIpsWithMdns']});const c=o.c||await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:o.dpr||.5,hasTouch:true,isMobile:true});
 const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push('ERR '+e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')p.errs.push(m.type()+' '+m.text().slice(0,200))});
 await p.addInitScript(exports.INIT);if(o.init)for(const i of [].concat(o.init))await p.addInitScript(i);await p.goto(url);return{b,c,p}};
exports.w=ms=>new Promise(r=>setTimeout(r,ms));
exports.gs=p=>p.evaluate(()=>({...window.drGameState&&drGameState(),pz:!document.getElementById('pz')?.hidden,cd:document.getElementById('pz')?.classList.contains('cd'),ac:__T.acs.map(a=>a.state)}));
