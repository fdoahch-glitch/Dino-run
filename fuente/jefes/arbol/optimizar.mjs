// Aligera las texturas del árbol para el celular: color 2048, normales 1024, sin mapa metal/rugosidad (rugosidad fija), todo en WebP.
// Uso: node optimizar.mjs ENTRADA.glb SALIDA.glb   (necesita @gltf-transform/core, /functions y /extensions, y sharp)
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {textureCompress} from '@gltf-transform/functions';import sharp from 'sharp';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const doc=await io.read(process.argv[2]);
for(const m of doc.getRoot().listMaterials()){
  const mr=m.getMetallicRoughnessTexture();if(mr){m.setMetallicRoughnessTexture(null);mr.dispose()}
  m.setMetallicFactor(0);m.setRoughnessFactor(.85);
}
await doc.transform(
  textureCompress({encoder:sharp,targetFormat:'webp',resize:[2048,2048],slots:/baseColor/,quality:85}),
  textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],slots:/normal/,quality:85}));
await io.write(process.argv[3],doc);
