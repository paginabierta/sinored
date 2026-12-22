// Guiones de muestra que aparecen la primera vez.
import {T,mk} from './actividades.js';
const base=[{n:'Preguntas para sacerdotes',qs:[
{t:'Un feligrés te pide ofrecer la misa por su papá difunto, que no era católico. ¿Qué respondes?',o:['Solo si fue bautizado','Sí, se puede ofrecer por cualquiera, vivo o difunto','Solo con permiso del obispo','No es posible'],c:1,s:20,n:'Código de Derecho Canónico, c. 901.'},
{t:'Unos papás proponen como madrina de bautismo a una joven. ¿Qué edad pide el derecho, como regla general?',o:['14 años','16 años','18 años','21 años'],c:1,s:20,n:'C. 874 §1, 2.º. El obispo puede fijar otra edad, y cabe excepción por justa causa.'},
{t:'¿Qué documento del Vaticano II comienza hablando de los gozos y las esperanzas de los hombres?',o:['Lumen gentium','Dei Verbum','Sacrosanctum Concilium','Gaudium et spes'],c:3,s:15,n:'Constitución pastoral sobre la Iglesia en el mundo actual, 1965.'},
{t:'Un investigador te pregunta por algo que oíste en confesión. ¿Qué puedes decirle?',o:['Nada: el sigilo es inviolable','Solo si es un delito grave','Lo que autorice el obispo','Algo general, sin nombres'],c:0,s:20,n:'C. 983 §1.'}],words:'EMAUS, MISION, CALIZ, ESTOLA, PASTOR, SINODO',steps:T.ordenar.def.L},
{n:'Confirmación: el Espíritu Santo',qs:[
{t:'Se burlan de tu fe en el salón y tú respondes con calma, sin esconderla. ¿Qué don se nota más?',o:['Ciencia','Fortaleza','Entendimiento','Piedad'],c:1,s:20,n:'La fortaleza sostiene en la dificultad.'},
{t:'¿Con qué se unge la frente en la confirmación?',o:['Agua bendita','Óleo de los enfermos','Santo crisma','Óleo de los catecúmenos'],c:2,s:15,n:'Catecismo de la Iglesia Católica, 1300.'},
{t:'Tienes que tomar una decisión difícil y pides luz para escoger bien. ¿Qué don pides?',o:['Consejo','Temor de Dios','Piedad','Fortaleza'],c:0,s:20,n:'El consejo ayuda a discernir lo que conviene.'},
{t:'¿Quién oraba con los apóstoles mientras esperaban al Espíritu Santo?',o:['Marta','Nicodemo','Zaqueo','María, la madre de Jesús'],c:3,s:15,n:'Hch 1, 14.'}],words:'CRISMA, FUEGO, DONES, CONSEJO, PIEDAD, MARIA',steps:['Presentación de los confirmandos','Homilía','Renovación de las promesas del bautismo','Imposición de las manos','Unción con el crisma','Oración universal']}];
const conv=q=>({n:q.n,items:[...q.qs.map(x=>mk('quiz',{q:x.t,o:x.o,c:[x.c],n:x.n||'',s:x.s||20})),mk('tabla'),...(q.steps?.length>1?[mk('ordenar',{q:'Pon esto en orden',L:q.steps,n:''})]:[]),...(q.words?[mk('sopa',{q:'Encuentra las palabras',L:q.words.split(/[,\n]/).map(x=>x.trim()).filter(Boolean)})]:[])]});

const [sac]=base;
export const ejemplos=()=>[{n:'Encuentro de sacerdotes, de muestra',items:[mk('lamina'),mk('nube'),mk('pausa'),mk('abierta'),mk('quiz',{q:sac.qs[0].t,o:sac.qs[0].o,c:[1],n:sac.qs[0].n}),mk('completar'),mk('vf'),mk('tabla'),mk('caso'),mk('lluvia'),mk('tiempo'),mk('escala')]},...base.map(conv)].map((e,i)=>({id:'muestra'+(i+1),mod:0,...e}));
