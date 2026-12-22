/* ===== VISTA (22-dic, auditoría): dibujar solo lo que la cámara ve =====
   Los mundos hechos en Blender (mundo3..7) mandaban a la GPU TODOS sus árboles, rocas y tramos, también los que quedaban
   detrás de la cámara o fuera de los bordes (en un teléfono vertical, casi la mitad). Aquí se decide, objeto por objeto y con la
   cámara real de ese cuadro, cuáles pueden verse. No cambia ningún modelo, textura ni distancia: la imagen es la misma.
   - ve(x,z,r): ¿un objeto en (x,z) de radio r puede salir en pantalla? Tiene en cuenta la curva de la pista (window.drBend).
   - tramo(z,l): ¿se ve el tramo de pista centrado en z y de largo l? Solo descarta los que ya quedaron atrás.
   - radio(geo): radio del modelo medido desde su punto de apoyo.
   - limpia(sc): la escena deja de recalcular posiciones de lo que está apagado (unos 2.000 objetos por cuadro). */
(function(){
const V=window.drVista={on:true};
let cam=null,fz=1,a00=0,a01=0,a02=0,a03=0,a20=0,a21=0,a22=0,a23=0,tx=1,sx=1,cx=0,cy=0,cz=0,suelo=-99,bx=0,bz=20;
V.prep=function(c){if(!c||!c.isPerspectiveCamera){cam=null;return}cam=c;c.updateMatrixWorld();const m=c.matrixWorldInverse.elements,p=c.projectionMatrix.elements;
 a00=m[0];a01=m[4];a02=m[8];a03=m[12];a20=m[2];a21=m[6];a22=m[10];a23=m[14];
 tx=1/p[0];sx=Math.sqrt(1+tx*tx);const b=window.drBend&&window.drBend.value;bx=b?b.x:0;bz=b?b.z:20;
 cy=c.position.y;cz=c.position.z;
 /* punto del suelo más cercano que alcanza a verse por el borde de abajo (rayo inferior de la cámara) */
 const w=c.matrixWorld.elements,t=1/p[5],dy=-w[9]-t*w[5],dz=-w[10]-t*w[6];suelo=dy<-.02?cz+dz*(cy+3)/-dy:-99;if(dz<0)suelo=-99};
V.ve=function(x,z,r){if(!cam||!V.on)return true;const d=-(a20*x+a21+a22*z+a23);if(d<-r)return false;
 let vx=a00*x+a01+a02*z+a03,q=d-bz;if(q>0){vx+=bx*q*q;r+=2*Math.abs(bx)*(q+r)*r}else if(q+r>0)r+=Math.abs(bx)*(q+r)*(q+r);
 return Math.abs(vx)<=Math.max(0,d)*tx+r*sx};
V.tramo=function(z,l){return !cam||!V.on||z+l*.5+1.5>suelo};
const porZ=(a,b)=>a.z-b.z;V.orden=a=>a.slice().sort(porZ);/* de cerca a lejos: lo tapado no se pinta dos veces */
V.radio=function(g){if(!g)return 5;if(g.userData.drRad)return g.userData.drRad;if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere;return g.userData.drRad=s.center.length()+s.radius};
V.limpia=function(sc){if(!sc||sc._drLimpia)return;sc._drLimpia=1;
 sc.updateMatrixWorld=function(f){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||f){this.matrixWorld.copy(this.matrix);this.matrixWorldNeedsUpdate=false;f=true}
  const h=this.children;for(let i=0,n=h.length;i<n;i++)if(h[i].visible)h[i].updateMatrixWorld(f)}};
/* deja puesto el escenario del mundo actual (y saca el anterior) ANTES de precargar; espera al modelo si aún se está leyendo */
V.mundo=async function(){for(const k of["drM3","drM4","drM5","drM6","drM7"]){const M=window[k],g=window.drGet&&window.drGet();if(!M||!g||!M.sync)continue;
  if(g.WIN===M.WIN&&(!M.aqui||M.aqui())&&!M.ready&&M.load)try{await M.load()}catch(e){console.warn(k,e)}try{M.sync()}catch(e){console.warn(k,e)}}};
const iv=setInterval(()=>{const g=window.drGet&&window.drGet();if(g&&g.sc){clearInterval(iv);V.limpia(g.sc)}},300);
})();
