/* Tamaño de los objetos de los mundos 2.0.
   - DR_OBJ_BOOST: factor de tamaño visual para obstáculos y monedas de TODOS los mundos 2.0 (nuevos y futuros).
     Cada mundo nuevo debe multiplicar sus obstáculos por window.DR_OBJ_BOOST y sus monedas con window.drBoostGeo(geo). */
(function(){
window.DR_OBJ_BOOST=1.2;
const cache=new WeakMap;
window.drBoostGeo=function(g){if(!g)return g;let c=cache.get(g);if(!c){c=g.clone();c.scale(window.DR_OBJ_BOOST,window.DR_OBJ_BOOST,window.DR_OBJ_BOOST);c.computeBoundingBox();c.computeBoundingSphere();cache.set(g,c)}return c};
})();
