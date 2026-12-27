/* Datos reales y verificados de cada dinosaurio chileno. La ficha con el modelo en 3D está en jurasico/ficha.js.
   Índices del juego: 4 Chilesaurus, 3 Stegouros, 2 Arackar, 1 Atacamatitán, 5 Gonkoken. */
(function(){
/* ---------- datos (fuentes: artículos científicos de cada especie; ver "src") ---------- */
const D={
 4:{key:"drChi_tripo",n:"Chilesaurus",sci:"Chilesaurus diegosuarezi",
  mean:"«Lagarto de Chile». El nombre de la especie honra a Diego Suárez, el niño que lo encontró.",
  grp:"Dinosaurio, probablemente terópodo (algunos científicos lo ubican entre los ornitisquios; sigue en debate).",
  len:"Adulto: cerca de 3,2 m. El esqueleto principal era de un ejemplar joven, de 1,6 m.",
  age:"Jurásico Tardío, hace unos 148–147 millones de años.",place:"Formación Toqui, Región de Aysén.",
  diet:"Herbívoro: sus dientes tenían forma de espátula, algo raro en un terópodo.",
  disc:"Lo encontró Diego Suárez, de 7 años, el 4 de febrero de 2004, mientras buscaba piedras con sus padres geólogos. Se describió en 2015.",
  facts:["Sus manos tenían solo dos dedos con garra.","Mezclaba rasgos de varios grupos de dinosaurios, por eso su lugar en el árbol de los dinosaurios generó debate.","El esqueleto estaba casi completo y articulado, aunque le faltaban los pies y casi toda la cola."],
  src:"Novas y colegas, 2015."},
 3:{key:"drChi_stego",n:"Stegouros",sci:"Stegouros elengassen",
  mean:"«Cola techada»: stegos = techo y oura = cola. Elengassen es una criatura acorazada de la mitología aónikenk (tehuelche).",
  grp:"Anquilosaurio (parankilosaurio): un pequeño dinosaurio acorazado de Gondwana.",
  len:"Unos 1,8–2 m de largo y menos de 60 cm de alto.",
  age:"Cretácico Tardío, hace unos 74 millones de años.",place:"Formación Dorotea, Última Esperanza, Región de Magallanes.",
  diet:"Herbívoro, como los demás anquilosaurios.",
  disc:"Lo halló un equipo en febrero de 2018 y se describió en 2021. El esqueleto es de un adulto con cráneo y mandíbulas.",
  facts:["Su cola terminaba en un arma plana formada por siete pares de placas óseas, parecida al macuahuitl azteca.","Tenía menos vértebras en la cola que cualquier otro dinosaurio acorazado conocido hasta 2021.","Su arma de cola evolucionó de forma independiente a las mazas de otros anquilosaurios."],
  src:"Soto-Acuña y colegas, 2021."},
 2:{key:"drChi_meshy",n:"Arackar",sci:"Arackar licanantay",
  mean:"«Esqueleto de los atacameños»: arackar significa «esqueleto» en kunza, la lengua del pueblo atacameño.",
  grp:"Titanosaurio, un saurópodo de cuello largo.",
  len:"Cerca de 6,3 m el ejemplar encontrado, que aún era joven.",
  age:"Cretácico Tardío, entre el Campaniano y el Maastrichtiano.",place:"Formación Hornitos, Región de Atacama, a unos 75 km al sur de Copiapó (Quebrada La Higuera).",
  diet:"Herbívoro, como todos los saurópodos.",
  disc:"Sus restos se hallaron en 1993 y se describió como especie nueva en 2021.",
  facts:["Es el saurópodo más completo encontrado en Chile.","Se conservan vértebras del cuello y del lomo, un húmero, un fémur y un isquion.","Es pariente cercano de Isisaurus, un titanosaurio de India."],
  src:"Rubilar-Rogers y colegas, 2021."},
 1:{key:"drChi_atacamatitan",n:"Atacamatitán",sci:"Atacamatitan chilensis",
  mean:"«Titán de Atacama». Chilensis significa «de Chile».",
  grp:"Titanosaurio, un saurópodo de cuello largo.",
  len:"No se conoce con precisión porque solo se halló parte del esqueleto. Su fémur mide 1,10 m. Se estimó entre 8 y 16 toneladas (cálculo incierto).",
  age:"Cretácico (la edad exacta de la formación aún se discute).",place:"Formación Tolar, Región de Antofagasta, cerca de Conchi Viejo, a unos 150 km al norte de Calama.",
  diet:"Herbívoro, como todos los saurópodos.",
  disc:"Una expedición chileno-brasileña lo excavó en julio de 2001 y se describió en 2011.",
  facts:["Se conservan un fémur, parte de un húmero, dos vértebras del lomo, vértebras de la cola y costillas.","Sus huesos están muy mineralizados, por eso son densos y rojizos.","El fósil se guarda en el Museo Nacional de Historia Natural de Chile."],
  src:"Kellner y colegas, 2011."},
 5:{key:"drChi_gonkoken",n:"Gonkoken",sci:"Gonkoken nanoi",
  mean:"Del aónikenk: gon = «parecido a» y koken = «pato o cisne salvaje». Nanoi honra a Mario «Nano» Ulloa.",
  grp:"Hadrosauroide ornitópodo, pariente de los dinosaurios «pico de pato».",
  len:"Unos 4 m de largo, pequeño para su grupo.",
  age:"Maastrichtiano temprano, hace unos 71,7–70,5 millones de años.",place:"Formación Dorotea, valle del río de las Chinas, Estancia Cerro Guido, Región de Magallanes.",
  diet:"Herbívoro, como los demás hadrosauroides.",
  disc:"Los primeros fósiles aparecieron en 2013 y se describió en 2023. Hay huesos de al menos tres individuos; el ejemplar tipo es un hueso de la cadera (ilion).",
  facts:["Mezcla rasgos de los «pico de pato» verdaderos con rasgos de sus antepasados.","Muestra que este grupo sobrevivió hasta casi el final del Cretácico en el sur de Sudamérica."],
  src:"Alarcón-Muñoz y colegas, 2023."}
};
const SH={
 4:{len:"~3,2 m (adulto)",age:"Jurásico Tardío · hace 148 M.a.",place:"Fm. Toqui, Aysén",diet:"Herbívoro",grp:"Dinosaurio (terópodo herbívoro)",disc:"Diego Suárez, 7 años · 2004",facts:["Sus manos tenían solo dos dedos con garra.","Su lugar en el árbol de los dinosaurios generó debate."]},
 3:{len:"1,8–2 m de largo",age:"Cretácico Tardío · hace 74 M.a.",place:"Fm. Dorotea, Magallanes",diet:"Herbívoro",grp:"Anquilosaurio acorazado",disc:"Hallado en 2018 · descrito en 2021",facts:["Cola con un arma plana de siete pares de placas óseas.","Tenía menos vértebras de cola que otro anquilosaurio conocido."]},
 2:{len:"~6,3 m (ejemplar joven)",age:"Cretácico Tardío (Campaniano–Maastrichtiano)",place:"Fm. Hornitos, Atacama",diet:"Herbívoro",grp:"Titanosaurio de cuello largo",disc:"Hallado en 1993 · descrito en 2021",facts:["Es el saurópodo más completo encontrado en Chile.","«Arackar» significa «esqueleto» en kunza."]},
 1:{len:"Fémur de 1,10 m (8–16 t, incierto)",age:"Cretácico (edad exacta en estudio)",place:"Fm. Tolar, Antofagasta",diet:"Herbívoro",grp:"Titanosaurio de cuello largo",disc:"Excavado en 2001 · descrito en 2011",facts:["Sus huesos, muy mineralizados, son densos y rojizos.","El fósil se guarda en el Museo Nacional de Historia Natural."]},
 5:{len:"~4 m de largo",age:"Maastrichtiano · hace 71,7–70,5 M.a.",place:"Fm. Dorotea, Magallanes",diet:"Herbívoro",grp:"Hadrosauroide («pico de pato»)",disc:"Primeros fósiles 2013 · descrito en 2023",facts:["Hay huesos de al menos tres individuos.","Su grupo sobrevivió casi hasta el final del Cretácico en el sur de Sudamérica."]}
};
window.DR_FICHA_DATA=D;
})();
