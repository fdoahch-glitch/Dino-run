/* ===== TEMPORADA 1, EL EXPLORADOR (23-dic): objetos especiales, cofres fosilizados y libreta de campo =====
   Los premios los reparte regreso.js; aquí está lo que el jugador guarda. Las pantallas y los cofres en 3D están en jurasico/ (modelos: explorador_kit.glb).
   Guardado (dentro de drSV): cof {p: cofres sin abrir [{t,k,d}], n: ganados por tipo} · obj {id: fecha} · lib páginas de la libreta [{t,x,f,s}]. */
(function(){
const S=()=>window.drSV||null,prueba=()=>!!window.DR_MODO_PRUEBA;
/* id, nombre, para qué sirve de verdad, de dónde sale (n = nivel de la temporada 1; sin n = solo en cofres) */
const OBJ=[
 ["libreta","Libreta de campo","En la libreta se anota todo: el lugar, la fecha y un dibujo de cada hallazgo. Un fósil sin anotaciones pierde gran parte de su valor. ¡En esta puedes escribir!",1],
 ["lupa","Lupa","Muestra detalles que el ojo no alcanza a ver, como las líneas de crecimiento de un hueso o las marcas de un diente.",3],
 ["brocha","Brocha de excavación","Quita la arena sin rayar el fósil. Se usa al final, cuando el hueso ya asoma.",6],
 ["brujula","Brújula","Sirve para ubicarse en terreno y para medir hacia dónde están inclinadas las capas de roca.",8],
 ["sombrero","Sombrero de explorador","En el desierto se trabaja muchas horas bajo el sol. El ala ancha protege la cara y el cuello.",11],
 ["martillo","Martillo geológico","Un lado es plano para golpear y el otro es una punta para abrir la roca siguiendo sus capas.",12],
 ["cantimplora","Cantimplora","Lo primero que se guarda en la mochila. Muchos fósiles aparecen en lugares donde casi no hay agua.",14],
 ["pantalon","Pantalón de explorador","De tela gruesa y con muchos bolsillos, para arrodillarse sobre la roca y tener las herramientas a mano.",18],
 ["mochila","Mochila de expedición","Lleva herramientas, comida, abrigo y papel para envolver los fósiles en el viaje de vuelta.",19],
 ["pala","Pala","Retira la tierra suelta que cubre la capa donde están los fósiles. Cerca del hueso ya no se usa."],
 ["cincel","Cincel","Se golpea con el martillo para separar la roca del fósil, de a poquito y con mucha paciencia."],
 ["mapa","Mapa del terreno","Los mapas geológicos muestran la edad de las rocas. Así se sabe dónde vale la pena buscar dinosaurios."],
 ["cuerda","Cuerda","Sirve para bajar por una quebrada con seguridad y para marcar en cuadrados la zona de excavación."],
 ["botas","Botas de terreno","Firmes en el tobillo y con suela gruesa, para caminar durante horas entre piedras."],
 ["binoculares","Binoculares","Permiten revisar un cerro desde lejos y elegir por dónde subir."],
 ["farol","Farol","Ilumina el campamento. Con luz de costado también se notan mejor las huellas fósiles muy gastadas."]];
const info=id=>{const o=OBJ.find(x=>x[0]===id)||[id,"Objeto",""];return{id,n:o[1],tx:o[2],niv:o[3]}};
function st(){const s=S();if(!s)return null;if(!s.cof)s.cof={p:[],n:{1:0,2:0,3:0}};if(!s.obj)s.obj={};if(!Array.isArray(s.lib))s.lib=[];return s}
const mio=id=>{const s=st();return!!(s&&s.obj[id])},tengo=id=>prueba()||mio(id);
const soloCofre=()=>OBJ.filter(o=>!o[3]).map(o=>o[0]);
function gana(id){const s=st();if(s.obj[id])return false;s.obj[id]=Date.now();return true}
const total=()=>{const s=st();return s?(s.cof.n[1]|0)+(s.cof.n[2]|0)+(s.cof.n[3]|0):0},cierres=()=>{const s=st();return s?s.cof.p.length:0};

const CN={1:"Cofre de Arenisca",2:"Cofre de Ammonites",3:"Cofre del Depredador"};
window.drExp={OBJ,info,mio,tengo,gana,soloCofre,st,total,cierres,CN};
})();
