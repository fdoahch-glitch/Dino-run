// DinoAndroid falso: dos páginas del mismo contexto = dos teléfonos
module.exports=()=>{const bc=new BroadcastChannel('lan');const me=Math.random().toString(36).slice(2);let sala=null,peer=null,busca=false,g=0;const K=window.__A={log:[],pant:[],caida:false};
 const ev=o=>setTimeout(()=>window.drLanEv&&drLanEv(JSON.stringify(o)),0);
 const cerrar=()=>{g++;K.log.push('cerrar');if(peer)bc.postMessage({a:'fin',to:peer});peer=null;sala=null;busca=false};
 bc.onmessage=e=>{const m=e.data;if(m.to&&m.to!==me)return;
  if(m.a==='faro'&&busca)ev({t:'sala',id:m.id,n:m.n,ip:'1',p:m.id,i:m.i});
  if(m.a==='unir'&&sala){if(K.rechaza)return bc.postMessage({a:'llena',to:m.f});if(peer)return bc.postMessage({a:'llena',to:m.f});peer=m.f;bc.postMessage({a:'si',to:m.f,f:me});ev({t:'conectado',rol:'host'})}
  if(m.a==='si'){peer=m.f;ev({t:'conectado',rol:'guest'})}
  if(m.a==='llena')ev({t:'error',m:'No se pudo entrar a la sala. ¿Siguen en la misma Wi-Fi?'});
  if(m.a==='msg'&&peer)ev({t:'msg',d:m.d});
  if(m.a==='fin'&&peer){peer=null;ev({t:'cerrado'})}};
 setInterval(()=>{if(sala&&!peer)bc.postMessage({a:'faro',id:me,n:sala.n,i:sala.i})},300);
 window.DinoAndroid={version:()=>K.ver||'prueba',buscarActualizacion(){K.upd=1},guardarArchivo:()=>'',pedirHz(){},hzSoportados:()=>'60',mantenerPantalla:v=>K.pant.push(v),
  lanCrear(n,i){cerrar();sala={n,i}},lanActualizar(n,i){if(sala)sala={n,i}},lanBuscar(){cerrar();busca=true},lanUnirse(ip,p){busca=false;if(K.sinRed)return ev({t:'error',m:'No se pudo entrar a la sala. ¿Siguen en la misma Wi-Fi?'});setTimeout(()=>bc.postMessage({a:'unir',to:p,f:me}),50)},lanSoltar(){K.log.push('soltar');if(peer){bc.postMessage({a:'fin',to:peer});ev({t:'cerrado'})}peer=null},
  lanEnviar(t){if(peer)bc.postMessage({a:'msg',to:peer,d:t})},lanCerrar(){cerrar()}};
 /* sinRed: el teléfono queda sin Wi-Fi hasta __A.sinRed=0 */
 window.__cortar=(vuelve)=>{K.sinRed=vuelve?0:1;if(peer)bc.postMessage({a:'fin',to:peer});if(peer)ev({t:'cerrado'});peer=null}};
