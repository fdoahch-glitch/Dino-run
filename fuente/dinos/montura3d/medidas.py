# Medidas de la montura de cada dino (unidades del GLB: el dino mide 1 de alto; mira a -Y).
# S = tamaño de Alan · y = centro de la silla · lomo = tramo del cuerpo · manta = (medio largo, caída) · cinchas = (y, inclinación)
# pecho = puntos por donde pasa la pechera (lado izquierdo hasta el centro) · cabeza.lazos = nombre: ((y, z) del centro, eje del lazo)
MEDIDAS = {
 'chile': dict(cx=.05, cz=.17, enc=2.55, S=.96, y=-.14, lomo=(-.62, .3), manta=(.19, .2), faldon=.2, cinchas=((-.26, 0), (-.09, 0)), pecho=((.17, -.38, .06), (.12, -.52, .02), (0, -.62, -.01)),
   cabeza=dict(k=1.0, girada=1, lazos=dict(nariz=((-.02, -1.05, .36), (-.18, -1, -.15)), nuca=((-.93, .37), (0, -1, .9))))),
 'stego': dict(cx=.0, cz=.2, enc=3.0, S=.95, y=-.12, lomo=(-.7, .4), manta=(.2, .24), faldon=.24, cinchas=((-.28, 0), (-.04, -.2)), pecho=((.26, -.45, .1), (.2, -.66, .0), (0, -.76, -.09)),
   cabeza=dict(k=1.2, lazos=dict(nariz=((-1.14, .09), (0, -1, -.3)), nuca=((-.86, .06), (0, -1, .35))))),
 'arackar': dict(cx=.05, cz=.13, enc=1.9, S=.72, y=-.02, lomo=(-.38, .4), manta=(.19, .2), faldon=.2, cinchas=((-.14, 0), (.06, -.17)), pecho=((.14, -.24, -.14), (.1, -.36, -.12), (0, -.43, -.12)),
   cabeza=dict(k=.75, girada=1, lazos=dict(nariz=((.05, -.59, .29), (.32, -1, -.3)), nuca=((.012, -.45, .3), (.2, -1, .8))))),
 'ata': dict(cx=.05, cz=.13, enc=2.25, S=.72, y=-.2, lomo=(-.55, .3), manta=(.19, .2), faldon=.2, cinchas=((-.29, 0), (-.13, 0)), pecho=((.12, -.42, .02), (.09, -.54, .02), (0, -.62, .0)),
   cabeza=dict(k=.75, lazos=dict(nariz=((-.93, .36), (0, -1, -.3)), nuca=((-.83, .38), (0, -1, .8))))),
 'gonk': dict(cx=.0, cz=.2, enc=2.8, S=.94, y=-.2, lomo=(-.6, .3), manta=(.2, .22), faldon=.22, cinchas=((-.31, 0), (-.11, -.17)), pecho=((.2, -.42, .07), (.15, -.57, .01), (0, -.68, -.03)),
   cabeza=dict(k=1.1, lazos=dict(nariz=((-1.07, .1), (0, -1, -.3)), nuca=((-.86, .12), (0, -1, .5))))),
}
