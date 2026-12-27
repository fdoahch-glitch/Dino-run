import base64,sys,re
src='/tmp/dr/src/Elgrandinorun_pista_HD.html'
s=open(src,encoding='utf-8').read()
def rep(old,new,count=1):
    global s
    n=s.count(old)
    assert n==count,(old[:60],n)
    s=s.replace(old,new)
alan=open('/tmp/dr/build/alan_inmodule.js').read()
# 1 CHI_H + getters
rep('const CHI_H={atacamatitan:1.75,','window.drGet=()=>({T,sc,pools,state,paused,speed,spI,clock,WIN});\nconst CHI_H={alan:2.98,atacamatitan:1.75,')
rep('arr.push({nm,m,g,mf})','m.userData.drNm=nm;m.userData.drW=w;if(mf){mf.userData.drNm=nm;mf.userData.drW=w;mf.userData.drFar=1}arr.push({nm,m,g,mf})')
# 2 atacama damping of tail/neck sway
# 2 (8-dic) dinos nuevos: Correr/Agacharse/Saltar mezclados (antes: amortiguación del Atacama viejo)
import re as _re
_i=s.index('step(a,duck){if(lc===null)lc=clock;');_j=s.index('R.mix.update(dt)}};',_i)+len('R.mix.update(dt)}};')
s=s[:_i]+open('/tmp/dr/build/dinos_step.js',encoding='utf-8').read().strip()+s[_j:]
# 3 atacama size
rep('const f=[1,1.4,1.5,1.44,1,1,1][i]','const f=[1,1.0,1.5,1.44,1,1,1][i]')
# 4 alan builder
rep('\n return D}\nfunction gonGLB(){','\n return D}\n'+alan+'\nfunction gonGLB(){')
# 5 SP[0] = Alan
rep('const SP=[{n:"Cl\\xE1sico",f:"Dino cl\\xE1sico",b:()=>buildDino(),pk:{}}','const SP=[{n:"Alan",f:"Alan, el explorador",b:()=>alanDino(()=>buildDino()),pk:{}}')
# 6 meteor hook
rep('if(o)o.alt=30}','if(o){o.alt=30;try{window.drOnMeteor&&window.drOnMeteor(o)}catch(e){}}}')
# 7 fossil collect hook
rep('const _co=collect;collect=function(o){const k=o.k||"egg",p=pet(),m=x2>0?2:1;_co(o);','const _co=collect;collect=function(o){const k=o.k||"egg",p=pet(),m=x2>0?2:1;_co(o);if(k==="fossil"&&window.drOnFossil)try{window.drOnFossil(o)}catch(e){console.warn(e)}')
# 8 start hook
rep('start=function(){_st();ended=false;runGold=runFos=runCh=0}','start=function(){_st();ended=false;runGold=runFos=runCh=0;try{window.drOnStart&&window.drOnStart()}catch(e){}}')
# 9 end hook
rep('function endRun(){if(ended)return;ended=true;const s=score(),tm=[];','function endRun(){if(ended)return;ended=true;const s=score(),tm=[];try{window.drOnEnd&&window.drOnEnd(s)}catch(e){console.warn(e)}')
# 10 bitacora: fossil discovered when found on the track
rep('ok2=isB?ok(dd):n>=req,lbl=isB?needTxt(dd):"🦴 "+req','ok2=isB?ok(dd):(window.drFosHas?window.drFosHas(+q.dataset.qf):n>=req),lbl=isB?needTxt(dd):"Búscalo"')
# 11 shop palette (home colors: sky, leaves, wood, gold, cream)
shopcss=(':root{--amber:#7cc242;--sand:#fff6dc;--sandb:#8fc35a}'
 'body{background:linear-gradient(#5ec0f2,#a8e0f7 20%,#7cc64f 52%,#2f7a2a)!important}'
 'header{background:linear-gradient(#3f8a2a,#245f1a)!important;border-bottom-color:#173d10!important}'
 '.tab{background:linear-gradient(#fffbf0,#f4eed6)!important;border-color:#8fc35a!important;box-shadow:0 0 0 3px #2f6a1e,0 8px 14px #0004,inset 0 0 18px #c8e0a855!important}'
 'nav button,#x{background:linear-gradient(#8a5a2e,#5f3b1b)!important}'
 '.pill{background:#173d10!important;border-color:#ffd84b!important}'
 '#info{background:linear-gradient(#4f9a2a,#2f6a1e)!important}'
 '.img{box-shadow:0 3px 8px #0003!important}.it.sel .img{outline-color:#5ec0f2!important;box-shadow:0 0 12px 3px #5ec0f2aa!important}')
rep('<\\/style><\\/head>',shopcss+'<\\/style><\\/head>')
# 12 typos in piece names (code text only)
for a,b in [('Exquirla','Esquirla'),('P\\u00fallida','Pulida'),('Púllida','Pulida'),('Crisal ','Cristal ')]:
    s=s.replace(a,b)
# 13b (quitado: era solo para PC)
rep('if(spI===0||spI===6||!SP[spI]||!SP[spI].b)spI=1;','if(spI===6||!SP[spI]||!SP[spI].b)spI=0;')
# 14 visibilidad robusta (al inicio del <head>) + selector directo de dino
rep('<head><meta charset="utf-8">','<head><meta charset="utf-8">\n<script id="drVisFix">'+open('/tmp/dr/build/prelude.js').read()+'</script>\n<script id="drVibraJS">'+open('/tmp/dr/build/vibra.js').read()+'</script>\n<script id="drMedidor">'+open('/tmp/dr/build/medidor.js').read()+'</script>')
rep('function setSp(i,quiet){','window.drSetSp=i=>setSp(i);function setSp(i,quiet){')
# 15 configuración global + economía balanceada + ajustes
import json as _json
EDITOR='--editor' in sys.argv
if EDITOR: sys.argv.remove('--editor')
rep('<script id="drVisFix">','<script src="cambios_editor.js"></script>\n<script id="drCfgJS">'+open('/tmp/dr/build/cfg.js').read()+'</script>\n<script id="drVisFix">')
for _ in range(5): pass
rep('PK.jump=12.5;PK.lives=3','',5)
rep('SV.eggs=Math.max(SV.eggs,999)','SV.eggs=Math.max(SV.eggs,9999);SV.gold=Math.max(SV.gold|0,500)')
rep('if(Math.random()<.12)put(["magnet"','if(Math.random()<window.DR_CFG.economia.powerUp*(window.drUpgMul?window.drUpgMul("suerte"):1))put(["magnet"')
rep('if(Math.random()<.1)put2("gegg"','if(Math.random()<window.DR_CFG.economia.huevoDorado)put2("gegg"')
rep('else if(r<.58&&lives<3)put("relic"','else if(r<.55+window.DR_CFG.economia.reliquia&&lives<3)put("relic"')
rep('lives=Math.min(5,lives+1);beep(700','lives=Math.min(window.DR_CFG.economia.vidasMax,lives+1);beep(700')
rep('const score=()=>Math.floor(dist)+eggsN*10+bonus','const score=()=>Math.floor((Math.floor(dist)+eggsN*10+bonus)*(window.drDifMul?window.drDifMul("mulPuntaje"):1))')
rep('if(p==="m5")eggsN=Math.round(eggsN*1.1)','if(p==="m5"){}')
rep('if(p==="m13")eggsN=Math.round(eggsN*1.2)','if(p==="m13"){}')
rep('if(p==="m15")eggsN=Math.round(eggsN*1.1)','if(p==="m15"){}')
rep('const DR_REVIVE_COST=100','let DR_REVIVE_COST=100')
rep('SV.coins=wallet-DR_REVIVE_COST;','SV.coins=wallet-DR_REVIVE_COST;window.drReviveUsed&&window.drReviveUsed();')
rep('drRunTok++;if(window.drResetFx)window.drResetFx();','drRunTok++;window.drReviveReset&&window.drReviveReset();window.drStartPerks&&window.drStartPerks();if(window.drResetFx)window.drResetFx();')
rep('- Avisos de fósiles nuevos de la bitácora al terminar una carrera. */\n(()=>{','- Avisos de fósiles nuevos de la bitácora al terminar una carrera. */\n'+open('/tmp/dr/build/eco_inmodule.js').read()+open('/tmp/dr/build/mejoras_inmodule.js').read()+'\n(()=>{')
rep('let drCfg=(()=>{try{localStorage.removeItem(drEdKey);localStorage.removeItem(drEdPK)}catch(_){}return{g:{},w:{}}})();','let drCfg=(()=>{try{const v=JSON.parse(localStorage.getItem(drEdKey)||"null");if(v&&v.w&&v.g)return v}catch(_){}return{g:{},w:{}}})();window.drWorldEdCfg=()=>drCfg;')
_shopcode=_json.dumps(open('/tmp/dr/build/shop_iframe.js',encoding='utf-8').read())[1:-1].replace('</','<\\/')
rep('\\naddEventListener(\\"resize\\",layout);','\\n'+_shopcode+'\\naddEventListener(\\"resize\\",layout);')
rep('"Pieza de colección"]];\nvar PETMAP=','"Pieza de colección"]];\n'+open('/tmp/dr/build/shop_outer.js').read()+'var PETMAP=')
# 13 GLBs + fixes script at the end
def glb(id,path):
    return '\n<script type="application/octet-stream" id="'+id+'">'+base64.b64encode(open(path,'rb').read()).decode()+'</script>'
s+=glb('drChi_alan','/tmp/dr/glb/f_alan_principal.glb')
# 13-dic: Alan sobre el Chilesaurio y sobre el Velocirraptor (elegibles en el inicio)
s+=glb('drHero_alan','/tmp/dr/build/heroes/alan.glb')
s+=glb('drHero_raptor','/tmp/dr/build/heroes/raptor.glb')
# 13b (8-dic) los 5 dinosaurios chilenos nuevos (esqueleto y animaciones propias: fuente/dinos)
for _k,_f in (('tripo','chile'),('stego','stego'),('meshy','arackar'),('atacamatitan','ata'),('gonkoken','gonk')):
    _a=s.index('<script type="application/octet-stream" id="drChi_'+_k+'">');_b=s.index('</script>',_a)
    s=s[:_a]+'<script type="application/octet-stream" id="drChi_'+_k+'">'+base64.b64encode(open('/tmp/dr/build/dinos/n_'+_f+'.glb','rb').read()).decode()+s[_b:]
s=s.replace('*(k==="atacamatitan"?-1:1);/* su hueso "Head" quedó en la cola al riggear */',';')
rep('flip:d==="atacamatitan"','flip:false')

# 13c (8-dic) mientras se lee el GLB no se muestra otro dino (antes: figura vieja; Chilesaurus y Gonkoken fallaban porque glbDino quedó tapado por el de Alan)
rep('const SP=[{n:"Alan"','const drPH=()=>({g:new T.Group,legs:[new T.Object3D,new T.Object3D],tail:new T.Group});const SP=[{n:"Alan"')
for _o in ('chiDino("atacamatitan",()=>buildDino())','chiDino("meshy",()=>sauro({skin:13214026,belly:15785896,stripe:6965788,s:.56,nk:1.3,w:.86}))','chiDino("stego",()=>steg2({skin:7031610,belly:12098170,plate:3811874,blade:14075034,s:.9}))','chiDino("tripo",()=>chiGLB())','chiDino("gonkoken",()=>gonGLB())'):
    rep(_o,_o.split(',')[0]+',drPH)')

# 13d (8-dic) imágenes con los dinos nuevos: Mi Perfil (Mis Dinosaurios), Bitácora, carrusel de fichas y respaldo 2,5D
import re as _re2,json as _js2
def _wb(f):return 'data:image/webp;base64,'+base64.b64encode(open('/tmp/dr/build/dinos/arte/'+f,'rb').read()).decode()
from PIL import Image as _Im
_i=s.index('id="drArtScreensJS"');_j=s.index('</script>',_i);_blk=s[_i:_j]
for _k,_f in (('p','perfil.webp'),('b','bitacora.webp')):
    _blk,_n=_re2.subn(r'([{,])'+_k+r':"data:image/webp;base64,[^"]+"',lambda m:m.group(1)+_k+':"'+_wb(_f)+'"',_blk);assert _n==1,_k
s=s[:_i]+_blk+s[_j:]
_i=s.index('window.DR_TH7=[');_j=s.index('];',_i)
s=s[:_i]+'window.DR_TH7='+_js2.dumps([_wb('th7_%d.webp'%k) for k in range(5)])[:-1]+s[_j:]
_i=s.index('id="drFichasJS"');_j=s.index('</script>',_i);_blk=s[_i:_j]
_D={'chilesaurus':'chile','stegouros':'stego','arackar':'arackar','atacamatitan':'ata','gonkoken':'gonk'}
_a=_blk.index('"dino": {');_b=_blk.index('}',_a)
_blk=_blk[:_a]+'"dino": '+_js2.dumps({k:_wb('dino_%s.webp'%v) for k,v in _D.items()})[:-1]+_blk[_b:]
_a=_blk.index('"size": {');_b=_blk.index('}',_a)
_blk=_blk[:_a]+'"size": '+_js2.dumps({k:list(_Im.open('/tmp/dr/build/dinos/arte/dino_%s.webp'%v).size) for k,v in _D.items()})[:-1]+_blk[_b:]
_a=_blk.index('"thumb": [');_b=_blk.index(']',_a)
_blk=_blk[:_a]+'"thumb": '+_js2.dumps([_wb('thumb_%d.webp'%k) for k in range(5)])[:-1]+_blk[_b:]
for _d in ('4:{img:"chilesaurus"','3:{img:"stegouros"','2:{img:"arackar"','1:{img:"atacamatitan"','5:{img:"gonkoken"'):
    _a=_blk.index(_d);_b=_blk.index('}',_a);_e=_blk[_a:_b]
    _e=_re2.sub(r'ax:[^,]+,ay:[^,]+,head:\[[^\]]*\],tail:\[[^\]]*\],ha:[^,]+,ta:[^,}]+','ax:.5,ay:.985,head:[0,0,0,1],tail:[1,0,1,1],ha:0,ta:0',_e)
    _blk=_blk[:_a]+_e+_blk[_b:]
s=s[:_i]+_blk+s[_j:]
rep('arackar:{face:-1,w:1.0},atacamatitan:{face:-1,w:1.0}','arackar:{face:-1,w:.6,dy:4},atacamatitan:{face:-1,w:.86}')
# agacharse: ahora lo hace la animación (antes se aplastaba el modelo)
rep('({1:.34,2:.36,3:.22,4:.3,5:.15,6:.36}[spI]||0)','({1:.05,2:.04,3:.04,4:.05,5:.04,6:.36}[spI]||0)')
s+=glb('drChi_ptero','/tmp/dr/glb/f_ptero.glb')
# 17 mejoras del informe: ranking por dificultad, jefe por mundo, errores de escritura
rep('SV.rank.push({s,w:WIN,d:SP[spI].n});SV.rank.sort((a,b)=>b.s-a.s);SV.rank=SV.rank.slice(0,10);','SV.rank.push({s,w:WIN,d:SP[spI].n,df:window.drDifNow(),t:Date.now()});SV.rank=window.drRankTrim(SV.rank);')
rep('return(SV.rank||[]).map(r=>({n:me,s:r.s,w:r.w,d:r.d}))','const F=window.drRkDif||window.drDifNow();return(SV.rank||[]).filter(r=>F==="todas"||(r.df||"easy")===F).map(r=>({n:me,s:r.s,w:r.w,d:r.d,df:r.df||"easy"}))')
rep('nm=\'<div class="rkNm">\'+drRkEsc(r.n)+"</div>"','nm=\'<div class="rkNm">\'+drRkEsc(r.n)+(r.df?"<small>"+({easy:"Fácil",medium:"Medio",hard:"Difícil",extreme:"Extremo"}[r.df]||r.df)+(window.drTituloNow&&window.drTituloNow()?" · "+drRkEsc(window.drTituloNow()):"")+"</small>":"")+"</div>"')
rep(':"Actualizado "+hh(d.getHours())+":"+hh(d.getMinutes())+":"+hh(d.getSeconds());',':"Actualizado "+hh(d.getHours())+":"+hh(d.getMinutes())+":"+hh(d.getSeconds());if(tab==="solo"&&window.drRkChips)window.drRkChips(body);')
rep('function drRkDraw(){','window.drRkDraw=()=>drRkDraw();function drRkDraw(){')
rep('const l=(SV.rank||[]).map(r=>({s:r.s,w:r.w,d:r.d}))','const l=(SV.rank||[]).filter(r=>(r.df||"easy")===window.drDifNow()).map(r=>({s:r.s,w:r.w,d:r.d}))')
rep('pT+=dt;if(chSt===0){chT-=dt;','pT+=dt;window.drFrameTick&&window.drFrameTick(dt);if(chSt===0){chT-=dt;')
rep('coinsN+=25;runCh++;toast("El depredador se pierde. +25 monedas")','coinsN+=25;runCh++;(window.drBossEsc&&window.drBossEsc())||toast("El depredador se pierde. +25 monedas")')
s=s.replace('Exquirla','Esquirla').replace('Crisal de Poder','Cristal de Poder').replace('Púllida','Pulida').replace('P\\u00fallida','Pulida').replace('P\\xFAllida','Pulida')
# 18 pantallas pintadas: que se sincronicen aunque el visor diga que la página está oculta (visor de Claude en Android)
_n=s.count('setInterval(()=>{if(document.hidden)return;')+s.count('setInterval(function(){if(document.hidden)return;')+s.count('setInterval(()=>{if(!document.hidden)sync()},250)')
s=s.replace('setInterval(()=>{if(document.hidden)return;','setInterval(()=>{').replace('setInterval(function(){if(document.hidden)return;','setInterval(function(){').replace('setInterval(()=>{if(!document.hidden)sync()},250)','setInterval(()=>{sync()},250)')
print('intervalos sin document.hidden:',_n)
# 19 tienda: se quitan las mascotas Oviraptor, Carnotaurio y Plesiosaurio (pedido del usuario: modelos de baja calidad)
_n19=0
for _id in ('m13','m14','m15'):
    _pat=re.compile(r'\\n\[\\"'+_id+r'\\",\\"pet\\",[^\]]*\],')
    _n19+=len(_pat.findall(s)); s=_pat.sub('',s)
assert _n19>=3,_n19
print('mascotas quitadas:',_n19)
# 20 voladores: solo queda el pterodáctilo GLB nuevo (fixes.js). Se apaga el pterodáctilo antiguo del mundo 1 (modelo viejo y figura simple con alas).
rep('if(WIN===0&&(dist>40||drT.force)&&ptA<=0){ptT-=dt;','if(false&&WIN===0&&(dist>40||drT.force)&&ptA<=0){ptT-=dt;')
# 21 sin pájaros en el cielo (7 figuras oscuras del mundo 1) y sin dinos caminando a los costados de la pista
rep('const jungleSky=WIN===0&&play&&!paused;','const jungleSky=false;')
rep('w.g.position.set(w.x,0,w.z)}','w.g.position.set(w.x,0,w.z);w.g.visible=false}')
# 23 meteoritos: aparecen más bajo para que se vea el pterodáctilo que los lanza
s=s.replace('if(o){o.alt=30;try{window.drOnMeteor','if(o){o.alt=17;try{window.drOnMeteor')
# 22 el dino que viene de frente a atacar es el mismo T-Rex que persigue
rep('else if(o.k==="raptor"){o.z-=14*dt;o.m.position.z=o.z;const u=o.m.userData,s=Math.sin(clock*14);u.legs[0].rotation.x=s;u.legs[1].rotation.x=-s;',
 'else if(o.k==="raptor"){o.z-=14*dt;o.m.position.z=o.z;const u=o.m.userData,s=Math.sin(clock*14);u.legs[0].rotation.x=s;u.legs[1].rotation.x=-s;if(u.rx===undefined){u.rx=null;try{u.rx=rexGLB()}catch(e){try{u.rx=rex()}catch(_){}}if(u.rx){u.rx.g.rotation.y=Math.PI;u.rx.g.scale.setScalar(1.15);o.m.add(u.rx.g);o.m.children[0].visible=false}}if(u.rx){u.rx.g.visible=true;try{u.rx.anim(clock*11,.55+.45*Math.sin(clock*4))}catch(e){}}if(WIN===0&&u.pt===undefined&&window.drPteroModel){u.pt=null;window.drPteroModel().then(p=>{u.pt=p;p.g.scale.setScalar(.6);p.g.position.set(0,1.3,0);p.g.rotation.set(.08,0,0);o.m.add(p.g)}).catch(()=>{u.pt=undefined})}{const pt1=WIN===0;if(u.pt){u.pt.g.visible=pt1;if(pt1){u.pt.g.position.y=1.3+Math.sin(clock*5)*.18;try{window.drPteroFlap(u.pt,clock)}catch(e){}}}if(u.rx&&pt1)u.rx.g.visible=false}')
# 24 (quitado: la portada vuelve a la imagen original)
# 25 inicio de carrera: en vez de "Inspirado en el libro…" muestra datos "¿Sabías que…?" de dinosaurios chilenos (fixes.js DR_DATOS)
rep("desc.className='drLoadDescription';desc.textContent='Inspirado en el libro Huellas: Dinosaurios chilenos de Marité Villablanca';","desc.className='drLoadDescription';desc.textContent=(window.drDato?window.drDato():'');")
# 26 escena del T-Rex: aparece DELANTE del jugador mirando a la cámara, abre la boca, el jugador se achica y se lo traga. También al perder la última vida.
rep("""  const S=(rexM.g.scale&&rexM.g.scale.x)||1,tx=d0.x,tz=d0.z-2.1*S;""","""  const S=(rexM.g.scale&&rexM.g.scale.x)||1,tx=d0.x,tz=d0.z-2.1*S,mz=tz+1.3*S,my=1.4*S;""")
rep("""  g.rotation.set(0,0,0);
  if(t<.38){ /* se lanza hacia adelante con la cabeza en alto */
   const a=ez(t/.38);g.position.set(p0.x+(tx-p0.x)*a,0,p0.z+(tz-p0.z)*a);open=1.1}""","""  g.rotation.set(0,Math.PI,0);
  if(t<.5){ /* llega corriendo de frente con la boca muy abierta */
   const a=ez(t/.5),fz=p0.z;g.position.set(p0.x+(tx-p0.x)*a,0,fz+(tz-fz)*a);open=1.5;if(!C.roar0){C.roar0=true;beep(90,.5,"sawtooth")}}
  else if(t<1.4){ /* boca abierta hacia el jugador: el jugador se achica y vuela hacia la boca */
   const k=ez((t-.5)/.9);g.position.set(tx,0,tz);open=1.5+.1*Math.sin(t*30);
   d.position.set(tx,d0.y+(my-d0.y)*k,d0.z+(mz-d0.z)*k);d.rotation.set(-.6*k,k*6,0);
   const s=Math.max(.05,1-.85*k);d.scale.set(d0.sx*s,d0.sy*s,d0.sz*s)}
  else if(t<1.65){ /* ¡ñam! cierra la boca y se lo traga */
   g.position.set(tx,0,tz);open=-.5;d.visible=false;
   if(!C.bit){C.bit=true;shake=.35;try{red.style.opacity=.9}catch(e){}beep(120,.4,"sawtooth")}}
  else if(t<2.4){ /* mastica y ruge */
   const k=(t-1.65)/.75;g.position.set(tx,0,tz);open=k<.5?.15+.35*Math.abs(Math.sin(k*25)):1.4;d.visible=false;
   if(k>.5&&!C.roar){C.roar=true;beep(70,.8,"sawtooth");shake=Math.max(shake,.3)}}""")
rep("C.anim=false;C.eaten=true;d.visible=false;g.rotation.set(0,0,0);","C.anim=false;C.eaten=true;d.visible=false;g.rotation.set(0,Math.PI,0);")
rep('const g=dino.g,w=clock*speed*.55;if(state==="over"){','const g=dino.g,w=clock*speed*.55;if(window.drRexCatch&&window.drRexCatch.anim){}else if(state==="over"){')
rep("C.busy=true;C.anim=true;C.eaten=false;C.bit=false;C.roar=false;","C.busy=true;C.anim=true;C.eaten=false;C.bit=false;C.roar=false;C.roar0=false;")
# 27 pista: huevos con textura (manchas y vetas, menos brillo blanco), fósiles más grandes, caja x2 más grande y llamativa
rep('const eggT=tex(g=>{g.fillStyle="#fff0b8";g.fillRect(0,0,256,256);g.fillStyle="#e8a838";for(let i=0;i<14;i++){g.beginPath();g.arc(rnd(0,256),rnd(0,256),rnd(8,20),0,7);g.fill()}},1,1);',
 'const eggT=tex(g=>{const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,"#f3dca0");gr.addColorStop(1,"#d9b36a");g.fillStyle=gr;g.fillRect(0,0,256,256);for(let i=0;i<900;i++){g.fillStyle="rgba(120,80,30,"+rnd(.05,.18)+")";g.fillRect(rnd(0,256),rnd(0,256),2,2)}const C=["#8a4b1c","#a8612a","#6b3a17","#c07a35"];for(let i=0;i<26;i++){g.fillStyle=C[i%4];g.globalAlpha=rnd(.55,.95);g.beginPath();g.ellipse(rnd(0,256),rnd(0,256),rnd(5,16),rnd(4,11),rnd(0,3),0,7);g.fill()}g.globalAlpha=1;g.strokeStyle="rgba(110,60,20,.35)";g.lineWidth=2;for(let i=0;i<6;i++){g.beginPath();let x=rnd(0,256),y=rnd(0,256);g.moveTo(x,y);for(let k=0;k<5;k++){x+=rnd(-20,20);y+=rnd(-20,20);g.lineTo(x,y)}g.stroke()}},1,1);')
rep('eggM=new T.MeshPhysicalMaterial({map:eggT,emissive:3352064,roughness:.3,metalness:.05,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.8})','eggM=new T.MeshPhysicalMaterial({map:eggT,emissive:1708032,roughness:.45,metalness:0,clearcoat:.45,clearcoatRoughness:.3,envMapIntensity:.7})')
rep('x2T=tex(g=>{g.fillStyle="#ffd54a";g.fillRect(0,0,256,256);g.fillStyle="#5a3300";g.font="bold 150px sans-serif";g.textAlign="center";g.fillText("\\xD72",128,180)},1,1)',
 'x2T=tex(g=>{const gr=g.createRadialGradient(128,110,20,128,128,180);gr.addColorStop(0,"#fff6a0");gr.addColorStop(.6,"#ffc21a");gr.addColorStop(1,"#e86a00");g.fillStyle=gr;g.fillRect(0,0,256,256);g.lineWidth=22;g.strokeStyle="#c2185b";g.strokeRect(11,11,234,234);g.font="900 150px sans-serif";g.textAlign="center";g.lineWidth=14;g.strokeStyle="#5a1a00";g.strokeText("\\xD72",128,182);g.fillStyle="#fff";g.fillText("\\xD72",128,182)},1,1)')
rep('new T.MeshLambertMaterial({map:x2T,emissive:4469504})','new T.MeshLambertMaterial({map:x2T,emissive:7820032})')
rep('if(!o)return;o.on=true;o.m.scale.setScalar((window.drK||1));','if(!o)return;o.on=true;o.m.scale.setScalar((window.drK||1)*(kind==="fossil"?1.9:1));')
rep('if(!o)return null;o.on=true;o.m.scale.setScalar((window.drK||1));','if(!o)return null;o.on=true;o.m.scale.setScalar((window.drK||1)*(k==="fossil"?1.9:k==="x2"?1.7:1));')
# 28 rendimiento móvil: la resolución dinámica puede bajar hasta 65 % cuando el celular no da abasto (antes 80 %)
rep('DR2_DEFAULTS={resolution:1,minResolution:.8,','DR2_DEFAULTS={resolution:1,minResolution:.65,')
# 29 bucle en "Nueva ficha de dinosaurio": el botón Desbloquear usaba una variable inexistente (f) y lanzaba un error antes de soltar la pantalla ("quiet" quedaba activo)
rep("if(f>=15)clickIn(pn,","if(unl()>=15)clickIn(pn,")
# 30 informe: para abrir el mundo siguiente hay que escapar del jefe de ese mundo (además del puntaje)
rep('if(s>=WG[WIN]&&WIN===SV.story-1&&SV.story<5){','if(s>=WG[WIN]&&WIN===SV.story-1&&SV.story<5&&(SV.jefes&&SV.jefes[WIN]>0)){')
rep('para abrir este mundo",2.6)','para abrir este mundo y escapa de su jefe",2.6)')
rep('<small>Meta: ${WG[i]} puntos</small>','<small>Meta: ${WG[i]} puntos y escapar del jefe</small>')
# 31 jefe del mundo 1 = pterodáctilo: huesos recogibles en la pista, API para fixes.js, sin T-Rex de frente en el mundo 1
rep('window.drGet=()=>({T,sc,pools,state,paused,speed,spI,clock,WIN});','window.drGet=()=>({T,sc,pools,state,paused,speed,spI,clock,WIN});\nwindow.drToast=(m,d)=>toast(m,d);window.drBossAPI={put2:(...a)=>{const o=put2(...a);if(o&&(a[0]==="bone"||a[0]==="gbone")&&o.m)o.m.scale.multiplyScalar(window.drPickK||1.8);return o},hurt:o=>hurt(o),px:()=>px,lane:()=>lane,dist:()=>dist,speed:()=>speed,py:()=>py,duck:()=>duckT>0};')
rep('mkp("relic",3,','mkp("bone",8,()=>{const g=G();for(const s of[-1,1]){ball(.3,boneM,s*.62,0,.16,g);ball(.3,boneM,s*.62,0,-.16,g)}g.add(new T.Mesh(new T.CylinderGeometry(.14,.14,1.25,8).rotateZ(Math.PI/2),boneM));const h=new T.Mesh(new T.TorusGeometry(.85,.07,6,20).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xffe45c,transparent:true,opacity:.7}));h.position.y=-.1;g.add(h);return g},0,0);mkp("gbone",3,()=>{const g=G(),gm=new T.MeshBasicMaterial({color:0xffc400});for(const s2 of[-1,1]){ball(.42,gm,s2*.85,0,.2,g);ball(.42,gm,s2*.85,0,-.2,g)}g.add(new T.Mesh(new T.CylinderGeometry(.2,.2,1.7,8).rotateZ(Math.PI/2),gm));const h=new T.Mesh(new T.TorusGeometry(1.1,.1,6,24).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xff5a1a,transparent:true,opacity:.85}));h.position.y=-.1;g.add(h);return g},0,0);mkp("relic",3,')
rep('if(k==="fossil")runFos++;_col(o)','if(k==="fossil")runFos++;if(k==="bone"||k==="gbone"){try{window.drBoneGot&&window.drBoneGot(k==="gbone",o)}catch(e){}}_col(o)')
rep('if(dist>80&&raptorT<=0){','if(!(window.drPteroBoss&&window.drPteroBoss.on)&&!(window.drArbolBoss&&window.drArbolBoss.act)&&!(window.drGolemBoss&&window.drGolemBoss.act)&&dist>80&&raptorT<=0){')
# 32 huesos del jefe más notorios: más grandes, flotando más alto y fáciles de recoger
rep('o.m.scale.setScalar((window.drK||1)*(k==="fossil"?1.9:k==="x2"?1.7:1));o.z=z;','o.m.scale.setScalar((window.drK||1)*(k==="fossil"?1.9:k==="x2"?1.7:k==="bone"?1.7:k==="gbone"?1.5:1));o.z=z;')
rep('o.m.position.y=o.y+Math.sin(clock*3+o.z)*.07}else if(o.k==="raptor")','o.m.position.y=o.y+Math.sin(clock*3+o.z)*((o.k==="bone"||o.k==="gbone")?.32:.07)}else if(o.k==="raptor")')
rep('const specialPickup=o.k==="fossil"||o.k==="gegg",','const specialPickup=o.k==="fossil"||o.k==="gegg"||o.k==="bone"||o.k==="gbone",')
# 33 el aviso central (toast) se oculta mientras el juego está en pausa (fixes.js)
# 34 botón 📊 Analizar juego (analizador.js, al final de drFixesPCJS): registra rendimiento y descarga un informe .txt
rep('document.body.appendChild(tt);function toast(t,d){','tt.id="drTT";document.body.appendChild(tt);function toast(t,d){')
# 35 sin bajones de FPS (informe del usuario 7-dic): resolución dinámica apagada (render 100 % siempre, se reinician ajustes guardados)
#    y precarga/precompilación del T-Rex y pterodáctilos antes de jugar (quitaba ~0,4 s al primer pterodáctilo)
rep('dynamic:true,fps:0','dynamic:false,fps:0')
rep('localStorage.getItem("dr2GfxVer")!=="3"){localStorage.removeItem("dr2GraphicsSettings");localStorage.setItem("dr2GfxVer","3")','localStorage.getItem("dr2GfxVer")!=="4"){localStorage.removeItem("dr2GraphicsSettings");localStorage.setItem("dr2GfxVer","4")')
rep('window.drGet=()=>({T,sc,pools,state,paused,speed,spI,clock,WIN});','window.drGet=()=>({T,sc,pools,state,paused,speed,spI,clock,WIN});\nwindow.drR=R;window.drPreRaptor=()=>{try{for(const o of pools.raptor||[]){const u=o.m.userData;if(u.rx===undefined){u.rx=null;try{u.rx=rexGLB()}catch(e){try{u.rx=rex()}catch(_){}}if(u.rx){u.rx.g.rotation.y=Math.PI;u.rx.g.scale.setScalar(1.15);o.m.add(u.rx.g);o.m.children[0].visible=false}}}}catch(e){console.warn("preRaptor",e)}};\nwindow.drPrewarm=()=>{try{sc.traverse(o=>{if(o.material){for(const m of[].concat(o.material))for(const k of["map","normalMap","emissiveMap","roughnessMap","metalnessMap","aoMap","alphaMap"])if(m[k])try{R.initTexture(m[k])}catch(e){}}})}catch(e){}try{prewarm12()}catch(e){}try{const hid=[],fc=[];sc.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}if(o.isMesh&&o.frustumCulled){fc.push(o);o.frustumCulled=false}});const rt=new T.WebGLRenderTarget(8,8),prev=R.getRenderTarget();R.setRenderTarget(rt);R.render(sc,cam);R.setRenderTarget(prev);rt.dispose();for(const o of hid)o.visible=false;for(const o of fc)o.frustumCulled=true}catch(e){console.warn("prewarm2",e)}};')
# 36 congelones del informe 3 (7-dic 11:51): salida de pausa, cambio de tamaño, cambio de mundo, revisiones de menú en carrera
rep('#pz.cd #pStage{opacity:0;pointer-events:none}','#pz.cd #pStage{opacity:0;pointer-events:none} #pz#pz#pz.cd{background:transparent!important}')
rep('function size(){const w=innerWidth,h=innerHeight;','function size(){const w=innerWidth,_ply=(()=>{try{const s=window.drGameState&&window.drGameState();return!!s&&s.state==="play"}catch(e){return false}})();if(size._w!==w||!_ply){size._w=w;size._mh=0}const h=Math.max(innerHeight,size._mh||0);size._mh=h;try{R.domElement.style.height=h>innerHeight?h+"px":""}catch(e){}')
rep('R.setPixelRatio(dr2DisplayPR);R.setSize(w,h,false);','{const _k=w+"x"+h+"@"+dr2DisplayPR;if(size._k!==_k){size._k=_k;R.setPixelRatio(dr2DisplayPR);R.setSize(w,h,false)}}')
rep('const _swC=setWorld;setWorld=function(i){_swC(i);','const _swC=setWorld;setWorld=function(i){_swC(i);setTimeout(()=>{try{window.drPrewarm&&window.drPrewarm()}catch(e){}},150);')
rep('setInterval(function(){if(raf||!navigator.getGamepads)return;','setInterval(function(){if(raf||!navigator.getGamepads||(window.drRunning&&window.drRunning()))return;')
# 37 calidad a 60 FPS (informe aprobado 7-dic): Bajo 1,5 · Medio 1,75 · Alto 2,0, sin resolución automática, MSAA 4×, anisotropía máxima,
#    árboles lejanos a 80 m, engranaje con Avanzado + Exportar, Actualización (app Android)
rep('const dr2DprCap=dr2DeviceTier==="entrada"?1:dr2DeviceTier==="medio"?1.25:1.5;const dr2DisplayPR=Math.min(devicePixelRatio||1,dr2DprCap);',
 'const drQ0=(()=>{try{return localStorage.getItem("drQual")||"alto"}catch(e){return"alto"}})();const DRQPR={bajo:window.drPR1,medio:window.drPR1,alto:window.drPR1};const dr2DprCap=DRQPR[drQ0]||2;let dr2DisplayPR=Math.min(devicePixelRatio||1,dr2DprCap);window.drSetPR=v=>{dr2DisplayPR=Math.min(devicePixelRatio||1,v)};')
rep('const dr2MSAA=(()=>{try{return dr2DeviceTier==="entrada"?0:Math.min(2,dr2GL.getParameter(dr2GL.MAX_SAMPLES)||0)}catch(e){return 0}})();',
 'const dr2MSAA=(()=>{try{return Math.min(drQ0==="alto"?4:2,dr2GL.getParameter(dr2GL.MAX_SAMPLES)||0)}catch(e){return 0}})();')
rep('const DRQ={bajo:{res:.67,sh:false,an:false,dn:.5},medio:{res:.9,sh:false,an:true,dn:.8},alto:{res:1,sh:true,an:true,dn:1}};',
 'const DRQ={bajo:{res:1,sh:false,an:true,dn:.7,pr:window.drPR1,ms:2},medio:{res:1,sh:false,an:true,dn:.85,pr:window.drPR1,ms:2},alto:{res:1,sh:true,an:true,dn:1,pr:window.drPR1,ms:4}};')
rep('dr2Cfg={...dr2Cfg,resolution:q.res,dynamic:l==="alto",shadows:q.sh,aniso:q.an};',
 'try{window.drSetPR&&window.drSetPR(q.pr);const ms=Math.min(q.ms,dr2MaxSamples||0);if(dr2UpscaleTarget&&dr2UpscaleTarget.samples!==ms){dr2UpscaleTarget.samples=ms;dr2UpscaleTarget.dispose()}}catch(e){}dr2Cfg={...dr2Cfg,resolution:1,minResolution:1,renderScale:1,dynamic:false,shadows:q.sh,aniso:true};')
rep('function dr2Apply(resetResolution=true){','function dr2Apply(resetResolution=true){dr2Cfg.dynamic=false;dr2Cfg.resolution=1;dr2Cfg.minResolution=1;')
rep('localStorage.getItem("dr2GfxVer")!=="4"){localStorage.removeItem("dr2GraphicsSettings");localStorage.setItem("dr2GfxVer","4")',
 'localStorage.getItem("dr2GfxVer")!=="5"){localStorage.removeItem("dr2GraphicsSettings");localStorage.setItem("dr2GfxVer","5")')
rep('maxA=Math.min(R.capabilities.getMaxAnisotropy(),(typeof dr2DeviceTier!=="undefined"&&dr2DeviceTier==="entrada")?4:8)','maxA=Math.min(8,R.capabilities.getMaxAnisotropy())')
rep('const FAR=58,','const FAR=80,')
rep('window.drPace=()=>{const H=hz12();','window.drPace=()=>{return 0;const H=hz12();')
rep('fx:true,postOk:false},dxCfg,{postOk:false});','fx:true,postOk:false},dxCfg,{post:true,postOk:false});')
rep('<div class="dr2Group"><h3>Calidad visual</h3>','<div class="dr2Group" id="drQGroup"><h3>Calidad visual</h3>')
rep('<span class="dr2Sub" id="drQSub">Alto: sombras y máxima nitidez. Medio: equilibrado. Bajo: más fluido en celulares lentos.</span>',
 '<span class="dr2Sub" id="drQSub">Siempre 60 FPS y resolución base 1,5×. Alto: sombras y suavizado ×4. Medio: suavizado ×2. Bajo: más liviano.</span><div id="drAdvRow" style="display:flex;gap:8px;margin-top:10px"><button type="button" id="drAdvBtn">🔧 Avanzado</button><button type="button" id="drUpdBtn2" hidden>⟳ Actualización</button></div>')
# 38 (7-dic tarde) CAUSA de 30 FPS en Medio/Bajo: el bucle tenía un segundo limitador ("Límite de renderizado 60") sin tolerancia:
#    con pantalla de 60 Hz cada cuadro llega a ~16,6 ms < 16,67 ms → se saltaba uno de cada dos (30 FPS) justo cuando la GPU
#    va holgada (Medio/Bajo). En Alto los cuadros llegaban un poco tarde y pasaban. El tope de 60 lo hace solo medidor.js.
rep('function dr2Apply(resetResolution=true){dr2Cfg.dynamic=false;','function dr2Apply(resetResolution=true){dr2Cfg.dynamic=false;dr2Cfg.fps=0;dr2Cfg.mobileUnlock=true;')
rep('if((!frameMs||now-dr2LastDraw>=frameMs)&&','if((!frameMs||now-dr2LastDraw>=frameMs-4)&&')
rep('localStorage.getItem("dr2GfxVer")!=="5"){localStorage.removeItem("dr2GraphicsSettings");localStorage.setItem("dr2GfxVer","5")',
 'localStorage.getItem("dr2GfxVer")!=="6"){localStorage.removeItem("dr2GraphicsSettings");localStorage.setItem("dr2GfxVer","6")')
# 38b lienzo del juego opaco: el compositor de Android no mezcla una capa de pantalla completa con la página y puede
#     mandarlo directo a la pantalla (overlay). La escena siempre dibuja su fondo, así que la imagen no cambia.
rep('const dr2GL=dr2Canvas.getContext("webgl2",{alpha:true,','const dr2GL=dr2Canvas.getContext("webgl2",{alpha:false,')
# 39 (7-dic tarde) INICIO CONGELADO ~30 s: la precarga (drPrewarm) subía TODAS las texturas y dibujaba la escena completa de una vez
#    (con todo visible y sin recorte) en el hilo principal, y prewarm12 compilaba de forma síncrona: los toques quedaban en cola.
#    Ahora: texturas de a una por turno, shaders con compileAsync (compilación paralela) y un solo dibujo mínimo al final.
rep('window.drPrewarm=()=>{try{sc.traverse(o=>{if(o.material){for(const m of[].concat(o.material))for(const k of["map","normalMap","emissiveMap","roughnessMap","metalnessMap","aoMap","alphaMap"])if(m[k])try{R.initTexture(m[k])}catch(e){}}})}catch(e){}try{prewarm12()}catch(e){}try{const hid=[],fc=[];sc.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}if(o.isMesh&&o.frustumCulled){fc.push(o);o.frustumCulled=false}});const rt=new T.WebGLRenderTarget(8,8),prev=R.getRenderTarget();R.setRenderTarget(rt);R.render(sc,cam);R.setRenderTarget(prev);rt.dispose();for(const o of hid)o.visible=false;for(const o of fc)o.frustumCulled=true}catch(e){console.warn("prewarm2",e)}};',
 'window.drPrewarmBusy=false;window.drPrewarm=()=>{if(window.drPrewarmBusy)return;window.drPrewarmBusy=true;const t0=performance.now();const q=[];try{const seen=new Set;sc.traverse(o=>{if(o.material){for(const m of[].concat(o.material))for(const k of["map","normalMap","emissiveMap","roughnessMap","metalnessMap","aoMap","alphaMap"])if(m[k]&&!seen.has(m[k])){seen.add(m[k]);q.push(m[k])}}})}catch(e){}'
 'const fin=()=>{window.drPrewarmBusy=false;window.drPrewarmMs=Math.round(performance.now()-t0)};'
 'const dibujo=()=>{try{if(drRunningNow()||state=="play"||state=="ready"||!document.body.classList.contains("drHomeOn"))return fin();const hid=[],fc=[];sc.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}if(o.isMesh&&o.frustumCulled){fc.push(o);o.frustumCulled=false}});const rt=new T.WebGLRenderTarget(8,8),prev=R.getRenderTarget();R.setRenderTarget(rt);R.render(sc,cam);R.setRenderTarget(prev);rt.dispose();for(const o of hid)o.visible=false;for(const o of fc)o.frustumCulled=true}catch(e){console.warn("prewarm2",e)}fin()};'
 'const shaders=()=>{try{prewarm12()}catch(e){}drCompileChunked().then(()=>setTimeout(dibujo,60))};'
 'let i=0;const paso=()=>{const ini=performance.now();while(i<q.length&&performance.now()-ini<4){const t1=performance.now();try{R.initTexture(q[i])}catch(e){}const d1=performance.now()-t1;if(d1>150){const im=q[i].image||{};(window.drTexLentas=window.drTexLentas||[]).push((im.width||"?")+"x"+(im.height||"?")+" "+Math.round(d1)+"ms")}i++}if(i<q.length)setTimeout(paso,16);else setTimeout(shaders,16)};setTimeout(paso,0)};function drRunningNow(){try{return !!(window.drRunning&&window.drRunning())}catch(e){return false}}\nwindow.drCompileChunked=async()=>{const hs=sc.children.slice();for(const ch of hs){try{await R.compileAsync(ch,cam,sc)}catch(e){}await new Promise(r=>setTimeout(r,0))}};')
# prewarm12: la compilación sincrónica de cada cambio de mundo pasa a compilación paralela
rep('try{R.compile(sc,cam)}catch(e){}for(const [o,n] of cn)o.count=n;','try{window.drCompileChunked?window.drCompileChunked():R.compile(sc,cam)}catch(e){}for(const [o,n] of cn)o.count=n;')
# 40 diagnóstico de FPS en el teléfono (botón en Avanzado): mide qué factor limita los cuadros
rep('window.drQualApply=drQualApply;','window.drQualApply=drQualApply;window.drDQ=DRQ;')
# 41 (7-dic noche, informe aprobado) imagen: contraste en S, exposición +5 %, buffer intermedio sRGB (sin bandas en sombras),
#    dither, tinte por mundo, bloom amplio a 1/8, luces: sol más cálido y relleno azulado
rep('uniform float uSharpness;uniform sampler2D tBloom;uniform float uPost,uBloomI;','uniform float uSharpness;uniform sampler2D tBloom;uniform float uPost,uBloomI;uniform vec3 uTint;')
rep('uPost>.5){outColor+=texture(tBloom,vUv).rgb*uBloomI;vec3 a=outColor*1.12;','uPost>.5){outColor+=texture(tBloom,vUv).rgb*uBloomI;outColor*=uTint*1.05;vec3 a=outColor*1.12;')
rep('outColor*=1.0-dot(q,q)*.55;}fragColor=vec4(dr2LinearToSRGB(outColor),1.0);','outColor*=1.0-dot(q,q)*.55;float dy=vUv.y-.66;outColor=mix(outColor,vec3(.9,.88,.82),.09*exp(-dy*dy*60.0));vec2 sd=(vUv-vec2(.2,.98))*vec2(1.0,.62);float sl=length(sd);float sa=atan(sd.y,sd.x);outColor+=vec3(1.0,.9,.7)*pow(max(0.0,1.0-sl*1.2),2.2)*(.75+.25*sin(sa*16.0))*.06;}vec3 drV=dr2LinearToSRGB(outColor);if(uPost>.5){drV=mix(drV,drV*drV*(3.0-2.0*drV),.2);drV+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.0;}fragColor=vec4(drV,1.0);')
rep('M.uniforms.uPost={value:0};','M.uniforms.uPost={value:0};M.uniforms.uTint={value:new T.Vector3(1,1,1)};')
rep('const W=Math.max(2,dr2UpscaleTarget.width>>2),H=Math.max(2,dr2UpscaleTarget.height>>2);','const W=Math.max(2,dr2UpscaleTarget.width>>3),H=Math.max(2,dr2UpscaleTarget.height>>3);')
rep('dr2UpscaleTarget.texture.generateMipmaps=false;','dr2UpscaleTarget.texture.generateMipmaps=false;dr2UpscaleTarget.texture.colorSpace=T.SRGBColorSpace;')
rep('if(window.drWorldHook)window.drWorldHook(i)}','try{const TN=[[1,1.03,.98],[1.05,1.01,.94],[.98,1.01,1.05],[.99,1.03,1.03],[1.03,1,.97]][i]||[1,1,1];dr2UpscaleMaterial.uniforms.uTint.value.set(TN[0],TN[1],TN[2])}catch(e){}if(window.drWorldHook)window.drWorldHook(i)}')
rep('const sun=new T.DirectionalLight(16773312,1);','const sun=new T.DirectionalLight(16772784,1.05);')
rep('const fill=new T.DirectionalLight(16773592,.22);','const fill=new T.DirectionalLight(12572415,.28);')
# 42 (7-dic noche) LAN automática en la app Android: se exponen las piezas del módulo de competición (DRN) para lan.js,
#    que usa el puente nativo (DinoAndroid.lan*: anuncio y búsqueda de salas en la Wi-Fi + conexión directa) en vez de códigos
rep(';window.DinoRunCompetition={',';window.drNetX={DRN,msg:(m)=>drNetMessage(m,"lan"),lanChannel:dc=>lanChannel(dc),backHome:()=>backHome(),result,drRed,drComp,'
 'launch:(w,seed)=>{const p=drDifficultyLaunch;drDifficultyLaunch=true;try{launchRace(w,seed)}finally{drDifficultyLaunch=p}},'
 'dinos:()=>SP.map((x,i)=>({i,n:x.n,ok:!!(x&&x.b)&&!(SV.eggs<DU[i])})),worlds:()=>WD.map((w,i)=>({i,n:w.n,ok:i<(SV.story||1)})),'
 'spI:()=>spI,setSp:i=>{if(i!==spI)setSp(i,true)},setDiff:l=>drSetDifficultyParameters(l),diff:()=>drDifficulty,toast:(t,d)=>toast(t,d),dialog:(t,b,i)=>drDialog(t,b,i),die:()=>die()};window.DinoRunCompetition={')
# 43 (7-dic noche) se quitan las pantallas de código QR (venían de una app antigua): sus imágenes salen del juego y
#    Crear sala / Unirse a sala abren solo las pantallas LAN de lan.js
def _sin_img(marca):
    global s
    i=s.index(marca)+len(marca);assert s.count(marca)==1,marca
    assert s.startswith('data:image/webp;base64,',i),marca
    e=s.index('"',i);s=s[:i]+s[e:]
_sin_img('drHostEl.querySelector("#drHostArt").src="')
_sin_img('gMk("drGuestScan","')
_sin_img('gMk("drGuestCode","')
def _edjs():
    e=open('/tmp/dr/build/editor.js').read()
    # la interfaz del editor va siempre, pero solo se activa con window.DR_EDITOR (archivo del editor o programa de Windows)
    return ('window.DR_EDITOR=1;\n' if EDITOR else '')+e
if EDITOR:
    rep('<title>','<title>Editor · ',1) if s.count('<title>')==1 else None
s+='\n<script id="drFixesPCJS">\nwindow.DR_HAND="data:image/webp;base64,'+base64.b64encode(open('/tmp/dr/build/hand_anim.webp','rb').read()).decode()+'";\n'+open('/tmp/dr/build/fixes.js').read()+open('/tmp/dr/build/extremo.js').read()+open('/tmp/dr/build/ajustes.js').read()+(open('/tmp/dr/build/ajustes_editor.js').read() if EDITOR else '')+open('/tmp/dr/build/mejoras.js').read()+open('/tmp/dr/build/analizador.js').read()+open('/tmp/dr/build/lan.js').read()+open('/tmp/dr/build/vida.js').read()+_edjs()+'\n</script>\n'
# 43e (19-dic) arranque directo al inicio 3D: la pantalla de carga (#drBoot) ya no se quita cuando el juego arma el menú
#    antiguo, sino cuando interfaz.js dibujó el inicio 3D completo (drBootUI) o falló WebGL; respaldo: 20 s.
rep("window.drBootDone=function(){var b=document.getElementById('drBoot');if(b)b.remove();clearTimeout(window.__drBootWd)};",
 "window.drBootEnd=function(){var b=document.getElementById('drBoot');clearTimeout(window.__drBF);if(b&&!b.__end){b.__end=1;b.style.transition='opacity .3s';b.style.opacity='0';setTimeout(function(){b.remove()},320)}};"
 "window.drBootDone=function(){window.__drBG=1;clearTimeout(window.__drBootWd);if(window.__drBUI)window.drBootEnd();else window.__drBF=setTimeout(window.drBootEnd,20000)};"
 "window.drBootUI=function(){window.__drBUI=1;if(window.__drBG)window.drBootEnd()};")
rep("function fail(t){failed=true;","function fail(t){if(window.__drBG)return;failed=true;")
rep('<style>@keyframes drBootAnim{','<style>#drBoot{z-index:2147483600!important}@keyframes drBootAnim{')
# 43 (8-dic) interfaz de menús a pantalla completa (interfaz.js). Desde 19-dic solo queda "3D en vivo" (sin selector en ⚙)
import os as _os,json as _jj,mimetypes as _mt
_UR={}
for _f in sorted(_os.listdir('/tmp/dr/build/ui_ref')):
    _k,_e=_os.path.splitext(_f);_UR[_k]='data:'+('image/webp' if _e=='.webp' else 'image/png')+';base64,'+base64.b64encode(open('/tmp/dr/build/ui_ref/'+_f,'rb').read()).decode()
# 43d (12-dic) kit 3D de Blender para las pantallas (ui_kit/: marcos de troncos, letreros, botones fósil, fondo nítido, íconos, fuentes)
_UK={}
_MM={'.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'}
for _f in sorted(_os.listdir('/tmp/dr/build/ui_kit')):
    _k,_e=_os.path.splitext(_f);_UK[_k]='data:'+_MM.get(_e,'application/octet-stream')+';base64,'+base64.b64encode(open('/tmp/dr/build/ui_kit/'+_f,'rb').read()).decode()
s+='\n<script id="drUIKit">window.DR_UIKIT='+_jj.dumps(_UK)+';</script>\n'
# 43b (9-dic) piezas del inicio de referencia (ui_ref/): paisaje limpio, Alan, letrero y botones recortados
s+='\n<script id="drUIRef">window.DR_UIREF='+_jj.dumps(_UR)+';</script>\n'
# 43c (12-dic) inicio 3D en vivo = imagen de referencia en capas (ui_ref/bg3,lay,masks2; herramientas en inicio3d/) + agua, cascadas, humo y nubes en vivo + Alan GLB (diorama.js)
# 44 (14-dic) Multijugador online: al tocar Volver no debe aparecer Game Over
rep('function backHome(){hideHub();','function backHome(){window.__drnBackT=Date.now();hideHub();try{const d=document.getElementById("aDefeat");if(d)d.classList.remove("on");const dd=document.getElementById("drDefeat");if(dd)dd.hidden=true}catch(_){}')
rep('showDefeatMenu=function(){drShowDefeatOriginal();','showDefeatMenu=function(){if(Date.now()-(window.__drnBackT||0)<4000)return;drShowDefeatOriginal();')
# 68 (24-dic) "Volver" desde Multijugador online abría un menú COMPETIR antiguo ("Elige dónde quieres jugar"), repetido del de verdad. Se elimina:
#    ahora vuelve a la pantalla Competir de donde se entró.
_a=s.index(' <div id="drnHome">');_b=s.index(' <div id="drnLocalPane"',_a);assert _b-_a<700,_b-_a;s=s[:_a]+s[_b:]
_a=s.index('$c("drnLocal").onclick=');_b=s.index('function buildLocalInputs()',_a);assert _b-_a<600,_b-_a;s=s[:_a]+s[_b:]
rep('const paneIds=["drnHome",','const paneIds=[')
rep('function showHub(id="drnHome"){','function showComp(){hideHub();drHome.style.display="none";drComp.style.display="flex"}function showHub(id){')
rep('if(activePane&&activePane!=="drnHome"){if(activePane==="drnLanPane")drnLanReturnChoices();pane("drnHome");return}backHome()},true);','if(activePane==="drnLanPane")drnLanReturnChoices();showComp()},true);')
rep('open:()=>showHub("drnHome")','open:()=>showComp()')
assert 'drnHome' not in s
#    y al volver de una carrera de dos se cierra también "¡Nuevo Récord!" (de la carrera de uno), que tapaba el inicio.
rep('if(dd)dd.hidden=true}catch(_){}if(drHostEl)','if(dd)dd.hidden=true;const rc=document.getElementById("drRecord");if(rc)rc.hidden=true;const ar=document.getElementById("aRecord");if(ar)ar.classList.remove("on")}catch(_){}if(drHostEl)')
s+='\n<script id="drDioramaJS">\n'+open('/tmp/dr/build/diorama.js').read()+'\n</script>\n'
# fósiles de la bitácora hechos en Blender (fosiles/craneo.py y serie.py), en el orden de DR_FOSILES
s+='\n<script id="drFosilesImg">window.DR_FOSILES_IMG='+_json.dumps({k:'data:image/webp;base64,'+base64.b64encode(open('/tmp/dr/build/fosiles/'+f,'rb').read()).decode() for k,f in enumerate(n+'.webp' for n in 'craneo ammonite hueso huella diente vertebra huevo garra coprolito restos'.split())})+'</script>\n'
s+='\n<script id="drInterfazJS">\n'+open('/tmp/dr/build/interfaz.js').read()+'\n</script>\n'
s+='\n<script id="drFichasNatJS">\n'+open('/tmp/dr/build/fichas.js').read()+'\n</script>\n'
# 45 (13-dic) MUNDO DE PRUEBA "Aysén 2.0": todo el escenario modelado en Blender (mundo2/blender/kit_aysen2.py → aysen2_kit.glb).
#    Mundo aparte, elegible en Mundos; los 5 mundos actuales no cambian. scenery(ds) avisa a mundo2.js cuánto avanzar.
rep('const _sc=scenery;scenery=function(ds){_sc(ds);if(state!=="play"||paused||ds<=0)return;','const _sc=scenery;scenery=function(ds){_sc(ds);if(state!=="play"||paused||ds<=0)return;try{window.drM2Step&&window.drM2Step(ds)}catch(e){}')
s+=glb('drMundo2Kit','/tmp/dr/build/mundo2/aysen2_kit.glb')
s+='\n<script id="drMundo2JS">\n'+open('/tmp/dr/build/mundo2/mundo2.js').read()+'\n</script>\n'
# 46 (14-dic) MUNDO "Atacama 2.0": clon del Mundo 2 con todo el escenario hecho en Blender (mundo3/blender/kit_atacama2.py → atacama2_kit.glb).
#    Aparte de los mundos clásicos (que no cambian), con tarjeta propia en Mundos. scenery(ds) avisa a atacama2.js cuánto avanzar.
rep('try{window.drM2Step&&window.drM2Step(ds)}catch(e){}','try{window.drM2Step&&window.drM2Step(ds)}catch(e){}try{window.drM3Step&&window.drM3Step(ds)}catch(e){}')
s+=glb('drMundo3Kit','/tmp/dr/build/mundo3/atacama2_kit_luz.glb')
s+='\n<script id="drMundo3JS">\n'+open('/tmp/dr/build/mundo3/atacama2.js').read()+'\n</script>\n'
# 47 (19-dic) MUNDO "Toqui 2.0": el Mundo 3 (Valle del Toqui) con todo el escenario hecho en Blender (mundo4/blender/kit_toqui3.py → toqui3_kit.glb; 23-dic: cañón volcánico, sin río).
#    Aparte de los mundos clásicos y de Aysén/Atacama 2.0 (que no cambian), con tarjeta propia en Mundos. scenery(ds) avisa a toqui2.js cuánto avanzar.
rep('try{window.drM3Step&&window.drM3Step(ds)}catch(e){}','try{window.drM3Step&&window.drM3Step(ds)}catch(e){}try{window.drM4Step&&window.drM4Step(ds)}catch(e){}')
s+=glb('drMundo4Kit','/tmp/dr/build/mundo4/toqui3_kit_luz.glb')
s+='\n<script id="drMundo4JS">\n'+open('/tmp/dr/build/mundo4/toqui2.js').read()+'\n</script>\n'
# 50 (19-dic) MUNDO "Hornitos 2.0": el Mundo 4 (Humedal de Hornitos) con todo el escenario hecho en Blender (mundo5/blender/kit_hornitos2.py → hornitos2_kit.glb).
#    Aparte de los mundos clásicos y de los otros 2.0 (que no cambian), con tarjeta propia en Mundos. scenery(ds) avisa a hornitos2.js cuánto avanzar.
rep('try{window.drM4Step&&window.drM4Step(ds)}catch(e){}','try{window.drM4Step&&window.drM4Step(ds)}catch(e){}try{window.drM5Step&&window.drM5Step(ds)}catch(e){}')
s+=glb('drMundo5Kit','/tmp/dr/build/mundo5/hornitos2_kit_luz.glb')  # hornitos2_kit.glb (Blender) → mundo5/paleta.py (colores) → comun/blender/hornea_luz.py (luz y sombras horneadas; también los otros mundos: cada *_kit.glb → *_kit_luz.glb)
s+='\n<script id="drMundo5JS">\n'+open('/tmp/dr/build/mundo5/hornitos2.js').read()+'\n</script>\n'
# 50b (23-dic) CIELOS: degradado, nubes, atardecer, estrellas y tormenta propios de cada mundo (cielo/cielo.js; textura de cielo/nubes.py)
rep('sc.background.copy(cb);drFogObj.color.copy(cb);','sc.background.copy(cb);drFogObj.color.copy(cb);try{window.drCielo&&window.drCielo.paso(sc.background,drFogObj.color,nk,wxK,flash,sunM,moonM,drLin)}catch(e){console.warn("cielo",e)}')
#   clima (cielo/clima_inmodule.js): atardecer a los 90 s, noche de 105 a 185 s y amanecer hasta los 205 s; en Atacama llueve muy de vez en cuando
_n='D<90?0:D<105?(D-90)/15:D<185?1:1-(D-185)/20'
rep('(window.drDNt||0)%360,nk=dnc<172?0:dnc<188?(dnc-172)/16:dnc<346?1:1-(dnc-346)/14','(window.drDNt||0)%205,nk='+_n.replace('D','dnc'))
rep('(window.drDNt||0)%360,nk=d<172?0:d<188?(d-172)/16:d<346?1:1-(d-346)/14','(window.drDNt||0)%205,nk='+_n.replace('D','d'))
rep('if(wxType===0){wxType=pickWx();wxNext=rnd(16,26)}','if(wxType===0){if(WIN===1&&Math.random()<.7)wxNext=rnd(35,60);else{wxType=pickWx();wxNext=rnd(20,30)}}')
rep('(1-.35*wxK)','(1-.6*wxK)')
rep('{flash=.18;beep(70,.5,"sawtooth")}','{window.drRayoLejos&&window.drRayoLejos()}')
s+='\n<script id="drCieloJS">\nwindow.DR_NUBES="data:image/webp;base64,'+base64.b64encode(open('/tmp/dr/build/cielo/nubes.webp','rb').read()).decode()+'";\n'+open('/tmp/dr/build/cielo/cielo.js',encoding='utf-8').read()+'\n</script>\n'
# 51 (19-dic) MUNDO "Magallanes 2.0": el Mundo 5 (Llanura de Magallanes) con todo el escenario hecho en Blender (mundo6/blender/kit_lomakoken3.py → lomakoken3_kit.glb; 23-dic: costa con el mar a la derecha).
#    scenery(ds) avisa a magallanes2.js cuánto avanzar.
rep('try{window.drM5Step&&window.drM5Step(ds)}catch(e){}','try{window.drM5Step&&window.drM5Step(ds)}catch(e){}try{window.drM6Step&&window.drM6Step(ds)}catch(e){}')
s+=glb('drMundo6Kit','/tmp/dr/build/mundo6/lomakoken3_kit_luz.glb')
s+='\n<script id="drMundo6JS">\n'+open('/tmp/dr/build/mundo6/magallanes2.js').read()+'\n</script>\n'
# 48 (19-dic) T-Rex con esqueleto y MANDÍBULA real hecho en Blender (fuente/trex/blender/build_rex.py → trex.glb) y derrota amable:
#    el T-Rex se pone de frente, toma al jugador con la mano y le giran pajaritos (o Alan de brazos cruzados); ya no se lo come.
#    Vale para el que viene de frente (abre y cierra la boca) y el que persigue (rexM). rexGLB() antiguo queda como respaldo.
rep('function rexGLB(){const b2a=','function rexGLB(){return window.drRexNew?window.drRexNew(T):rexGLBold()}function rexGLBold(){const b2a=')
rep('return C})();window.drRexCatch=drRexCatch;','return C})();window.drRexCatch=drRexCatch;try{window.drCatchInstall&&window.drCatchInstall(drRexCatch,{T,sc:()=>sc,rexM:()=>rexM,dino:()=>dino,chase:()=>chase,px:()=>px,state:v=>{state=v},beep:(a,b,c)=>beep(a,b,c),shake:v=>{shake=Math.max(shake,v)}})}catch(e){console.warn("drCatchInstall",e)};')

# 49 (19-dic) Ronda "revivir / nitidez / objetos": ver fuente/ronda19dic.js (CSS y ajustes) y los cambios de abajo.
#    Brillo: bloom más bajo y solo con brillos reales, bruma del horizonte y destello del sol casi quitados, reflejos a la mitad, curva S más suave.
rep('U.uBloomI.value=.35;const W=','U.uBloomI.value=.16;const W=')
rep('o=vec4(c*smoothstep(.9,1.0,l),1.0);','o=vec4(c*smoothstep(.96,1.2,l),1.0);')
rep('.09*exp(-dy*dy*60.0)','.025*exp(-dy*dy*60.0)')
rep('*(.75+.25*sin(sa*16.0))*.06;','*(.75+.25*sin(sa*16.0))*.025;')
rep('drV=mix(drV,drV*drV*(3.0-2.0*drV),.2)','drV=mix(drV,drV*drV*(3.0-2.0*drV),.1)')
rep('sc.environmentIntensity=dxF.env?.6:0','sc.environmentIntensity=dxF.env?.3:0')
rep('.35+.15*swN};nb.__sw=1','.16+.1*swN};nb.__sw=1')
#    Nitidez sin costo de GPU extra: el mismo pase de reescalado afila más (sin tocar la resolución interna).
rep('uSharpness:{value:.16}','uSharpness:{value:.4}')
rep('float sharp=uSharpness*(.35+.65*contrast);','float sharp=uSharpness*(.5+.5*contrast);')
rep('mn-vec3(.012));vec3 safeHi=min(vec3(1.0),mx+vec3(.012));','mn-vec3(.03));vec3 safeHi=min(vec3(1.0),mx+vec3(.03));')
#    Huevos: más color (naranja intenso con manchas oscuras) y 30 % más grandes para que se vean sobre la pista clara.
rep('addColorStop(0,"#f3dca0");gr.addColorStop(1,"#d9b36a")','addColorStop(0,"#ffb938");gr.addColorStop(1,"#e0701a")')
rep('emissive:1708032,roughness:.45','emissive:2631680,roughness:.45')
rep('o.m.scale.setScalar((window.drK||1)*(kind==="fossil"?1.9:1));o.z=z','o.m.scale.setScalar((window.drK||1)*(kind==="fossil"?1.9:kind==="egg"?1.3:1));o.z=z')
s+='\n<script id="drRonda19JS">\n'+open('/tmp/dr/build/ronda19dic.js').read()+'\n</script>\n'
s+=glb('drTrex','/tmp/dr/build/trex/trex.glb')
s+=glb('drAlanPoses','/tmp/dr/build/trex/alan_poses.glb')
s+=glb('drPajaritos','/tmp/dr/build/trex/pajaritos.glb')
s+='\n<script id="drTrexJS">\n'+open('/tmp/dr/build/trex/trex.js').read()+'\n</script>\n'
# 48b (19-dic, PR #25) JEFE FINAL DEL MUNDO 1 "Pterodáctilo de Fuego": modelo, huesos y animaciones hechos en Blender (jefes/blender/).
#    Aparece en vez del jefe de los huesos cuando lo has derrotado 3 veces (localStorage drJefeHuesosWins). El jefe de los huesos no cambia.
s+=glb('drJefeFinalGLB','/tmp/dr/build/jefes/ptero_jefe_final.glb')
s+=glb('drBolaFuegoGLB','/tmp/dr/build/jefes/bola_fuego.glb')
s+='\n<script id="drFasesJS">\n'+open('/tmp/dr/build/jefes/fases.js').read()+'\n</script>\n'
s+='\n<script id="drJefeFinalJS">\n'+open('/tmp/dr/build/jefes/ptero_final.js').read()+'\n</script>\n'
# 48c (20-dic) JEFE DEL MUNDO 3 (Toqui) "Árbol Guardián": modelo del usuario aligerado, con huesos y animaciones hechos en Blender (jefes/arbol/).
#    3 árboles chicos seguidos y luego el gigante; lanzan rocas del Toqui 2.0. Lo activa mejoras_inmodule.js (WIN===2).
s+=glb('drArbolGLB','/tmp/dr/build/jefes/arbol/arbol_jefe.glb')
#    (20-dic) los 3 chicos son el ARBOLITO GUARDIÁN: modelo propio en miniatura (arbol_chico.glb, arbol_jefe.py ... chico).
s+=glb('drArbolChicoGLB','/tmp/dr/build/jefes/arbol/arbol_chico.glb')
s+='\n<script id="drArbolJS">\n'+open('/tmp/dr/build/jefes/arbol/arbol_boss.js').read()+'\n</script>\n'
# 48d (20-dic) JEFE DE CERRO GUIDO (Magallanes, Stegouros) "Guardián de Roca": gólem del usuario (Meshy) aligerado, con sus huesos y
#    animaciones + 6 nuevas hechas en Blender (jefes/golem/). 3 chicos y el gigante; columnas de roca y costillas fósiles;
#    se vence con cristales de poder geológico. Lo activa mejoras_inmodule.js (WIN===4).
s+=glb('drGolemGLB','/tmp/dr/build/jefes/golem/golem_jefe.glb')
s+=glb('drGolemMiniGLB','/tmp/dr/build/jefes/golem/golem_mini.glb')
s+='\n<script id="drGolemJS">\n'+open('/tmp/dr/build/jefes/golem/golem_boss.js').read()+'\n</script>\n'
# 52 (20-dic) JEFE DE HORNITOS "Coloso de Lava": modelo de la usuaria (magma-elemental.glb) aligerado, con huesos y animaciones en Blender
#    (jefes/blender_coloso/). 3 rondas con un Coloso pequeño (coloso_mini.glb, mismo esqueleto) y luego el Coloso grande (bombas y cráteres por los carriles); se apaga con huevos de agua.
s+=glb('drColosoGLB','/tmp/dr/build/jefes/coloso_lava.glb')
s+=glb('drColosoMiniGLB','/tmp/dr/build/jefes/coloso_mini.glb')
s+='\n<script id="drColosoJS">\n'+open('/tmp/dr/build/jefes/coloso_lava.js').read()+'\n</script>\n'
# 53 (20-dic) JEFE DE LOMA KOKEN "Golem de Agua": gigante del usuario (frost-giant-light.glb) vuelto de agua en Blender, con huesos y
#    animaciones (jefes/golem_agua/blender/). 3 rondas con un golem pequeño (golem_agua_mini.glb) y luego el grande: olas, rocas de agua
#    que revientan en chorros y amonites que ruedan; siempre un carril libre. Se vence con arpones de hueso (pieza z9 = doble daño).
s+=glb('drGolemAguaGLB','/tmp/dr/build/jefes/golem_agua/golem_agua.glb')
s+=glb('drGolemAguaMiniGLB','/tmp/dr/build/jefes/golem_agua/golem_agua_mini.glb')
s+='\n<script id="drGolemAguaJS">\n'+open('/tmp/dr/build/jefes/golem_agua/golem_agua.js').read()+'\n</script>\n'
# 57 (20-dic) PELEA FINAL contra el Tiranosaurio Rex (jefes/trex_final.js): tras vencer a los 5 guardianes. T-Rex gigante (modelo con mandíbula de
#    trex.js) + crías de frente por un carril a la vez (siempre uno libre; al enfurecerse, más seguidas y de a 2), rocas del cielo; se vence con
#    los objetos de todos los mundos (la pista los "viste": huevo de agua, arpón, roca, amonite, fuego, oro, cristal, hoja, meteorito).
s+='\n<script id="drTrexFinalJS">\n'+open('/tmp/dr/build/jefes/trex_final.js').read()+'\n</script>\n'
# 54 (20-dic) MUNDOS ORDENADOS POR AÑO DE HALLAZGO: 0 Hornitos (Arackar 1993), 1 Atacama (Atacamatitán 2001), 2 Toqui (Chilesaurus 2004),
#    3 Loma Koken (Gonkoken 2013), 4 Cerro Guido (Stegouros 2018). El progreso (SV.story, SV.jefes, ranking, jefes, tarjetas) va por POSICIÓN
#    (window.drPos); el escenario/colores/música siguen por "casilla" WIN (window.drSLOT[pos] = 3,1,2,4,4): Hornitos usa la casilla del
#    Mundo 4, Loma Koken y Cerro Guido comparten la casilla de Magallanes 2.0. El Aysén 2.0 (casilla 0) ya no se usa. Ver mundos-orden.md.
def rep2(old,new,count=1):
    global s
    n=s.count(old)
    assert n==count,(old[:70],n)
    s=s.replace(old,new)
rep2('const WD=[{n:"Jungla','window.drSLOT=[3,1,2,4,4];window.drPos=0;function drGo(p){p=Math.max(0,Math.min(4,p|0));window.drPos=p;setWorld(window.drSLOT[p])}window.drGo=drGo;\nconst WD=[{n:"Jungla')
# progreso guardado: migración del orden viejo (Aysén, Atacama, Toqui, Hornitos, Magallanes) al nuevo
rep2('catch(e){return{}}})());const save=()=>','catch(e){return{}}})());(function(){if(SV.ord===2)return;try{const J=SV.jefes||{},o=SV.story|0,map={0:1,1:1,2:2,3:0,4:3},nj={};\n if(SV.ord!==1){const g=k=>J[k]|0;if(g(3))nj[0]=g(3);if(g(0)+g(1))nj[1]=g(0)+g(1);if(g(2))nj[2]=g(2);if(g(4))nj[3]=g(4);SV.jefes=nj;SV.story=o>=5?4:o>=3?3:o>=2?2:1;if(typeof SV.worldSel==="number")SV.worldSel=Math.min(map[SV.worldSel]!=null?map[SV.worldSel]:0,SV.story-1);if(Array.isArray(SV.rank))for(const r of SV.rank)if(r&&typeof r.w==="number")r.w=map[r.w]!=null?map[r.w]:0}\n }catch(e){}SV.ord=2})();const save=()=>')
rep2('window.drWG=WG;window.drWN=WD.map(w=>w.n);','window.drWG=WG;window.drWNs=WD.map(w=>w.n);')
# arranque y entradas por posición
rep2('setWorld(0);const CAMS=','drGo(0);const CAMS=')
rep2('setWorld(Math.max(0,Math.min(WD.length-1,Number(world)||0)));','drGo(Number(world)||0);')
rep2('b.addEventListener("click",()=>setWorld(i));ws.appendChild(b)','b.addEventListener("click",()=>drGo(i));ws.appendChild(b)')
rep2('try{setWorld(i);pn.style.display="none"','try{drGo(i);pn.style.display="none"')
rep2('e.stopImmediatePropagation();setWorld(i);window.drWorldPaint','e.stopImmediatePropagation();drGo(i);window.drWorldPaint')
rep2('const i=Number(b.dataset.world);setWorld(i);drLevelScreen','const i=Number(b.dataset.world);drGo(i);drLevelScreen')
rep2('>=SV.story)return false;setWorld(w);closeMenu()','>=SV.story)return false;drGo(w);closeMenu()')
# nombres por posición
rep2('" puntos en "+WD[i-1].n+"','" puntos en "+window.drWN[i-1]+"')
rep2('Mundo elegido: "+WD[i].n+"','Mundo elegido: "+window.drWN[i]+"')
rep2('${WD[r.w]?WD[r.w].n:""}','${window.drWN[r.w]||""}')
rep2('wn=WD[WIN].n,','wn=window.drWN[window.drPos|0],')
rep2('"\\xA1Mundo desbloqueado: "+WD[WIN+1].n+"!"','"\\xA1Mundo desbloqueado: "+window.drWN[window.drPos+1]+"!"')
# progreso por posición
rep2('if(s>=WG[WIN]&&WIN===SV.story-1&&SV.story<5&&(SV.jefes&&SV.jefes[WIN]>0)){','if(s>=WG[window.drPos]&&window.drPos===SV.story-1&&SV.story<5&&(SV.jefes&&SV.jefes[window.drPos]>0)){')
rep2('SV.rank.push({s,w:WIN,','SV.rank.push({s,w:window.drPos,')
rep2('worlds:()=>WD.map((w,i)=>({i,n:w.n,ok:i<(SV.story||1)})),','worlds:()=>window.drWN.map((n,i)=>({i,n,ok:i<(SV.story||1)})),')
rep2('" pts en Mundo "+i+"','" pts en "+(WN[i-1]||"el mundo anterior")+"')
# 55 (20-dic) atacantes por mundo: el T-Rex que venía de frente (pool "raptor") ya no sale NUNCA (el usuario lo pidió quitar);
#    meteoritos + pterodáctilo que tira cosas del cielo SOLO en Atacama (casilla WIN 1). Cada mundo conserva solo sus propios
#    atacantes: los 3 guardianes pequeños de su jefe (coloso/ptero/arbolito/golem de agua/golem de roca).
rep2('dist>80&&raptorT<=0){','false&&dist>80&&raptorT<=0){')
rep2('if(dist>120&&meteorT<=0){meteorT=rnd(11,19);','if(WIN===1&&dist>120&&meteorT<=0){meteorT=rnd(11,19);')
# 56 (20-dic) NITIDEZ Y RENDIMIENTO
#  a) lienzo a resolución casi nativa (tope 2,0×) con la escena igual que antes a 1,5×: el último paso reconstruye 1,5×→nativo con
#     Catmull-Rom de 5 muestras + nitidez en vez de dejar que el navegador estire el lienzo con bilineal. No sube el costo de la escena.
#     OPCIONAL (21-dic): apagado por defecto porque el lienzo a 2,0× costaba 53-56 FPS en Alto; se enciende con localStorage drNativo="1" (botón en Avanzado).
rep2('const dr2DprCap=DRQPR[drQ0]||2;let dr2DisplayPR=Math.min(devicePixelRatio||1,dr2DprCap);window.drSetPR=v=>{dr2DisplayPR=Math.min(devicePixelRatio||1,v)};',
 'const dr2DprCap=DRQPR[drQ0]||2;const drNat=!!(window.drExtOn&&window.drExt.nat);let dr2DisplayPR=Math.min(devicePixelRatio||1,drNat?2:dr2DprCap);window.drSetPR=v=>{pr=Math.min(devicePixelRatio||1,v);if(!drNat)dr2DisplayPR=pr};')
rep2('let pr=dr2DisplayPR;window.dr2DeviceProfile=','let pr=Math.min(devicePixelRatio||1,dr2DprCap);window.dr2DeviceProfile=')
rep2('DR2_RECON_NEW=`vec3 spatialReconstruct(vec2 uv){return texture(tDiffuse,uv).rgb;}`',
 'DR2_RECON_NEW=drNat?`vec3 spatialReconstruct(vec2 uv){vec2 pos=uv*uInputSize;vec2 c=floor(pos-.5)+.5;vec2 f=pos-c;vec2 w0=f*(-.5+f*(1.-.5*f));vec2 w1=1.+f*f*(-2.5+1.5*f);vec2 w2=f*(.5+f*(2.-1.5*f));vec2 w3=f*f*(-.5+.5*f);vec2 w12=w1+w2;vec2 t12=(c+w2/w12)*uTexel;vec2 t0=(c-1.)*uTexel;vec2 t3=(c+2.)*uTexel;vec3 r=texture(tDiffuse,vec2(t12.x,t0.y)).rgb*(w12.x*w0.y)+texture(tDiffuse,vec2(t0.x,t12.y)).rgb*(w0.x*w12.y)+texture(tDiffuse,t12).rgb*(w12.x*w12.y)+texture(tDiffuse,vec2(t3.x,t12.y)).rgb*(w3.x*w12.y)+texture(tDiffuse,vec2(t12.x,t3.y)).rgb*(w12.x*w3.y);float ws=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;return r/ws;}`:`vec3 spatialReconstruct(vec2 uv){return texture(tDiffuse,uv).rgb;}`')
#  b) anisotropía 16 (la regla del proyecto; estaba en 8): suelo y paredes inclinados nítidos a distancia, casi sin costo
rep2('maxA=Math.min(8,R.capabilities.getMaxAnisotropy())','maxA=Math.min(16,R.capabilities.getMaxAnisotropy())')
_n=s.count('Math.min(8,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1)');assert _n==5,_n
s=s.replace('Math.min(8,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1)','Math.min(16,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1)')
#  c) TIRONES: Uint8Array.from(atob(x),callback) tardaba 220-290 ms por cada GLB grande (jefes, T-Rex, mundos) y congelaba el juego
#     al cargarlos; un bucle simple lo hace en 15-27 ms (medido, mismo equipo). Todas las decodificaciones pasan por drB64.
import re as _re3
_pat=_re3.compile(r'Uint8Array\.from\(atob\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\),\s*(?:c=>c\.charCodeAt\(0\)|function\(c\)\{return c\.charCodeAt\(0\)\})\)')
s,_nb=_pat.subn(lambda m:'(window.drB64?window.drB64('+m.group(1)+'):Uint8Array.from(atob('+m.group(1)+'),c=>c.charCodeAt(0)))',s)
print('decodificaciones base64 aceleradas:',_nb);assert _nb>=15,_nb
# 59 (21-dic) NIVEL EXTREMO + base fija en 1,5×: Bajo/Medio/Alto = 60 FPS y 1,5× siempre (solo suben MSAA/sombras/etc.).
#  Extremo (opcional, no por defecto): FPS 60/90/120, resolución 1,5-2,0×, MSAA ×4/×8, sombras reales, nitidez nativa. Ver fuente/extremo.js
rep2('const DRQPR={bajo:window.drPR1,medio:window.drPR1,alto:window.drPR1};','const DRQPR={bajo:window.drPR1,medio:window.drPR1,alto:window.drPR1,extremo:window.drExt.pr};')
rep2('Math.min(drQ0==="alto"?4:2,dr2GL.getParameter(dr2GL.MAX_SAMPLES)||0)','Math.min(drQ0==="extremo"?window.drExt.ms:drQ0==="alto"?4:2,dr2GL.getParameter(dr2GL.MAX_SAMPLES)||0)')
rep2('alto:{res:1,sh:true,an:true,dn:1,pr:window.drPR1,ms:4}};','alto:{res:1,sh:true,an:true,dn:1,pr:window.drPR1,ms:4},extremo:{res:1,an:true,dn:1,get sh(){return!!window.drExt.sh},get pr(){return window.drExt.pr},get ms(){return window.drExt.ms}}};')
rep2('if(!init){try{localStorage.setItem("drQual",l)}catch(e){}}\n drQualMark()}','if(!init){try{localStorage.setItem("drQual",l)}catch(e){}}\n try{window.drExtAplicar&&window.drExtAplicar(l)}catch(e){}\n drQualMark()}')
rep2('<button type="button" data-drq="alto">Alto</button></div>','<button type="button" data-drq="alto">Alto</button><button type="button" data-drq="extremo">Extremo</button></div>')
rep2('function dr2SetShadows(on){on=false;','function dr2SetShadows(on){on=!!(on&&window.drQualName==="extremo"&&window.drExt.sh);')
rep2('dr2DeviceTier==="medio"?1024:1536;const shadowSize','dr2DeviceTier==="medio"?1024:(window.drQualName==="extremo"?2048:1536);const shadowSize')
rep2('dr2MaxSamples=dr2GL.getParameter(dr2GL.MAX_SAMPLES)||0;','dr2MaxSamples=dr2GL.getParameter(dr2GL.MAX_SAMPLES)||0;window.drMaxSamples=dr2MaxSamples;')
# 58 (21-dic) ESTRUCTURA UNIFORME DE JEFES + ELEMENTOS MÁS GRANDES + FÁCIL MÁS FÁCIL
#  a) vanguardia (jefes/vanguardia.js): atacantes de cada mundo que corren de frente (23-dic: ya no son bolitas), sueltos en la carrera y en oleada antes de los 3 mini jefes y del jefe real.
s+='\n<script id="drVanguardiaJS">\n'+open('/tmp/dr/build/jefes/vanguardia.js').read()+'\n</script>\n'
#  b) en Fácil, durante el encuentro con el jefe, las filas de obstáculos salen más separadas (mejoras_inmodule.js: drBossRelax)
rep2('cur+=(Math.max(15,speed*.85)+rnd(0,6))*drDifficultySpacing','cur+=(Math.max(15,speed*.85)+rnd(0,6))*drDifficultySpacing*(window.drBossRelax?window.drBossRelax():1)')
#  c) los objetos que Alan recoge para atacar (huevos de agua, arpones, huesos, cristales...) salen 1,8x más grandes en la pista (drBossAPI.put2)
# 56 (22-dic, rehecho el 24-dic) ALAN MONTADO EN LOS CINCO DINOS: dinos/monturas.js une el dino, Alan y la montura hecha en Blender
#   (dinos/monturas_kit.glb, taller en dinos/montura3d). Corredores "M_<dino>". Se elige en Perfil > Correr con Alan (localStorage drHomeHero)
#   y reemplaza a Alan en la carrera y en el inicio. Ya no existe n_chile_alan.glb (Alan repetido dentro del dino).
s+=glb('drMonturas','/tmp/dr/build/dinos/monturas_kit.glb')
s+='\n<script id="drMonturasJS">\n'+open('/tmp/dr/build/dinos/agacha.js',encoding='utf-8').read()+open('/tmp/dr/build/dinos/monturas.js',encoding='utf-8').read()+'\nwindow.DR_MONTA_IMG={'+','.join('%s:"data:image/webp;base64,%s"'%(_k,base64.b64encode(open('/tmp/dr/build/dinos/montas/'+_k+'.webp','rb').read()).decode()) for _k in ('alan','chile','atacama','arackar','stego','gonkoken'))+'};\n</script>\n'
rep('const el=document.getElementById("drChi_"+k),GL=window.GLTFLoaderLocal;if(!el||!GL)return null;','if(k.slice(0,2)==="M_"){const e={owner:null,p:window.drMontar(k.slice(2)).then(g=>{if(window.drViste)window.drViste(g._alan);return g})};L.push(e);return e}\n const el=document.getElementById("drChi_"+k),GL=window.GLTFLoaderLocal;if(!el||!GL)return null;')
rep('const s=(CHI_H[k]||2)/R.h;','const s=gl._esc||(CHI_H[k]||2)/R.h;')
rep('[1,2,3,4,5].includes(spI)','([1,2,3,4,5].includes(spI)||/^M_/.test(dino.chi))')
# Alan (SP[0]) se construye montado si se eligió un dino
rep('b:()=>alanDino(()=>buildDino()),pk:{}}','b:()=>{const mt=window.drMonta();return mt?chiDino("M_"+mt,drPH):alanDino(()=>buildDino())},pk:{}}')
# 60 (22-dic) PROGRESIÓN, PODERES Y PELIGROS (informe aprobado por la dueña)
#  progreso_inmodule.js: mundos y dinosaurios por hitos (jefe + metros + fósiles), medallas de Extremo, nido, reto diario.
#  poderes_inmodule.js: medallones, poderes de los guardianes (alas, fuego, tormenta, tiempo lento, roca), fruta = corazón, ×2 real, un peligro por mundo.
#  progreso_ui.js: marcador de poderes, metas al terminar, celebraciones y "El viaje de Alan" (Modo Historia).
_a='window.drFichaCount=()=>{let n=0;for(let i=1;i<FD.length;i++)if(window.drFichaOK(i))n++;return n};'
rep2(_a,_a+open('/tmp/dr/build/progreso_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/poderes_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/sensacion_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/mundos_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/choques_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/vida_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/jefes/entrada_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/cielo/clima_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/jefes/metas_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/mundo100_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/gestos_inmodule.js',encoding='utf-8').read()+open('/tmp/dr/build/derrota_inmodule.js',encoding='utf-8').read())
s+='\n<script id="drProgresoJS">\n'+open('/tmp/dr/build/progreso_ui.js').read()+'\n</script>\n'
# 70 (23-dic) PRIMEROS 60 SEGUNDOS GUIADOS: tutorial jugable de la primera carrera (tutorial_inmodule.js). Va al final del módulo del juego,
#    después de las reglas de los mundos, para mandar sobre ellas mientras dura.
rep2(' window.drMundos={reg,fRegla,refresca};\n})();',' window.drMundos={reg,fRegla,refresca};\n})();\n'+open('/tmp/dr/build/tutorial_inmodule.js').read())
#  (22-dic) la enredadera (agacharse) sale en todos los mundos, cada uno con su versión (mundos_inmodule.js)
rep2('function put(kind,lane2,z,y){if(kind==="vine"&&WIN!==0&&WIN!==3)kind="log";','function put(kind,lane2,z,y){')
#  el mundo siguiente ya no depende del puntaje (lo abre progreso_inmodule.js al terminar la carrera)
rep2('if(s>=WG[window.drPos]&&window.drPos===SV.story-1','if(false&&window.drPos===SV.story-1')
#  causa del "dinosaurio desbloqueado" falso: al abrir el juego se guardaba 0 fichas y la primera derrota celebraba las que ya estaban abiertas.
rep2("const unl=()=>{try{return window.drFichaCount?window.drFichaCount():0}catch(_){return 0}};","const unl=()=>{try{return window.drFichaCount?window.drFichaCount():-1}catch(_){return -1}};")
rep2("seen=r===null?unl():+r;localStorage.setItem('drArtSeen',seen)}catch(_){}","seen=r===null?-1:+r}catch(_){}")
rep2("try{const u=unl();if(u>seen){pending=true;seen=u;","try{const u=unl();if(u<0){}else if(u>seen){seen=u;")
#  el juego SIGUE abriendo en modo prueba, con todo desbloqueado (pedido del usuario, 22-dic). La progresión se activa con el botón
#  "Jugar con progreso real" de Configuración (progreso_ui.js); cada modo tiene su propio guardado.
#  tiempo lento y cámara lenta al vencer a un jefe
rep2('function step(dt){clock+=dt;','function step(dt){dt*=window.drTS||1;clock+=dt;')
#  textos: qué falta de verdad
rep2('toast("Necesitas "+DU[i]+" huevos (tienes "+SV.eggs+")")','toast(window.drDinoReq?window.drDinoReq(i):"Dinosaurio bloqueado",3)')
rep2('toast("Llega a "+WG[Math.max(0,i-1)]+" puntos en el mundo anterior")','toast(window.drMundoTxt?window.drMundoTxt(i):"Mundo bloqueado",3)')
rep2('toast("\\u{1F512} Haz "+WG[i-1]+" puntos en "+window.drWN[i-1]+" para abrir este mundo y escapa de su jefe",2.6)','toast("\\u{1F512} "+(window.drMundoTxt?window.drMundoTxt(i):"Mundo bloqueado"),3)')
rep2('"\\u{1F512} "+DU[i]+" huevos"','"\\u{1F512} "+Math.round((window.drDinoPct?window.drDinoPct(i):0)*100)+" %"')
rep2('<small>Meta: ${WG[i]} puntos y escapar del jefe</small>','<small>${i<SV.story?"Abierto":window.drMundoTxt?window.drMundoTxt(i):""}</small>')
rep2('"<i>🔒</i><b>Meta: "+(WG[i-1]||0).toLocaleString("es-CL")+" pts en "+(WN[i-1]||"el mundo anterior")+"</b>"','"<i>🔒</i><b>"+(window.drMundoTxt?window.drMundoTxt(i):"Bloqueado")+"</b>"')
rep2('function needTxt(fi){return fos()<REQ[fi]?"🦴 "+REQ[fi]:"⏱ "+wait(fi)+" min"}','function needTxt(fi){return Math.round((window.drDinoPct?window.drDinoPct(fi):0)*100)+" %"}')
#  dificultad: ayudas y ritmo por nivel (cfg.js, economia.niveles)
rep2('function spawnRow(z){const r=Math.random(),f=Math.floor(Math.random()*3),a=(f+1)%3,b=(f+2)%3;if(r<.12)drSpawnLine(','function spawnRow(z){const r=window.drFilaR?window.drFilaR(Math.random()):Math.random(),f=Math.floor(Math.random()*3),a=(f+1)%3,b=(f+2)%3;if(r<.12)drSpawnLine(')
rep2('r<.55+window.DR_CFG.economia.reliquia&&lives<3','r<.55+(window.drAyudaP?window.drAyudaP("reliquia"):0)&&lives<3')
rep2('if(Math.random()<window.DR_CFG.economia.powerUp*','if(Math.random()<(window.drAyudaP?window.drAyudaP("powerUp"):window.DR_CFG.economia.powerUp)*')
rep2('put(["magnet","shield","x2","dj"][Math.floor(Math.random()*4)],f,z-7,.7)','put(window.drPUp?window.drPUp():"magnet",f,z-7,.7)')
rep2('else if(action==="revive"){','else if(action==="revive"){if(window.drReviveQueda&&!window.drReviveQueda()){$("drDefeatHint").textContent="En esta dificultad ya no puedes revivir.";return}')
# 61 (22-dic) AUDITORÍA: el escenario ya no se rompe al volver a un mundo, y cada cuadro manda menos trabajo a la GPU sin cambiar la imagen.
#  vista.js: window.drVista decide qué árboles, rocas y tramos puede ver la cámara; va antes de los mundos de Blender, que lo usan.
_a='\n<script id="drMundo2JS">'
rep2(_a,'\n<script id="drVistaJS">\n'+open('/tmp/dr/build/vista.js').read()+'\n</script>\n'+_a)
rep2('const DRB={value:new T.Vector4(0,0,20,0)};','const DRB=window.drBend={value:new T.Vector4(0,0,20,0)};')
#  causa del "mundo destruido": la precarga anotaba los objetos con el mundo ANTERIOR todavía puesto; al primer dibujo ese mundo salía de la
#  escena, quedaba apagado y ya nadie lo volvía a encender. Ahora primero se cambia el escenario y se devuelve todo lo que se tocó.
rep2('sc.updateMatrixWorld(true);const draw=[],texs=new Set;','await window.drVista.mundo();sc.updateMatrixWorld(true);const draw=[],texs=new Set;')
rep2('sc.traverse(o=>{saved.push([o,o.visible,o.frustumCulled,o.isInstancedMesh?o.count:0])});','{const ya=new Set,an=o=>{ya.add(o);saved.push([o,o.visible,o.frustumCulled,o.isInstancedMesh?o.count:0])};sc.traverse(an);for(const o of draw)if(!ya.has(o))an(o)}')
#  dos mundos pueden compartir casilla: la precarga se repite al cambiar de mundo, no solo de casilla
rep2('WIN+"|"+drWarmSig()','WIN+"|"+window.drPos+"|"+drWarmSig()',2)
#  salir de la app durante el 3-2-1 dejaba la cuenta corriendo y la partida seguía sola: ahora vuelve a la pausa
rep2('document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="play")doPause()});','const drPausaYa=window.drPausaYa=()=>{if(window.drCuentoOn)return;if(cdT){clearInterval(cdT);cdT=0;pz.classList.remove("cd")}if(state==="play")doPause()};document.addEventListener("visibilitychange",()=>{if(document.hidden)drPausaYa()});')
#  si el teléfono quita la memoria gráfica (app en segundo plano) se rehacen los reflejos y la partida vuelve en pausa, no corriendo
rep2('sc.environment=pm2.fromScene(new window.DRADD.RoomEnvironment(),.04).texture;pm2.dispose()}}catch(e){}','sc.environment=pm2.fromScene(new window.DRADD.RoomEnvironment(),.04).texture;pm2.dispose()}}catch(e){}\nwindow.drLuzNueva=()=>{if(!(window.DRADD&&window.DRADD.RoomEnvironment))return;const pm=new T.PMREMGenerator(R),v=sc.environment;sc.environment=pm.fromScene(new window.DRADD.RoomEnvironment(),.04).texture;pm.dispose();try{v&&v.dispose()}catch(e){}};')
rep2('if(dr2WasPlayingBeforeContextLoss){paused=false;state="play";msg.hidden=true}','try{window.drLuzNueva&&window.drLuzNueva()}catch(e){console.warn("reflejos",e)}if(dr2WasPlayingBeforeContextLoss){state="play";msg.hidden=true;if(pz.hidden){paused=false;doPause()}else paused=true}')
#  revivir cobraba bien, pero el aviso mostraba el precio de la PRÓXIMA vez (decía −200 al pagar 100)
rep2('SV.coins=wallet-DR_REVIVE_COST;','const drPago=DR_REVIVE_COST;SV.coins=wallet-drPago;')
rep2('toast("\\xA1A correr! \\u2212"+DR_REVIVE_COST+" monedas",2)','toast("\\xA1A correr! \\u2212"+drPago+" monedas",2)')
# 62 (22-dic) CERRO GUIDO con escenario propio (mundo7/blender/kit_cerroguido2.py → cerroguido2_kit.glb). Antes repetía el de Loma Koken.
#    Comparte la casilla 4 (reglas, premios y colores base) y se elige por la posición (window.drPos===4). Cielo de tarde fría, lila claro.
rep2('try{window.drM6Step&&window.drM6Step(ds)}catch(e){}','try{window.drM6Step&&window.drM6Step(ds)}catch(e){}try{window.drM7Step&&window.drM7Step(ds)}catch(e){}')
s+=glb('drMundo7Kit','/tmp/dr/build/mundo7/cerroguido2_kit_luz.glb')
s+='\n<script id="drMundo7JS">\n'+open('/tmp/dr/build/mundo7/cerroguido2.js').read()+'\n</script>\n'
s+='\n<script id="drMundoDet">\n'+open('/tmp/dr/build/comun/detalle.js',encoding='utf-8').read()+'\n</script>\n'  # 25-dic: sombras planas, contorno, matas, polvo y destellos de los 5 mundos
rep2('tD.setHex(W.day);tN.setHex(W.night)','tD.setHex(W===WD[4]&&window.drPos===4?0xb9c4ee:W.day);tN.setHex(W.night)',2)
# 63 (23-dic) INFORME APROBADO: cada golpe quita UN corazón. Antes, con el T-Rex detrás (6 s tras el primer golpe), otro golpe terminaba la carrera
#    aunque quedaran corazones. Ahora el T-Rex atrapa a Alan con el último corazón; en Extremo sigue atrapando al segundo golpe.
rep2('if(drT.trex&&rexT>0&&chSt!==2){lives=0;','if(drT.trex&&rexT>0&&chSt!==2&&(lives<=1||drDifficulty==="extreme")){lives=0;')
# 67 (23-dic) CARRERA RÁPIDA Y MODO HISTORIA SIN ADELANTOS. "Jugar Solo" pasa a "Carrera rápida": siempre se elige entre los mundos ya abiertos
#    (el botón Mundos abre la misma lista) y nunca abre mundos nuevos. window.drHist = la carrera es del Modo Historia (progreso_inmodule.js).
rep2('else if(a==="solo"){drHome.style.display="none";if(window.drPlaySaved&&window.drPlaySaved())return;window.drWorldPickOn=false;drLevelScreen.style.display="flex"}','else if(a==="solo"){window.drOpenWorlds()}')
rep2('window.drOpenWorlds=function(){window.drWorldPickOn=true;','window.drOpenWorlds=function(){window.drWorldPickOn=false;window.drHist=false;window.drDiario=null;')
rep2('"Jugar Solo","Jugar Solo"','"Carrera r\\xE1pida","Carrera r\\xE1pida"')
rep2('\\u25B6 Jugar Solo</button>','\\u25B6 Carrera r\\xE1pida</button>')
rep2('! Toca Jugar Solo para correr"','! Toca Carrera r\\xE1pida para correr"')
# 64 (23-dic) obstáculos, fósiles y piezas de los peligros hechos en Blender (obstaculos/blender); los usa mundos_inmodule.js
s+=glb('drObstKit','/tmp/dr/build/obstaculos/obstaculos_kit_luz.glb')  # igual a obstaculos_kit.glb con luz horneada (comun/blender/hornea_luz.py)
# 65 (23-dic) poderes hechos en Blender (poderes/blender): modelo 3D en la pista e ícono del marcador
s+=glb('drPodKit','/tmp/dr/build/poderes/poderes_kit.glb')
s+='\n<script id="drIcos">\n'+open('/tmp/dr/build/poderes/iconos.js').read()+'</script>\n'
# 66 (23-dic) las 12 mascotas de la tienda hechas en Blender (mascotas/blender): modelos con huesos (la tienda conserva sus dibujos)
s,_n=re.subn(r'window\.DR_PETGLB=\{[^}]*\};',lambda m:open('/tmp/dr/build/mascotas/modelos.js').read().split('*/\n',1)[1].strip(),s); assert _n==1,_n
_a=s.index('const PETGLB={'); _b=s.index('};',_a)+2
s=s[:_a]+'const PETGLB={m1:["p_m1",{fly:1,h:.62}],m2:["p_m2",{h:.62}],m3:["p_m3",{h:.7}],m4:["p_m4",{h:.72}],m5:["p_m5",{h:.72}],m6:["p_m6",{h:.66}],m7:["p_m7",{h:.72}],m8:["p_m8",{h:.7}],m9:["p_m9",{h:.56}],m10:["p_m10",{h:.82}],m11:["p_m11",{h:.74}],m12:["p_m12",{h:.8}]};'+s[_b:]
# 68 (23-dic) CHOQUES "SIN OBSTÁCULO" (choques_inmodule.js; T-Rex y Alan hundidos: trex/trex.js; arcos: mundos_inmodule.js bajaArco)
#  a) los jefes y atacantes usan el MISMO arreglo de carriles del juego: en el teléfono el carril lateral está en 3,56 y ellos dibujaban en 2,4
rep2('const LANES=[2.4,0,-2.4];const SPAN=160','const LANES=window.drLanes=window.drLanes||[2.4,0,-2.4];const SPAN=160')
rep2('hurt:o=>hurt(o),','hurt:(o,q)=>hurt(o,q),')
#  b) el obstáculo golpeado ya no desaparece: queda a la vista, corrido a un lado, y no vuelve a golpear
rep2('if(inv>0)return;if(o){o.on=false;o.m.visible=false}if(shield)','if(inv>0)return;if(o){o.gol=1;o.gt=0;o.gs=0}if(shield)')
rep2('if(inVisibleRange){o.m.position.x=o.x;','if(inVisibleRange){o.m.position.x=o.x+(o.gol?window.drEmpuja(o,dt):0);')
rep2('if(window.drL2.p1dead||!o.on||','if(window.drL2.p1dead||!o.on||o.gol||')
rep2('if(!o)return;o.on=true;','if(!o)return;o.on=true;o.gol=o.gs=0;')
rep2('if(!o)return null;o.on=true;','if(!o)return null;o.on=true;o.gol=o.gs=0;')
#     (la mascota que rompe troncos también pasa el motivo del golpe)
rep2('const _hu=hurt;hurt=function(o){','const _hu=hurt;hurt=function(o,q){')
rep2('return _hu(o)','return _hu(o,q)')
#  c) el meteorito dice su nombre al golpear
rep2('Math.abs(px-o.x)<1.3&&py<1.4)hurt(null)','Math.abs(px-o.x)<1.3&&py<1.4)hurt(null,"un meteorito|sal del círculo")')
rep2('Math.abs(px-LANES[r.lane])<1.25&&py<1.5)hurt(null)','Math.abs(px-LANES[r.lane])<1.25&&py<1.5)hurt(null,"una roca que cayó del cielo|cambia de carril")')
# 69 (23-dic) DINOSAURIO FUERA DE LA PISTA: la escena del T-Rex quedaba activa al volver al inicio desde la derrota y el juego no volvía a colocar al corredor
rep2('const g=dino.g,w=clock*speed*.55;if(window.drRexCatch&&window.drRexCatch.anim){}','const g=dino.g,w=clock*speed*.55;if(window.drRexCatch&&window.drRexCatch.anim&&(state==="ready"||state==="play")){window.drRexCatch.clear();g.position.set(px,.15,0)}if(window.drRexCatch&&window.drRexCatch.anim){}')
rep2('function returnToOriginalHome(){hideDefeatMenu();endRun();paused=false;state="ready";','function returnToOriginalHome(){hideDefeatMenu();endRun();paused=false;state="ready";lane=1;py=0;vy=0;')
#     sin tamaño de pantalla (al volver a la app) no se recalculan los carriles: darían un valor inválido
rep2('function drFitLanes(){try{','function drFitLanes(){if(!(innerWidth>0&&innerHeight>0))return;try{')
# 70 (23-dic) VIDA DE LA APP Y RED (vida_inmodule.js, vida.js, lan.js): salir, volver, apagarse, batería, sonido y desconexiones
#  a) la cuenta 3-2-1 de revivir seguía corriendo fuera de la app; y una carrera que empezaba mientras cargaba en segundo plano arrancaba sola al volver
rep2('pz.classList.remove("cd")}if(state==="play")doPause()};document.addEventListener("visibilitychange",()=>{if(document.hidden)drPausaYa()});',
 'pz.classList.remove("cd")}if(window.drReviveTimer){clearInterval(window.drReviveTimer);window.drReviveTimer=null;const c=$("drReviveCountdown");if(c)c.remove();inv=Math.max(inv,1.4);paused=false}if(state==="play")doPause();try{window.drAnotaCarrera&&window.drAnotaCarrera()}catch(e){}};document.addEventListener("visibilitychange",()=>{if(document.hidden||(state==="play"&&!paused))drPausaYa()});')
#  b) sonido: no se enciende solo si está apagado, en pausa o fuera de la app
rep2('if(ac.state!=="running")ac.resume();return ac}','if(ac.state!=="running"&&(!window.drSonOK||window.drSonOK()))ac.resume();return ac}')
rep2('if(!ac)return;if(document.hidden)ac.suspend();else ac.resume()});','if(ac&&window.drSonU)window.drSonU()});')
#  c) en pausa y en el inicio (la carrera no se ve) el mundo se calcula 10 veces por segundo, no 60. No cambia ninguna imagen.
rep2('step(paused?0:Math.min(.05,raw));','if((paused||(state!=="play"&&document.body.classList.contains("drHomeOn")))&&(window.drOcio=(window.drOcio|0)+1)%6);else step(paused?0:Math.min(.05,raw));')
#  d) online: el anfitrión comparaba la contraseña con un dato vacío y rechazaba SIEMPRE al invitado
rep2('DRN.onlineNonce=bytesB64u(randBytes(16));','DRN.nonce=DRN.onlineNonce=bytesB64u(randBytes(16));')
#  e) rival desconectado: un solo camino para LAN y online, con resultado claro (antes: "Esperando que termine el rival…" para siempre)
rep2('function hideRemoteModel(){','window.drRivalFuera=()=>{if(!DRN.active)return;const o=DRN.opp||{};if(o.done)return;DRN.opp=Object.assign({score:0,dist:0,lane:1,py:0},o,{done:true,fuera:true,name:o.name||DRN.partnerName||"Rival"});updateRemoteModel();if(DRN.finished)showNetResult();else toast("El rival se desconect\\xF3. \\xA1Sigue corriendo!",3)};function hideRemoteModel(){')
rep2('if(m.type==="bye"){DRN.opp={...DRN.opp||{},done:true,name:"Rival desconectado"};showNetResult("El otro jugador se desconect\\xF3.")}','if(m.type==="bye")window.drRivalFuera()')
rep2('dc.onclose=()=>{DRN.authed=false;onlineStatus("La conexi\\xF3n online se cerr\\xF3.")}','dc.onclose=()=>{if(DRN.dc!==dc)return;DRN.authed=false;onlineStatus("La conexi\\xF3n online se cerr\\xF3.");window.drRivalFuera()}')
rep2('if(pc.connectionState==="failed"||pc.connectionState==="disconnected")onlineStatus("Conexi\\xF3n interrumpida: "+pc.connectionState)','if(DRN.pc!==pc)return;if(pc.connectionState==="failed"||pc.connectionState==="disconnected")onlineStatus("Conexi\\xF3n interrumpida: "+pc.connectionState);if(pc.connectionState==="failed")window.drRivalFuera()')
rep2('||!DRN.opp.done||DRN.opp.name==="Rival desconectado")return;','||!DRN.opp.done||DRN.opp.fuera)return;')
rep2('$c("drnResultState").textContent=DRN.opp&&DRN.opp.done?','$c("drnResultState").textContent=DRN.opp&&DRN.opp.fuera?"El rival se desconect\\xF3. \\xA1Ganaste la carrera!":DRN.opp&&DRN.opp.done?')
#     online: al iniciar salía el menú de dificultad en vez de la carrera (solo LAN lo evitaba); y 20 s sin noticias = rival desconectado
rep2('$c("hud").style.visibility=cb2.style.visibility="visible";start()}function startLocalTurn','$c("hud").style.visibility=cb2.style.visibility="visible";DRN.oppAt=performance.now();{const p=drDifficultyLaunch;drDifficultyLaunch=true;try{start()}finally{drDifficultyLaunch=p}}}function startLocalTurn')
rep2('if(DRN.opp&&now-(DRN.oppAt||0)>5e3)hideRemoteModel()','if(DRN.opp&&now-(DRN.oppAt||0)>5e3)hideRemoteModel();if(DRN.mode==="online"&&!document.hidden&&now-DRN.oppAt>2e4)window.drRivalFuera()')
#  f) duelo: sin "Reiniciar" en la pausa; "Menú" avisa al rival y cierra la conexión; el rival no puede reanudar mi carrera si estoy fuera de la app
rep2('paused=false;pz.hidden=true;openMenu();reset();state="ready"}','paused=false;pz.hidden=true;openMenu();reset();state="ready";window.drNetSalir&&window.drNetSalir()}')
rep2('const drOldDoPause=doPause;doPause=function(){const was=paused;drOldDoPause();','const drEnDuelo=()=>DRN.active&&(DRN.mode==="lan"||DRN.mode==="online");window.drNetSalir=()=>{if(!drEnDuelo())return;drNetSend({type:"bye"});DRN.active=false;setTimeout(()=>{window.drLanSalir&&window.drLanSalir();backHome()},120)};const drOldDoPause=doPause;doPause=function(){const was=paused;drOldDoPause();{const b=pz.querySelector("[data-a=re]");if(b)b.style.display=drEnDuelo()?"none":""}')
rep2('else if(m.action==="resume"){if(paused&&!cdT)','else if(m.action==="resume"){if(paused&&!cdT&&!document.hidden)')
rep2('window.drNetX={DRN,','window.drNetX={DRN,log:()=>drLogNet(),rivalFuera:()=>window.drRivalFuera(),')
# 71 (23-dic) DUELO JUSTO (duelo_inmodule.js, prelude.js, lan.js): misma pista, salida sincronizada, control de versión y reconexión LAN
#  a) pista: cada tirada que decide algo de la carrera usa la semilla del duelo (drAzar)
_DU='window.drEnDuelo&&window.drEnDuelo()'
rep2('function drSeedRandom(){drRandState=DRN.seed>>>0||1}','let drFilaD=0;function drSeedRandom(){window.drAzarIni(DRN.seed);drFilaD=0}')
rep2('{const old=Math.random;Math.random=drNextRandom;try{return drSpawnRowOriginal(z)}','{const old=Math.random;drRandState=Math.floor(window.drAzarH("fila",++drFilaD)*4294967295)||1;Math.random=drNextRandom;try{return drSpawnRowOriginal(z)}')
rep2('cur+=(Math.max(15,speed*.85)+rnd(0,6))*drDifficultySpacing','cur+=(window.drHueco||(x=>x))(Math.max(15,speed*.85)+rnd(0,6))*drDifficultySpacing')
rep2('&&lives<3)put("relic",f,z,.9)','&&(lives<3||'+_DU+'))put("relic",f,z,.9)')
rep2('*(window.drUpgMul?window.drUpgMul("suerte"):1))put(window.drPUp','*(window.drUpgMul&&!('+_DU+')?window.drUpgMul("suerte"):1))put(window.drPUp')
_AZ=lambda k,a,b:'(%s+window.drAzar("%s")*%s)'%(a,k,b)
rep2('{meteorT=rnd(11,19);const o=put2("meteor",Math.random()<.55?lane:Math.floor(Math.random()*3),(Math.random()<.45?0:rnd(15,60))+speed*1.15)',
 '{meteorT='+_AZ('met',11,8)+';const o=put2("meteor",window.drAzar("met1")<.55&&!('+_DU+')?lane:Math.floor(window.drAzar("met2")*3),(window.drAzar("met3")<.45?0:'+_AZ('met4',15,45)+')+speed*1.15)')
rep2('{if(WIN===1&&Math.random()<.7)wxNext=rnd(35,60);else{wxType=pickWx();wxNext=rnd(20,30)}}else{wxType=0;wxNext=rnd(40,80)}','{if(WIN===1&&window.drAzar("clima3")<.7)wxNext='+_AZ('clima4',35,25)+';else{wxType=pickWx();wxNext='+_AZ('clima',20,10)+'}}else{wxType=0;wxNext='+_AZ('clima1',40,40)+'}')
rep2('t=o[Math.floor(Math.random()*o.length)];wTint.copy(WT[t])','t=o[Math.floor(window.drAzar("clima2")*o.length)];wTint.copy(WT[t])')
rep2('function resetW(){chSt=0;chT=rnd(38,54);','function resetW(){chSt=0;chT='+_AZ('per',38,16)+';')
rep2('chSt=1;chW=2.4+rnd(0,1.2);','chSt=1;chW='+_AZ('per1',2.4,1.2)+';')
rep2('if(fc||Math.random()<.78){chSt=2;chD=rnd(7.5,11)*','if(fc||window.drAzar("per2")<.78){chSt=2;chD='+_AZ('per3',7.5,3.5)+'*')
rep2('else{chSt=0;chT=rnd(34,62);toast("El rugido','else{chSt=0;chT='+_AZ('per4',34,28)+';toast("El rugido')
rep2('if(chD<=0){chSt=0;chT=rnd(52,90);','if(chD<=0){chSt=0;chT='+_AZ('per5',52,38)+';')
#     jefes y atacantes: cada tirada de su código tiene su propia serie
for _id in ['drVanguardiaJS','drJefeFinalJS','drArbolJS','drGolemJS','drColosoJS','drGolemAguaJS']:
    _a=s.index('<script id="%s">'%_id);_b=s.index('</script>',_a);_n=[0]
    def _az(m,_id=_id,_n=_n):
        _n[0]+=1;return 'drAzar("%s%d")'%(_id[2:-2],_n[0])
    _t=re.sub(r'Math\.random\(\)',_az,s[_a:_b]);assert _n[0]>3,_id
    s=s[:_a]+_t+s[_b:]
rep2('if(G.paused||V.on||pend)return;const p=window.drPos|0;','if(G.paused||window.drEspera||V.on||pend)return;const p=window.drPos|0;')
#  b) salida: nada se mueve hasta el 3-2-1 compartido
rep2('function step(dt){dt*=window.drTS||1;','function step(dt){const dtR=dt;if(window.drEspera)dt=0;dt*=window.drEnt?0:window.drTS||1;')  # drEspera: 3-2-1 del duelo · drEnt: entrada del jefe (72) · dtR: tiempo real (73)
rep2('function act(a){if(paused||state==="catch")return;','function act(a){if(paused||state==="catch"||(window.drEspera&&state==="play"))return;')
rep2('try{start()}finally{drDifficultyLaunch=p}}}function startLocalTurn','try{start()}finally{drDifficultyLaunch=p}}window.drDueloInicia()}function startLocalTurn')
#  c) corte de la red: se dice en el marcador y en el resultado
rep2('(DRN.opp.done?" \\xB7 termin\\xF3":"")','(DRN.opp.done?" \\xB7 termin\\xF3":window.drNetRec?" \\xB7 reconectando\\u2026":"")')
rep2('"El rival obtuvo m\\xE1s puntos.":"Esperando que termine el rival\\u2026"','"El rival obtuvo m\\xE1s puntos.":window.drNetRec?"Se cort\\xF3 la conexi\\xF3n con el rival. Esperando que vuelva\\u2026":"Esperando que termine el rival\\u2026"')
#  d) versión en los códigos online (D3 y D4)
rep2('const obj={v:1,room,name,','const obj={v:1,gv:window.drVer(),room,name,')
rep2('const o=readCode($c("drnOfferIn").value,"D3"),pass=','const o=readCode($c("drnOfferIn").value,"D3");{const g=o.gv||{},x=window.drVerMal(g.v,g.b);if(x)throw new Error(x)}const pass=')
rep2('makeCode("D4",{v:1,answer','makeCode("D4",{v:1,gv:window.drVer(),answer')
rep2('const a=readCode($c("drnAnswerIn").value,"D4");','const a=readCode($c("drnAnswerIn").value,"D4");{const g=a.gv||{},x=window.drVerMal(g.v,g.b);if(x)throw new Error(x)}')
rep2('o.sp=Number(spI)||0;return drOldNetSendState(o)}})();','o.sp=Number(spI)||0;return drOldNetSendState(o)};\n'+open('/tmp/dr/build/duelo_inmodule.js',encoding='utf-8').read()+'})();')
# 72 (23-dic) ENTRADA DEL JEFE MÁXIMO (jefes/entrada_inmodule.js): mientras dura la cámara cercana la carrera se congela (dt=0; ver el paso 71 b)
# 73 (23-dic) SENSACIÓN EN CADA ACCIÓN (sensacion_inmodule.js, vibra.js)
#  a) la sacudida es un temblor suave (drTiembla) y se apaga en tiempo real: durante la pausa de un golpe ya no queda congelada
rep2('if(shake>0)shake-=dt;','if(shake>0)shake-=dtR;')
rep2('+curveHere+rnd(-k,k),CC.y+rnd(-k,k),CC.z)','+curveHere+window.drTiembla(0,k),CC.y+window.drTiembla(1,k),CC.z)')
#  b) Configuración: "Vibración del teléfono" y "Movimiento de cámara" a la vista. Este último estaba en Avanzado con el texto al revés
#     ("Reducir vibración" marcado = con vibración).
rep2('  <label class="dr2Row"><span class="dr2Label">Reducir vibración de cámara</span><input id="dr2Shake" type="checkbox"></label>\n','')
rep2(' <div class="dr2Group" id="drQGroup">',' <div class="dr2Group" id="drSenGroup"><h3>Sensación al jugar</h3>\n  <label class="dr2Row"><span class="dr2Label">Vibración del teléfono<span class="dr2Sub">Saltos, monedas, golpes y botones</span></span><input id="drVibraOn" type="checkbox" checked></label>\n  <label class="dr2Row"><span class="dr2Label">Movimiento de cámara<span class="dr2Sub">Acompaña los saltos y tiembla con los golpes</span></span><input id="dr2Shake" type="checkbox"></label>\n </div>\n <div class="dr2Group" id="drQGroup">')
s+='\n<script id="drVibraUI">(function(){const c=document.getElementById("drVibraOn"),V=window.drVibra;if(!c||!V)return;c.checked=V.on;c.addEventListener("change",()=>{V.pon(c.checked);if(c.checked)try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}})})();</script>\n'
# 75 (23-dic) RAZONES PARA VOLVER (regreso/): misiones de hoy, racha que se gana corriendo, retos de la semana, cofres, temporadas y eventos.
#    explorador.js: objetos especiales, cofres que se abren en 3D y libreta de campo (temporada 1).
#    Reemplaza la pantalla antigua de Misiones; la parte de la carrera va al final del módulo, después de los poderes.
_i=s.index('/* ===== MISIONES DIARIAS + RACHA (mismo dise'); _j=s.index('/* ===== VIDA EN LAS PANTALLAS: Mi Perfil',_i); s=s[:_i]+s[_j:]
_a=open('/tmp/dr/build/mundos_inmodule.js').read()
rep2(_a,_a+open('/tmp/dr/build/regreso/regreso_inmodule.js').read())
s+=glb('drRegKit','/tmp/dr/build/regreso/regreso_kit.glb')
s+='\n<script id="drRegIco">\n'+open('/tmp/dr/build/regreso/iconos.js').read()+'</script>\n'
s+=glb('drExpKit','/tmp/dr/build/regreso/explorador_kit.glb')
s+='\n<script id="drExploradorJS">\n'+open('/tmp/dr/build/regreso/explorador.js').read()+'\n</script>\n'
s+='\n<script id="drRegresoJS">\n'+open('/tmp/dr/build/regreso/regreso.js').read()+'\n</script>\n'
# 76 (23-dic) ROPA DE ALAN (ropa/): prendas de Blender que Alan se pone de verdad, y el Ropero donde se prueban y se compran.
#    Reemplaza los accesorios antiguos, que solo se pintaban sobre el dibujo del menú.
_i=s.index('var ORD=["a4","a5","a3","a2","a1"];'); _i=s.rindex('(function(){',0,_i); _j=s.index('/* ===== MUNDOS: candado, meta y',_i); s=s[:_i]+s[_j:]
rep2('a1 a2 a3 a4 a5 z1 z2','a1 a2 a3 a4 a5 a6 a7 a8 a9 a10 a11 a12 z1 z2')
s+=glb('drRopaKit','/tmp/dr/build/ropa/ropa_kit.glb')
#    ropa.js va antes del módulo del juego: así Alan ya aparece vestido
_i=s.index('<script type="module"'); s=s[:_i]+'<script id="drRopaIco">\n'+open('/tmp/dr/build/ropa/iconos.js').read()+'</script>\n<script id="drRopaJS">\n'+open('/tmp/dr/build/ropa/probador.js',encoding='utf-8').read()+open('/tmp/dr/build/ropa/ropa.js').read()+'\n</script>\n'+s[_i:]
#    Adiós a los "Aspectos" (colores del dinosaurio): se quitan de la ficha, de la tienda antigua y de la pintura de los modelos.
_n=len(s); s=_re2.sub(r'const SKN=\[\["Original"\],.*?\]\];','const SKN=[["Original"]];',s,count=1); assert len(s)<_n
_i=s.index('<h4>Skins</h4>'); _j=s.index('<h4>Mascota</h4>',_i); s=s[:_i]+s[_j:]
_i=s.index('SKN.forEach((k,i)=>{if(i&&!SV.skO.includes(i))r.push('); _j=s.index('PETS.forEach(',_i); s=s[:_i]+s[_j:]
rep2('else if(d.k!==void 0){const i=+d.k;if(SV.skO.includes(i)){SV.sk=i;setSp(spI,true)}else toast("Comp\\xE1rala en la Tienda")}','')
rep2('S={tint(c){for(const mt of R.mats){mt.color.setHex(16777215);if(c)mt.color.lerp(new T.Color(c[1]),.35)}}','S={tint(){}')
# 74 (24-dic) TAMAÑOS Y "EXPORTAR AJUSTES" (tamano.js y tamano_inmodule.js, pedido del usuario): cada corredor tiene su tamaño en la carrera y en el
#    inicio, se mide sobre la pista de verdad y se exporta un archivo solo con lo visual. Reemplaza al control único "Tamaño del dinosaurio".
#    ajustes_visuales.json = el archivo que él exportó: es el punto de partida del juego (para aplicarlo, copiarlo ahí tal cual y volver a armar).
_v=_json.load(open('/tmp/dr/build/ajustes_visuales.json',encoding='utf-8'));assert not _v or _v.get('tipo')=='dinorun-ajustes-visuales',_v.get('tipo')
rep2('<script id="drCfgJS">','<script id="drCfgJS">window.DR_VIS_DEF='+_json.dumps(_v,ensure_ascii=False).replace('</','<\\/')+';\n')
s,_n=re.subn(r'<div class="dr2Group"><h3>🦖 Tamaño del dinosaurio</h3>.*?Tamaño original</button></div></div>','',s,flags=re.S);assert _n==1,_n
rep2(' <div class="dr2Group" id="drSenGroup">',' <div class="dr2Group" id="drTmG"><h3>Tamaños y aspecto</h3><button type="button" id="drTmB">📏 Ajustar tamaños</button><button type="button" id="drTmE">⬇ Exportar ajustes</button><span class="dr2Sub">El archivo lleva solo lo visual: tamaños, cámara, luz y calidad. Tu avance no se incluye.</span></div>\n <div class="dr2Group" id="drSenGroup">')
rep2('*(window.drUS||1);const cone','*(window.drTam?window.drTam(dino,spI):1);const cone')
rep2('*(window.drUS||1)),laneT','*(window.drTam?window.drTam(d,sk):1)),laneT')
rep2('t=inMenu?CM:CAMS[camI]','men=inMenu&&!window.drMide,t=men?CM:CAMS[camI]')
rep2('fill.intensity+=((inMenu?.5:0)','fill.intensity+=((men?.5:0)')
rep2('||(state==="play")){lob=0;return}','||state==="play"||window.drMide){lob=0;return}')
rep2('window.drPerfCovered=function(playing){if(playing)return false;','window.drPerfCovered=function(playing){if(playing||window.drMide)return false;')
rep2('const run=state==="play"&&speed>.5','const run=(state==="play"||window.drMide)&&speed>.5',2)
rep2(' window.drMundos={reg,fRegla,refresca};\n})();\n',' window.drMundos={reg,fRegla,refresca};\n})();\n'+open('/tmp/dr/build/tamano_inmodule.js',encoding='utf-8').read())
s+='\n<script id="drTamanoJS">\n'+open('/tmp/dr/build/tamano.js',encoding='utf-8').read()+'\n</script>\n'
# 77 (24-dic) CORRECCIONES PEDIDAS POR EL USUARIO:
#    a) "el dinosaurio sale de la pista y solo se ve la mascota": al volver a usar un modelo ya cargado se medía todavía colgado del corredor anterior,
#       que podía haber quedado en un carril lateral; esa distancia (3,56 m) quedaba sumada para siempre. Ahora se descuelga antes de medir.
rep2('const s=gl._esc||(CHI_H[k]||2)/R.h;R.piv.scale.setScalar(s);','R.piv.removeFromParent();const s=gl._esc||(CHI_H[k]||2)/R.h;R.piv.scale.setScalar(s);')
#    b) si un modelo falla al leerse, no queda roto para siempre: se saca de la lista y se vuelve a intentar.
rep2('}).catch(err=>{console.warn("dino chileno 3D",k,err);e.owner=null})}','}).catch(err=>{console.warn("dino chileno 3D",k,err);e.owner=null;const L=CHI_POOL[k],i=L?L.indexOf(e):-1;if(i>=0)L.splice(i,1);if(!S&&(D._int=(D._int||0)+1)<6)setTimeout(()=>{if(g.parent)start()},400)})}')
#    c) agacharse de verdad (dinos/agacha.js); los montados lo piden en monturas.js.
rep2('if(!gl._dr){const m=gl.scene,mats=[];','if(!gl._dr){window.drAgacha&&window.drAgacha(gl,k);const m=gl.scene,mats=[];')
#    d) el corredor también usa una copia más liviana en carrera (vista.js, V.actor): las dos formas de leer modelos la piden al cargar.
rep2('m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=false;o.userData.drShadowCaster=true;','m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;window.drVista.actor(o);o.castShadow=true;o.receiveShadow=false;o.userData.drShadowCaster=true;',2)
#    e) el medidor dice a cuántos Hz va la pantalla: con 90 Hz, un cuadro que se atrasa un poco baja de golpe a 45 o a 30 FPS.
rep2('+" ms":"N/D")+(window.drWxTag?window.drWxTag():"")','+" ms":"N/D")+(window.drHz&&window.drHz.raw?" \\xB7 pantalla "+window.drHz.raw+" Hz":"")+(window.drWxTag?window.drWxTag():"")')
# 78 (25-dic) GESTOS (gestos.js y gestos_inmodule.js, pedido del usuario): en el inicio los dinos mueven cuello, cola, manos y se sacuden, y Alan salta,
#    aplaude y se prepara; en la carrera Alan reacciona. Son giros de huesos sobre la animación que ya corre: ni modelos ni dibujos nuevos.
_i=s.index('<script type="module"'); s=s[:_i]+'<script id="drGestosJS">\n'+open('/tmp/dr/build/gestos.js',encoding='utf-8').read()+'\n</script>\n'+s[_i:]
rep2('const s=gl._esc||(CHI_H[k]||2)/R.h;','if(gl._gs){if(!gl._gsm){gl._gsm=1;window.drGestos.envuelve(R.mix,gl._gs)}gl._gs.corta();g.userData.gs=gl._gs}const s=gl._esc||(CHI_H[k]||2)/R.h;')
rep2('const sdm=showDefeatMenu;','const sdm=window.drReac.derrota(showDefeatMenu);')
rep2('else if(state==="over"){g.rotation.z+=','else if(state==="over"&&window.drReac&&window.drReac.cae(g,dt,w))g.position.set(px,0,0);else if(state==="over"){g.rotation.z+=')
# 79 (26-dic) DISEÑO JURÁSICO (jurasico/, aprobado por el dueño): inicio con portal y todas las pantallas nuevas. El juego sigue igual por dentro; las pantallas
#    antiguas quedan ocultas y sus botones los usa el diseño nuevo (jurasico/puente.js). split.py copia la carpeta a www/jur/.
rep2('window.drNetX={DRN,','window.drJ={dif:l=>applyDifficulty(l),rk:t=>drRkList(t),snd:()=>SND.on,mudo:()=>toggleSnd(),hud:()=>({p:score(),v:lives,h:eggsN,c:coinsN,g:runGold,m:Math.floor(dist)}),eligiendo:()=>!drDifficultyPanel.hidden&&drDifficultyPanel.style.display!=="none"};window.drNetX={DRN,')
rep2('window.drPerfCovered=function(playing){if(playing||window.drMide)return false;','window.drPerfCovered=function(playing){if(window.drCuentoOn)return true;if(playing||window.drMide)return false;if(window.drJur&&window.drJur.tapa&&window.drJur.tapa())return true;')
#    los botones viejos «Menú» y «Sonido» de la derrota asomaban bajo la tabla nueva (26-dic): con nombre, para ocultarlos en jurasico/juego.css
rep2('mb.addEventListener("click",openMenu);ws.appendChild(mb);','mb.addEventListener("click",openMenu);ws.appendChild(mb);ws.id="drPieViejo";')
#    textos antiguos: los mundos se llaman por su lugar en el juego (salas y listas usaban los nombres de antes del 20-dic)
rep2('const drWorldOpts=()=>WD.map((w,i)=>`<option value="${i}">${escN(w.n||"Mundo "+(i+1))}</option>`)','const drWorldOpts=()=>window.drWN.map((n,i)=>`<option value="${i}">${escN(n)}</option>`)')
rep2('(WD[CFG.world]?WD[CFG.world].n:"Mundo")','(window.drWN[CFG.world]||"Mundo")')
rep2('if(!CFG.worldSet&&typeof WIN==="number")CFG.world=WIN;','if(!CFG.worldSet)CFG.world=window.drPos|0;CFG.world=Math.min(CFG.world,Math.max(0,(SV.story||1)-1));')
rep2('CFG.world=(CFG.world+1)%WD.length;','CFG.world=(CFG.world+1)%Math.max(1,Math.min(5,SV.story||1));')
rep2('const n=(WD[w]&&WD[w].n)||"\\u2014"','const n=window.drWN[w]||"\\u2014"')
for _a,_b in (('"Bosque de Ays\\xE9n \\xB7 Mundo 1"','"Bosque de Ays\\xE9n"'),('"Desierto de Atacama \\xB7 Mundo 2"','"Quebrada del Tolar"'),('"Valle del Toqui \\xB7 Mundo 3"','"Valle del Toqui"'),('"Humedal de Hornitos \\xB7 Mundo 4"','"Humedal de Hornitos"'),('"Llanura de Magallanes \\xB7 Mundo 5"','"Loma Koken"')):rep2('{n:'+_a,'{n:'+_b)
rep2('<span id="wn">Bosque de Aysén · Mundo 1</span>','<span id="wn">Humedal de Hornitos</span>')
s,_n=re.subn(r'const drLevelNames=\[[^\]]*\];','const drLevelNames=window.drWN||["Humedal de Hornitos","Quebrada del Tolar","Valle del Toqui","Loma Koken","Cerro Guido"];',s);assert _n==1,_n
rep2('"Compilando shaders\\u2026"','"Preparando la pista\\u2026"')
s,_n=re.subn(r'<p>Conexi\\xF3n directa P2P mediante WebRTC\..*?</p>',lambda m:'<p>Los dos celulares quedan conectados directamente. T\\xFA mandas un c\\xF3digo y tu amigo te responde con otro.</p>',s);assert _n==1,_n
s,_n=re.subn(r'La conexi\\xF3n de juego es directa por WebRTC DataChannel y se configura sin servidores STUN/TURN\. En algunos navegadores la red local puede bloquear conexiones entre dispositivos; ambos','Los dos celulares',s);assert _n==1,_n
rep2('Comparte el c\\xF3digo D3 y espera la respuesta D4.','Comparte el c\\xF3digo y espera la respuesta.')
rep2('Respuesta D4 lista. Env\\xEDala al anfitri\\xF3n','Respuesta lista. Env\\xEDala a tu amigo')
_jd='/tmp/dr/build/jurasico/'
rep2('</head>','<link rel="stylesheet" href="jur/estilo.css"><link rel="stylesheet" href="jur/juego.css">\n<script>/* diseño jurásico: encendido mientras no falle; falla() devuelve las pantallas anteriores */window.drJur={on:1,falla:function(){var j=window.drJur;if(!j.on)return;j.on=0;j.tapa=j.premio=null;var e=document.getElementById("jur");if(e)e.remove();document.body.classList.remove("drJurOn","drJurMenu");window.drBootUI&&setTimeout(window.drBootUI,1500)}};</script></head>')
assert 'jur/juego.css' in s
_i=s.rindex('</body>') if '</body>' in s else len(s)
s=s[:_i]+'\n'+open(_jd+'marco.html',encoding='utf-8').read()+'<script type="module" src="jur/arranque.js" onerror="window.drJur.falla()"></script>\n'+s[_i:]
import os,hashlib
_h=hashlib.sha1()
for _r,_d,_f in sorted(os.walk(_jd)):
    for _x in sorted(_f):_h.update(_x.encode());_h.update(open(os.path.join(_r,_x),'rb').read())
s+='\n<!-- jurasico '+_h.hexdigest()[:10]+' -->\n'
# HUELLA DEL JUEGO (paso 71 e): siempre lo ÚLTIMO, así cambia con cualquier cambio del código y no deja correr juntas dos versiones distintas
import hashlib
rep2('@@HUELLA@@',hashlib.sha1(s.encode()).hexdigest()[:10])
open(sys.argv[1],'w',encoding='utf-8').write(s)
print('ok',len(s))
