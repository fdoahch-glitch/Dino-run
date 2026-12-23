/* ===== ASPECTOS: pinta la piel del dinosaurio (23-dic) — dentro del módulo del juego =====
   window.drPintaPiel(imagen, aspecto) → lienzo con la imagen teñida: el tono y la fuerza del color salen del aspecto; el claro-oscuro, de la imagen.
   window.drPiel(material, aspecto) → usa esa textura en el material (sin aspecto vuelve la original). Lo usa también la Tienda para las tarjetas. */
window.drPintaPiel=(im,k)=>{const c=document.createElement("canvas"),w=c.width=im.naturalWidth||im.width,h=c.height=im.naturalHeight||im.height,g=c.getContext("2d"),v=(m,a,n)=>{g.globalCompositeOperation=m;g.globalAlpha=a;g.fillStyle=hex(n);g.fillRect(0,0,w,h)};
 g.drawImage(im,0,0);v("color",.88,k[1]);v("soft-light",.55,k[1]);
 const L=(.3*(k[1]>>16)+.59*(k[1]>>8&255)+.11*(k[1]&255))/255;if(L>.4)v("screen",(L-.4)*1.15,k[1]);else v("multiply",.45,k[1]);/* los claros brillan, los oscuros se apagan */
 g.globalCompositeOperation="destination-in";g.globalAlpha=1;g.drawImage(im,0,0);return c};
window.drPiel=(mt,k)=>{const u=mt.userData;if(!u.piel0){if(!mt.map||!mt.map.image)return;u.piel0=mt.map}
 const o=u.piel0,id=k?k[0]:"";if((u.pielId||"")===id)return;u.pielId=id;if(mt.map!==o)mt.map.dispose();
 if(k)try{const t=new T.CanvasTexture(window.drPintaPiel(o.image,k));for(const p of["flipY","colorSpace","wrapS","wrapT","anisotropy","channel","minFilter","magFilter"])t[p]=o[p];mt.map=t}catch(e){console.warn("aspecto",e);mt.map=o}
 else mt.map=o};

/* foto del Chilesaurus (dinos/foto_aspecto.py) ya pintada, para la tarjeta del aspecto i; "" mientras no haya cargado */
{const f=new Image(),C={};f.src=window.DR_FOTO_ASP||"";window.drFotoPiel=i=>{if(!C[i]&&f.complete&&f.naturalWidth)try{C[i]=i>0?window.drPintaPiel(f,SKN[i]).toDataURL("image/webp",.92):f.src}catch(e){return f.src}return C[i]||""}}
