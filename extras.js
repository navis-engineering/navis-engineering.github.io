/* NAVIS Engineering · extras: diario, telemetría, fichas, cuenta atrás e idiomas */
(()=>{
const $=s=>document.querySelector(s);
const LANG=()=>document.documentElement.lang||'es';

/* =========================================================
   DIARIO DE MISIÓN
   Para añadir una entrada, copia un bloque {...} al principio.
   f: fecha (AAAA-MM-DD) · tag: etiqueta · t: título · x: texto
   img: nombre de la foto subida al repositorio (opcional), p. ej. 'foto-montaje.jpg'
   ========================================================= */
const DIARIO=[
 {f:'2026-12-18',tag:'Web',ic:'🌐',t:'¡Web en marcha!',x:'Publicamos la web del equipo, con el modelo 3D del CanSat y un juego para probar nuestra misión secundaria.',img:'diario-web.jpg'},
 {f:'2026-12-18',tag:'Hito',ic:'📄',t:'PDR entregado',x:'Entregamos el Informe Preliminar de Diseño: el equipo, las dos misiones, el presupuesto y la planificación hasta mayo.',img:'diario-pdr.jpg'}
];
const NEXT={tag:'Próximamente',t:'Fase 2 en curso',x:'Ahora diseñamos sensores, programación, estructura y sistema de recuperación. Pronto contaremos las primeras pruebas.'};
const MES={es:['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],ca:['gen','febr','març','abr','maig','juny','jul','ag','set','oct','nov','des']};
const fecha=f=>{const [y,m,d]=f.split('-').map(Number);const L=LANG();return L==='en'?`${MES.en[m-1]} ${d}, ${y}`:`${d} ${MES[L][m-1]} ${y}`};
const escH=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const drawPosts=()=>{const el=$('#posts');if(!el)return;
 el.innerHTML=DIARIO.map((p,i)=>`<article class="post">${p.img?`<img src="${escH(p.img)}" alt="${escH(p.t)}" loading="lazy">`:`<div class="pimg">${String(DIARIO.length-i).padStart(2,'0')}${p.ic?`<i>${p.ic}</i>`:''}</div>`}<div class="tx"><div class="m">${escH(fecha(p.f).toUpperCase())} · ${escH(p.tag.toUpperCase())}</div><h3>${escH(p.t)}</h3><p>${escH(p.x)}</p></div></article>`).join('')
 +`<article class="post next"><div class="tx"><div class="m">${escH(NEXT.tag.toUpperCase())}</div><h3>${escH(NEXT.t)}</h3><p>${escH(NEXT.x)}</p></div></article>`;
 window.__i18n&&__i18n(el)};
drawPosts();

/* =========================================================
   TELEMETRÍA
   Para publicar datos reales: sube un archivo "telemetria.csv" al repositorio.
   ========================================================= */
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:null};
const parseCSV=txt=>{const lines=txt.replace(/\r/g,'').split('\n').filter(l=>l.trim()&&!l.trim().startsWith('#'));if(lines.length<2)return null;
 const sep=lines[0].includes(';')?';':',';const H=lines[0].split(sep).map(h=>h.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
 const find=(...k)=>H.findIndex(h=>k.some(x=>h===x||h.startsWith(x)));
 const c={t:find('tiempo','time','t','ms'),a:find('altitud','altitude','alt','h'),T:find('temperatura','temperature','temp'),p:find('presion','pressure','pres'),la:find('lat'),lo:find('lon','lng')};
 const msTime=H[c.t]==='ms'||(H[c.t]||'').includes('ms');
 const rows=lines.slice(1).map(l=>l.split(sep)).map(r=>({t:num(r[c.t]),a:c.a>=0?num(r[c.a]):null,T:c.T>=0?num(r[c.T]):null,p:c.p>=0?num(r[c.p]):null,la:c.la>=0?num(r[c.la]):null,lo:c.lo>=0?num(r[c.lo]):null}));
 rows.forEach((r,i)=>{if(r.t==null)r.t=i;else if(msTime)r.t/=1000});
 const p0=rows.find(r=>r.p!=null);const t0=rows[0].t;rows.forEach(r=>r.t-=t0);
 // si no hay altitud, se calcula con la presión (fórmula barométrica, relativa al último punto = suelo)
 if(!rows.some(r=>r.a!=null)&&p0){const pg=[...rows].reverse().find(r=>r.p!=null).p;rows.forEach(r=>{if(r.p!=null)r.a=44330*(1-Math.pow(r.p/pg,1/5.255))});rows.altCalc=true}
 return rows};

const chart=(cv,pts,col)=>{if(!cv)return;const r=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,Hh=cv.clientHeight;cv.width=W*r;cv.height=Hh*r;const x=cv.getContext('2d');x.scale(r,r);x.clearRect(0,0,W,Hh);
 pts=pts.filter(p=>p[0]!=null&&p[1]!=null);if(pts.length<2){x.fillStyle='#8b93a7';x.font='12px Mono, monospace';x.textAlign='center';x.fillText('—',W/2,Hh/2);return}
 const m=[10,10,24,44],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);if(y1-y0<1e-6){y0-=1;y1+=1}
 const X=v=>m[3]+(v-x0)/((x1-x0)||1)*(W-m[1]-m[3]),Y=v=>Hh-m[2]-(v-y0)/(y1-y0)*(Hh-m[0]-m[2]);
 x.strokeStyle='rgba(255,255,255,.08)';x.lineWidth=1;for(let i=0;i<=4;i++){const yy=m[0]+i*(Hh-m[0]-m[2])/4;x.beginPath();x.moveTo(m[3],yy);x.lineTo(W-m[1],yy);x.stroke()}
 const g=x.createLinearGradient(0,m[0],0,Hh-m[2]);g.addColorStop(0,col+'55');g.addColorStop(1,col+'00');
 x.beginPath();pts.forEach((p,i)=>i?x.lineTo(X(p[0]),Y(p[1])):x.moveTo(X(p[0]),Y(p[1])));x.strokeStyle=col;x.lineWidth=2;x.lineJoin='round';x.stroke();
 x.lineTo(X(pts[pts.length-1][0]),Hh-m[2]);x.lineTo(X(pts[0][0]),Hh-m[2]);x.closePath();x.fillStyle=g;x.fill();
 x.fillStyle='#8b93a7';x.font='11px Mono, monospace';x.textAlign='right';const f=v=>Math.abs(v)>=100?v.toFixed(0):v.toFixed(1);
 x.fillText(f(y1),m[3]-6,m[0]+8);x.fillText(f(y0),m[3]-6,Hh-m[2]);x.textAlign='center';x.fillText(f(x0),m[3],Hh-6);x.fillText(f(x1),W-m[1]-8,Hh-6)};

const mapDraw=(cv,rows)=>{if(!cv)return;const r=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,Hh=cv.clientHeight;cv.width=W*r;cv.height=Hh*r;const x=cv.getContext('2d');x.scale(r,r);
 const g=rows.filter(q=>q.la!=null&&q.lo!=null&&Math.abs(q.la)>.01);if(g.length<2){x.fillStyle='#8b93a7';x.font='12px Mono, monospace';x.textAlign='center';x.fillText(T('SIN DATOS GPS'),W/2,Hh/2);return}
 const la0=g[0].la,lo0=g[0].lo,k=111320,P=g.map(q=>[(q.lo-lo0)*k*Math.cos(la0*Math.PI/180),-(q.la-la0)*k]);
 const ext=Math.max(20,...P.map(p=>Math.hypot(p[0],p[1])))*1.15,cx=W/2,cy=Hh/2,sc=Math.min(W,Hh)/2/ext;
 x.strokeStyle='rgba(232,176,75,.25)';x.fillStyle='#8b93a7';x.font='10px Mono, monospace';x.textAlign='left';
 const step=[10,25,50,100,250,500,1000,2500].find(s=>ext/s<=4)||5000;for(let s=step;s<ext;s+=step){x.beginPath();x.arc(cx,cy,s*sc,0,7);x.stroke();x.fillText(s+' m',cx+s*sc*.71+3,cy-s*sc*.71)}
 x.fillStyle='#e8b04b';x.font='bold 12px Inter, sans-serif';x.textAlign='center';x.fillText('N',cx,12);
 x.beginPath();P.forEach((p,i)=>i?x.lineTo(cx+p[0]*sc,cy+p[1]*sc):x.moveTo(cx+p[0]*sc,cy+p[1]*sc));x.strokeStyle='#7fb2ff';x.lineWidth=2.5;x.stroke();
 x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,5,0,7);x.fill();const e=P[P.length-1];x.fillStyle='#e8b04b';x.beginPath();x.arc(cx+e[0]*sc,cy+e[1]*sc,6,0,7);x.fill();
 $('#tMapH').textContent=T('RECORRIDO GPS (vista desde arriba)')+' · '+Math.round(Math.hypot(e[0],e[1]))+' m'};

let DATA=null,KIND='';
const show=(rows,kind)=>{if(!rows||rows.length<2)return;DATA=rows;KIND=kind;$('#tEmpty').hidden=true;$('#tView').hidden=false;
 const b=$('#tBadge');b.className='badge '+(kind==='real'?'real':kind==='ex'?'ex':'');
 b.textContent=T(kind==='real'?'DATOS REALES DE NUESTRO CANSAT':kind==='ex'?'EJEMPLO SIMULADO · NO SON DATOS REALES':'ARCHIVO ABIERTO EN TU DISPOSITIVO');
 const A=rows.map(r=>r.a).filter(v=>v!=null),Tt=rows.map(r=>r.T).filter(v=>v!=null),Pp=rows.map(r=>r.p).filter(v=>v!=null);
 const aMax=A.length?Math.max(...A):null;const iMax=rows.findIndex(r=>r.a===aMax);const last=rows[rows.length-1];
 const vd=aMax!=null&&last.a!=null&&last.t>rows[iMax].t?(aMax-last.a)/(last.t-rows[iMax].t):null;
 const st=[[aMax!=null?aMax.toFixed(0):'—','m de altitud máxima'],[vd!=null?vd.toFixed(1):'—','m/s de descenso medio'],[Tt.length?Math.min(...Tt).toFixed(1)+' / '+Math.max(...Tt).toFixed(1):'—','°C mín. / máx.'],[rows.length,'muestras en '+Math.round(last.t)+' s']];
 $('#tStats').innerHTML=st.map(s=>`<div><b>${s[0]}</b><span>${T(s[1])}</span></div>`).join('');
 requestAnimationFrame(()=>{chart($('#tc1'),rows.map(r=>[r.t,r.a]),'#e8b04b');chart($('#tc2'),rows.map(r=>[r.a,r.T]),'#ff8a5b');chart($('#tc3'),rows.map(r=>[r.t,r.p]),'#7fb2ff');mapDraw($('#tc4'),rows)})};
addEventListener('resize',()=>{if(DATA)show(DATA,KIND)});

// datos reales publicados en el repositorio
fetch('telemetria.csv',{cache:'no-store'}).then(r=>r.ok?r.text():null).then(t=>{if(t){const rows=parseCSV(t);if(rows)show(rows,'real')}}).catch(()=>{});

// ejemplo simulado (atmósfera estándar + ruido), claramente marcado como simulado
$('#tEx').addEventListener('click',()=>{const rows=[];let a=500,la=39.6822,lo=2.8811,s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647-.5;
 for(let t=0;a>0;t+=.5){const v=a>430?16:10.5;a=Math.max(0,a-v*.5);la+=.000012+rnd()*.000004;lo+=.000018+rnd()*.000004;
  rows.push({t,a:a+rnd()*1.5,T:15-.0065*a+rnd()*.3,p:1013.25*Math.pow(1-2.25577e-5*a,5.25588)+rnd()*.15,la,lo})}
 show(rows,'ex')});
const fileIn=$('#tFile');const readF=f=>{if(!f)return;const r=new FileReader();r.onload=()=>{const rows=parseCSV(r.result);if(rows)show(rows,'local');else alert(T('No se ha podido leer el archivo. Revisa que sea un CSV con cabecera.'))};r.readAsText(f)};
fileIn.addEventListener('change',()=>readF(fileIn.files[0]));
const dz=$('#datos');['dragenter','dragover'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();$('#tEmpty').classList.add('over')}));
['dragleave','drop'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();$('#tEmpty').classList.remove('over')}));
dz.addEventListener('drop',ev=>readF(ev.dataTransfer.files[0]));
$('#tTpl').addEventListener('click',()=>{const b=new Blob(['tiempo_s,altitud_m,temperatura_c,presion_hpa,lat,lon\n'],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='telemetria.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});

/* =========================================================
   FICHAS DE LAS PIEZAS (sección "Por dentro")
   ========================================================= */
const FICHAS={
 'Baterías Li-Ion 9 V':['ENERGÍA','Alimentan toda la electrónica. Las bases piden que el CanSat aguante al menos 4 horas encendido.','Iker Expósito · electrónica y soldadura'],
 '2 servos MG90S':['RECUPERACIÓN','Tiran de las cuerdas del parafoil para girar y frenar: son los que hacen posible el aterrizaje guiado.','Erik Mora · paracaídas e Iker Expósito · electrónica'],
 'Arduino y giroscopio':['CEREBRO','El Arduino lee los sensores y da órdenes a los servos. El giroscopio le dice hacia dónde está orientado el CanSat.','Adrián Fernández · programación'],
 'Radio · telemetría':['COMUNICACIÓN','Envía los datos en directo a nuestra estación de tierra mientras el CanSat cae.','Alfonso Martín · estación de tierra'],
 'Sensor de temperatura y presión':['MISIÓN PRIMARIA','Mide la temperatura y la presión del aire durante la caída. Con la presión también se calcula la altitud.','Iker Expósito · electrónica y Alfonso Martín · análisis de datos'],
 'GPS':['NAVEGACIÓN','Da la posición del CanSat para guiarlo hacia la diana y para encontrarlo después del aterrizaje.','Adrián Fernández · programación'],
 'Estructura impresa en 3D':['ESTRUCTURA','Protege la electrónica y aguanta el aterrizaje. Todo tiene que caber en 115 mm de alto y 66 mm de diámetro, con 350 g como máximo.','Sara Coll · estructura e impresión 3D']};
const ficha=$('#ficha');let fKey=null;
const openF=k=>{const f=FICHAS[k];if(!f)return;fKey=k;$('#fK').textContent=T(f[0]);$('#fT').textContent=T(k);$('#fP').textContent=T(f[1]);$('#fW').textContent=T(f[2]);ficha.hidden=false;
 document.querySelectorAll('.lb').forEach(l=>l.classList.toggle('sel',l.dataset.k===k))};
const closeF=()=>{ficha.hidden=true;fKey=null;document.querySelectorAll('.lb.sel').forEach(l=>l.classList.remove('sel'))};
$('#labels').addEventListener('click',e=>{const l=e.target.closest('.lb');if(l)openF(l.dataset.k)});
ficha.querySelector('.fx').addEventListener('click',closeF);
// la pista y la ficha solo se ven mientras las etiquetas están visibles
setInterval(()=>{const on=document.body.classList.contains('labelson');$('#fHint').classList.toggle('on',on&&!fKey);if(!on&&fKey)closeF()},250);


/* =========================================================
   NAVEGACIÓN: barra de progreso, índice lateral, volver arriba y compartir
   ========================================================= */
const SECS=[['s-hero','Despegue'],['s-reto','La lata'],['s-dentro','Por dentro'],['s-mision','Misión'],['s-desc','Descenso'],['s-juego','Juego'],['equipo','Equipo'],['cronograma','Cronograma'],['diario','Bitácora'],['datos','Telemetría'],['cansat','¿Qué es CanSat?'],['patrocinadores','Patrocinadores'],['contacto','Contacto']].filter(x=>document.getElementById(x[0]));
const rail=$('#rail');rail.innerHTML=SECS.map(([id,t])=>`<a href="#${id}" aria-label="${t}"><span>${t}</span></a>`).join('');
const RA=[...rail.querySelectorAll('a')];let curS=-1;
const onScroll=()=>{const h=document.documentElement.scrollHeight-innerHeight;$('#pbar').style.transform=`scaleX(${h>0?Math.min(1,scrollY/h):0})`;
 $('#toTop').classList.toggle('on',scrollY>innerHeight*2);
 let k=0;SECS.forEach(([id],i)=>{const r=document.getElementById(id).getBoundingClientRect();if(r.top<innerHeight*.45)k=i});
 if(k!==curS){curS=k;RA.forEach((a,i)=>a.classList.toggle('on',i===k))}};
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();
$('#toTop').addEventListener('click',()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
$('#shareBtn').addEventListener('click',async()=>{const url=location.href.split('#')[0];const data={title:'NAVIS Engineering · CanSat',text:T('Mira la web de NAVIS Engineering, nuestro equipo CanSat de Mallorca'),url};
 try{if(navigator.share){await navigator.share(data);return}await navigator.clipboard.writeText(url);$('#copied').textContent=T('Enlace copiado ✓')}catch(e){if(e&&e.name!=='AbortError')$('#copied').textContent=url}});

/* =========================================================
   CUENTA ATRÁS
   ========================================================= */
// Pon aquí la fecha del lanzamiento regional cuando la confirmen (formato 'AAAA-MM-DD'). Mientras esté vacía, se muestra "fecha por confirmar".
const REGIONAL='';
const cdown=()=>{const el=$('#cdown');const now=new Date();const dias=f=>Math.ceil((f-now)/864e5);
 const fin=dias(new Date('2027-05-12T09:00:00+02:00'));
 let main;if(REGIONAL){const d=dias(new Date(REGIONAL+'T09:00:00+01:00'));main=d>0?`<b>${d}</b><span>${T(d===1?'día para el lanzamiento regional en el Aeròdrom de Binissalem':'días para el lanzamiento regional en el Aeròdrom de Binissalem')}</span>`:null}
 else main=`<b>🎯</b><span>${T('Objetivo principal: lanzamiento regional en el Aeròdrom de Binissalem · marzo – abril 2027 (fecha por confirmar)')}</span>`;
 const sec=fin>0?`<span class="cd2">${T('Si lo ganamos: final nacional en Granada, dentro de')} <b>${fin}</b> ${T(fin===1?'día':'días')}</span>`:'';
 if(main||sec){el.hidden=false;el.innerHTML=(main?`<span class="cd1">${main}</span>`:'')+sec}else el.hidden=true};

/* =========================================================
   IDIOMAS: español (original), inglés y catalán
   ========================================================= */
const D={
'Despegue':['Lift-off','Enlairament'],'Cronograma':['Timeline','Cronograma'],
"Todo lo que lleva un satélite —energía, sensores, radio y sistema de recuperación— dentro del volumen de un refresco.":["Everything a satellite carries —power, sensors, radio and a recovery system— inside the volume of a soda can.", "Tot el que porta un satèl·lit —energia, sensors, ràdio i sistema de recuperació— dins el volum d’un refresc."],
"Durante una caída de unos 500 m, el CanSat medirá la temperatura y la presión del aire y las enviará por radio a nuestra estación de tierra, donde las analizaremos.":["During a fall of about 500 m, the CanSat will measure air temperature and pressure and send them by radio to our ground station, where we will analyse them.", "Durant una caiguda d’uns 500 m, el CanSat mesurarà la temperatura i la pressió de l’aire i les enviarà per ràdio a la nostra estació de terra, on les analitzarem."],
"¿Puede un CanSat saber dónde está y dirigirse a un punto? Un parafoil, dos servos y un GPS intentarán llevarlo hasta la diana, guiado desde la estación de tierra o de forma automática.":["Can a CanSat know where it is and head for a point? A parafoil, two servos and a GPS will try to take it to the target, guided from the ground station or automatically.", "Pot un CanSat saber on és i dirigir-se a un punt? Un parapent, dos servos i un GPS intentaran portar-lo fins a la diana, guiat des de l’estació de terra o de manera automàtica."],
"Nuestra misión secundaria convertida en juego. Elige dificultad, modo y reto del día, cambia entre 5 cámaras, gestiona la batería de los servos, sobrevive a los cortes de señal y frena antes de tocar el suelo. Al aterrizar verás tus gráficas y la repetición. Es una simulación, no datos reales.":["Our secondary mission turned into a game. Choose difficulty, mode and daily challenge, switch between 5 cameras, manage the servo battery, survive signal losses and brake before touching the ground. After landing you will see your graphs and the replay. It is a simulation, not real data.", "La nostra missió secundària convertida en joc. Tria dificultat, mode i repte del dia, canvia entre 5 càmeres, gestiona la bateria dels servos, sobreviu als talls de senyal i frena abans de tocar terra. En aterrar veuràs les teves gràfiques i la repetició. És una simulació, no dades reals."],
"Seis estudiantes de 1º de Bachillerato del IES S'Arenal. Cada uno lleva un área principal y otra de apoyo, para que nadie sea imprescindible.":["Six first-year Bachillerato students from IES S'Arenal. Each of us leads one area and supports another, so nobody is irreplaceable.", "Sis estudiants de 1r de Batxillerat de l’IES S'Arenal. Cadascú porta una àrea principal i una altra de suport, perquè ningú no sigui imprescindible."],
"PREGUNTAS FRECUENTES":["FAQ", "PREGUNTES FREQÜENTS"],
"¿Qué es CanSat?":["What is CanSat?", "Què és CanSat?"],
"Todo lo que hay que saber del reto, en pocas líneas.":["Everything you need to know about the challenge, in a few lines.", "Tot el que cal saber del repte, en poques línies."],
"¿Qué es un CanSat?":["What is a CanSat?", "Què és un CanSat?"],
"Un satélite a escala con la forma y el tamaño de una lata de refresco. El reto es meter dentro todo lo que tiene un satélite de verdad: energía, sensores, comunicaciones y un sistema para aterrizar.":["A scale satellite with the shape and size of a soda can. The challenge is to fit inside everything a real satellite has: power, sensors, communications and a landing system.", "Un satèl·lit a escala amb la forma i la mida d’una llauna de refresc. El repte és posar-hi dins tot el que té un satèl·lit de debò: energia, sensors, comunicacions i un sistema per aterrar."],
"¿Quién organiza el concurso?":["Who organises the competition?", "Qui organitza el concurs?"],
"CanSat Spain lo organiza ESERO Spain, el programa educativo de la Agencia Espacial Europea (ESA) en España. Participan equipos de estudiantes de toda España.":["CanSat Spain is organised by ESERO Spain, the European Space Agency (ESA) education programme in Spain. Student teams from all over Spain take part.", "CanSat Spain l’organitza ESERO Spain, el programa educatiu de l’Agència Espacial Europea (ESA) a Espanya. Hi participen equips d’estudiants de tot Espanya."],
"¿Qué límites tiene el CanSat?":["What are the CanSat limits?", "Quins límits té el CanSat?"],
"Como máximo 115 mm de alto, 66 mm de diámetro y 350 g de peso, con un presupuesto de 500 €. Además tiene que aguantar 20 g de aceleración y estar encendido al menos 4 horas.":["At most 115 mm tall, 66 mm in diameter and 350 g, with a 500 € budget. It must also withstand 20 g of acceleration and stay on for at least 4 hours.", "Com a màxim 115 mm d’alçària, 66 mm de diàmetre i 350 g de pes, amb un pressupost de 500 €. A més ha d’aguantar 20 g d’acceleració i estar encès almenys 4 hores."],
"¿Cómo se lanza?":["How is it launched?", "Com es llança?"],
"En la fase regional, el CanSat se suelta a unos 500 m de altura desde un cohete o un dron. Los mejores equipos pasan a la final nacional, que será en Granada el 12 y 13 de mayo de 2027.":["In the regional round, the CanSat is released at about 500 m from a rocket or a drone. The best teams go through to the national final in Granada on 12 and 13 May 2027.", "A la fase regional, el CanSat es deixa anar a uns 500 m d’altura des d’un coet o un dron. Els millors equips passen a la final nacional, que serà a Granada el 12 i 13 de maig de 2027."],
"¿Qué tiene que hacer durante la caída?":["What does it have to do during the fall?", "Què ha de fer durant la caiguda?"],
"La misión primaria es igual para todos: medir la temperatura y la presión del aire y enviarlas por radio a la estación de tierra. La secundaria la elige cada equipo: la nuestra es el aterrizaje guiado con un parafoil.":["The primary mission is the same for everyone: measure air temperature and pressure and send them by radio to the ground station. Each team chooses its secondary mission: ours is guided landing with a parafoil.", "La missió primària és igual per a tothom: mesurar la temperatura i la pressió de l’aire i enviar-les per ràdio a l’estació de terra. La secundària la tria cada equip: la nostra és l’aterratge guiat amb un parapent."],
"¿Cómo podéis ayudarnos?":["How can you help us?", "Com ens podeu ajudar?"],
"Siguiéndonos en Instagram y TikTok, compartiendo la web y, si sois una empresa o institución, patrocinando el proyecto. Escríbenos y te contamos cómo.":["Follow us on Instagram and TikTok, share the website and, if you are a company or institution, sponsor the project. Write to us and we will tell you how.", "Seguint-nos a Instagram i TikTok, compartint la web i, si sou una empresa o institució, patrocinant el projecte. Escriu-nos i t’explicam com."],
"Compartir la web ↗":["Share the website ↗", "Compartir la web ↗"],
"Enlace copiado ✓":["Link copied ✓", "Enllaç copiat ✓"],
"Mira la web de NAVIS Engineering, nuestro equipo CanSat de Mallorca":["Check out NAVIS Engineering, our CanSat team from Mallorca", "Mira la web de NAVIS Engineering, el nostre equip CanSat de Mallorca"],
"Volver arriba":["Back to top", "Tornar a dalt"],
"Secciones":["Sections", "Seccions"],
"La lata":["The can", "La llauna"],
"Descenso":["Descent", "Descens"],
"Patrocinadores":["Sponsors", "Patrocinadors"],
"MISIÓN DE PRUEBA · 500 M · AERÒDROM DE BINISSALEM":["TEST MISSION · 500 M · AERÒDROM DE BINISSALEM", "MISSIÓ DE PROVA · 500 M · AERÒDROM DE BINISSALEM"],
'Sonido':['Sound','So'],'Misión':['Mission','Missió'],'Juego':['Game','Joc'],'Equipo':['Team','Equip'],'Contacto':['Contact','Contacte'],'Diario':['Log','Diari'],
'DESPEGUE':['LIFT-OFF','ENLAIRAMENT'],
'Ingeniería espacial desde Mallorca':['Space engineering from Mallorca','Enginyeria espacial des de Mallorca'],
'Diseñamos y construimos un satélite del tamaño de una lata para el desafío CanSat Spain.':['We design and build a satellite the size of a soda can for the CanSat Spain challenge.','Dissenyam i construïm un satèl·lit de la mida d’una llauna per al repte CanSat Spain.'],
'ARRASTRA PARA GIRAR · DESLIZA PARA DESPEGAR':['DRAG TO ROTATE · SCROLL TO LIFT OFF','ARROSSEGA PER GIRAR · LLISCA PER ENLAIRAR-TE'],
'Un satélite':['A satellite','Un satèl·lit'],'en una lata':['in a can','dins una llauna'],
'mm de alto':['mm tall','mm d’alçària'],'mm de diámetro':['mm in diameter','mm de diàmetre'],'g como máximo':['g maximum','g com a màxim'],'h encendido':['h switched on','h encès'],'g de aceleración':['g of acceleration','g d’acceleració'],'€ de presupuesto máximo':['€ maximum budget','€ de pressupost màxim'],
'Por dentro':['Inside','Per dins'],
'Sensores, radio, GPS, servos y alimentación en 66 mm de diámetro.':['Sensors, radio, GPS, servos and power in 66 mm of diameter.','Sensors, ràdio, GPS, servos i alimentació en 66 mm de diàmetre.'],
'MODELO 3D ILUSTRATIVO · EL DISEÑO FINAL ESTÁ EN DESARROLLO':['ILLUSTRATIVE 3D MODEL · FINAL DESIGN IN PROGRESS','MODEL 3D IL·LUSTRATIU · EL DISSENY FINAL ESTÀ EN DESENVOLUPAMENT'],
'Baterías Li-Ion 9 V':['9 V Li-Ion batteries','Bateries Li-Ion 9 V'],'2 servos MG90S':['2 MG90S servos','2 servos MG90S'],'Arduino y giroscopio':['Arduino and gyroscope','Arduino i giroscopi'],'Radio · telemetría':['Radio · telemetry','Ràdio · telemetria'],'Sensor de temperatura y presión':['Temperature and pressure sensor','Sensor de temperatura i pressió'],'Estructura impresa en 3D':['3D-printed structure','Estructura impresa en 3D'],
'TOCA UNA PIEZA PARA VER SU FICHA':['TAP A PART TO SEE ITS CARD','TOCA UNA PEÇA PER VEURE LA SEVA FITXA'],'RESPONSABLE':['IN CHARGE','RESPONSABLE'],
'ENERGÍA':['POWER','ENERGIA'],'RECUPERACIÓN':['RECOVERY','RECUPERACIÓ'],'CEREBRO':['BRAIN','CERVELL'],'COMUNICACIÓN':['COMMUNICATION','COMUNICACIÓ'],'MISIÓN PRIMARIA':['PRIMARY MISSION','MISSIÓ PRIMÀRIA'],'NAVEGACIÓN':['NAVIGATION','NAVEGACIÓ'],'ESTRUCTURA':['STRUCTURE','ESTRUCTURA'],
'Alimentan toda la electrónica. Las bases piden que el CanSat aguante al menos 4 horas encendido.':['They power all the electronics. The rules require the CanSat to stay on for at least 4 hours.','Alimenten tota l’electrònica. Les bases demanen que el CanSat aguanti almenys 4 hores encès.'],
'Tiran de las cuerdas del parafoil para girar y frenar: son los que hacen posible el aterrizaje guiado.':['They pull the parafoil lines to turn and brake: they make guided landing possible.','Estiren les cordes del parapent per girar i frenar: fan possible l’aterratge guiat.'],
'El Arduino lee los sensores y da órdenes a los servos. El giroscopio le dice hacia dónde está orientado el CanSat.':['The Arduino reads the sensors and commands the servos. The gyroscope tells it which way the CanSat is facing.','L’Arduino llegeix els sensors i dona ordres als servos. El giroscopi li diu cap a on està orientat el CanSat.'],
'Envía los datos en directo a nuestra estación de tierra mientras el CanSat cae.':['It sends live data to our ground station while the CanSat falls.','Envia les dades en directe a la nostra estació de terra mentre el CanSat cau.'],
'Mide la temperatura y la presión del aire durante la caída. Con la presión también se calcula la altitud.':['It measures air temperature and pressure during the fall. Pressure is also used to work out the altitude.','Mesura la temperatura i la pressió de l’aire durant la caiguda. Amb la pressió també es calcula l’altitud.'],
'Da la posición del CanSat para guiarlo hacia la diana y para encontrarlo después del aterrizaje.':['It gives the CanSat’s position to guide it to the target and to find it after landing.','Dona la posició del CanSat per guiar-lo cap a la diana i per trobar-lo després d’aterrar.'],
'Protege la electrónica y aguanta el aterrizaje. Todo tiene que caber en 115 mm de alto y 66 mm de diámetro, con 350 g como máximo.':['It protects the electronics and survives the landing. Everything must fit in 115 mm tall and 66 mm wide, weighing 350 g at most.','Protegeix l’electrònica i aguanta l’aterratge. Tot ha de cabre en 115 mm d’alçària i 66 mm de diàmetre, amb 350 g com a màxim.'],
'Iker Expósito · electrónica y soldadura':['Iker Expósito · electronics and soldering','Iker Expósito · electrònica i soldadura'],
'Erik Mora · paracaídas e Iker Expósito · electrónica':['Erik Mora · parachute and Iker Expósito · electronics','Erik Mora · paracaigudes i Iker Expósito · electrònica'],
'Adrián Fernández · programación':['Adrián Fernández · programming','Adrián Fernández · programació'],
'Alfonso Martín · estación de tierra':['Alfonso Martín · ground station','Alfonso Martín · estació de terra'],
'Iker Expósito · electrónica y Alfonso Martín · análisis de datos':['Iker Expósito · electronics and Alfonso Martín · data analysis','Iker Expósito · electrònica i Alfonso Martín · anàlisi de dades'],
'Sara Coll · estructura e impresión 3D':['Sara Coll · structure and 3D printing','Sara Coll · estructura i impressió 3D'],
'La misión':['The mission','La missió'],'MISIÓN SECUNDARIA':['SECONDARY MISSION','MISSIÓ SECUNDÀRIA'],
'Medir la caída':['Measure the fall','Mesurar la caiguda'],'Aterrizaje guiado':['Guided landing','Aterratge guiat'],
'ALTITUD':['ALTITUDE','ALTITUD'],'METROS':['METRES','METRES'],
'Separación':['Separation','Separació'],'Despliegue':['Deployment','Desplegament'],'Telemetría':['Telemetry','Telemetria'],'Guiado GPS':['GPS guidance','Guiatge GPS'],'Aterrizaje':['Landing','Aterratge'],
'En la fase regional, el CanSat se suelta a unos 500 m desde un cohete o un dron.':['In the regional round, the CanSat is released at about 500 m from a rocket or a drone.','A la fase regional, el CanSat es deixa anar a uns 500 m des d’un coet o un dron.'],
'Se abre el parafoil y frena la caída.':['The parafoil opens and slows the fall.','S’obre el parapent i frena la caiguda.'],
'Temperatura y presión viajan por radio a la estación de tierra.':['Temperature and pressure travel by radio to the ground station.','Temperatura i pressió viatgen per ràdio fins a l’estació de terra.'],
'Los servos tiran de las cuerdas para corregir el rumbo.':['The servos pull the lines to correct the course.','Els servos estiren les cordes per corregir el rumb.'],
'Diana: Aeròdrom de Binissalem, Mallorca.':['Target: Aeròdrom de Binissalem, Mallorca.','Diana: Aeròdrom de Binissalem, Mallorca.'],
'PRUÉBALO TÚ':['TRY IT YOURSELF','PROVA-HO TU'],'Pilota el parafoil':['Fly the parafoil','Pilota el parapent'],'Jugar ▸':['Play ▸','Juga ▸'],
'EL EQUIPO':['THE TEAM','L’EQUIP'],'Somos NAVIS':['We are NAVIS','Som NAVIS'],
'Capitán · paracaídas y recuperación':['Captain · parachute and recovery','Capità · paracaigudes i recuperació'],'Apoyo: montaje':['Support: assembly','Suport: muntatge'],
'Estación de tierra y análisis de datos':['Ground station and data analysis','Estació de terra i anàlisi de dades'],'Apoyo: documentación':['Support: documentation','Suport: documentació'],
'Estructura e impresión 3D':['Structure and 3D printing','Estructura i impressió 3D'],'Apoyo: presupuesto y patrocinio':['Support: budget and sponsorship','Suport: pressupost i patrocini'],
'Electrónica y soldadura':['Electronics and soldering','Electrònica i soldadura'],'Apoyo: paracaídas':['Support: parachute','Suport: paracaigudes'],
'Programación':['Programming','Programació'],'Apoyo: diseño':['Support: design','Suport: disseny'],'Comunicación y patrocinios':['Communication and sponsorship','Comunicació i patrocinis'],
'MENTORES · GUILLEM MAS (PROGRAMACIÓN) · MARCO ALARCÓN (TECNOLOGÍA) ·':['MENTORS · GUILLEM MAS (PROGRAMMING) · MARCO ALARCÓN (TECHNOLOGY) ·','MENTORS · GUILLEM MAS (PROGRAMACIÓ) · MARCO ALARCÓN (TECNOLOGIA) ·'],
'CRONOGRAMA':['TIMELINE','CRONOGRAMA'],'Cuenta atrás':['Countdown','Compte enrere'],
'Nuestro plan de desarrollo, de diciembre de 2026 a mayo de 2027.':['Our development plan, from December 2026 to May 2027.','El nostre pla de desenvolupament, de desembre de 2026 a maig de 2027.'],
'Dic 2026':['Dec 2026','Des 2026'],'Ene 2027':['Jan 2027','Gen 2027'],'Feb 2027':['Feb 2027','Febr 2027'],'Mar 2027':['Mar 2027','Març 2027'],'Abr 2027':['Apr 2027','Abr 2027'],'May 2027':['May 2027','Maig 2027'],
'FASE 1 · DIC 2026':['PHASE 1 · DEC 2026','FASE 1 · DES 2026'],'FASE 2 · ENE 2027':['PHASE 2 · JAN 2027','FASE 2 · GEN 2027'],'FASE 3 · FEB 2027':['PHASE 3 · FEB 2027','FASE 3 · FEBR 2027'],'FASE 4 · MAR 2027':['PHASE 4 · MAR 2027','FASE 4 · MARÇ 2027'],'FASE 5 · ABR 2027':['PHASE 5 · APR 2027','FASE 5 · ABR 2027'],'FASE 6 · MAY 2027':['PHASE 6 · MAY 2027','FASE 6 · MAIG 2027'],
'Planificación y diseño preliminar':['Planning and preliminary design','Planificació i disseny preliminar'],'Componentes y materiales':['Components and materials','Components i materials'],'Estructura preliminar':['Preliminary structure','Estructura preliminar'],'Equipo y PDR':['Team and PDR','Equip i PDR'],'✓ Completada':['✓ Completed','✓ Completada'],
'Diseño y desarrollo':['Design and development','Disseny i desenvolupament'],'Sensores T y presión':['T and pressure sensors','Sensors T i pressió'],'Programación Arduino':['Arduino programming','Programació Arduino'],'Diseño de estructura':['Structure design','Disseny de l’estructura'],'Sistema de recuperación':['Recovery system','Sistema de recuperació'],'Estación terrestre':['Ground station','Estació terrestre'],'En curso':['In progress','En curs'],
'Construcción e integración':['Build and integration','Construcció i integració'],'Montaje electrónico':['Electronics assembly','Muntatge electrònic'],'Código y servomotores':['Code and servomotors','Codi i servomotors'],'Impresión 3D':['3D printing','Impressió 3D'],'Comunicación CanSat':['CanSat communication','Comunicació CanSat'],'Primeras pruebas':['First tests','Primeres proves'],'Próximamente':['Coming soon','Properament'],
'Desarrollo y validación':['Development and validation','Desenvolupament i validació'],'Comprobación de sensores':['Sensor checks','Comprovació de sensors'],'Comprobación de software':['Software checks','Comprovació de programari'],'Parafoil y dirección':['Parafoil and steering','Parapent i direcció'],'Estación y datos':['Station and data','Estació i dades'],'Pruebas funcionales':['Functional tests','Proves funcionals'],'Documentación CDR':['CDR documentation','Documentació CDR'],
'Pruebas finales y lanzamiento':['Final tests and launch','Proves finals i llançament'],'Pruebas de recuperación':['Recovery tests','Proves de recuperació'],'Campaña de lanzamiento':['Launch campaign','Campanya de llançament'],'Integración definitiva':['Final integration','Integració definitiva'],'PLR (si nos clasificamos)':['PLR (if we qualify)','PLR (si ens classificam)'],
'Lanzamiento nacional':['National launch','Llançament nacional'],'Recuperación del dispositivo':['Device recovery','Recuperació del dispositiu'],'Ejecución de misiones':['Mission execution','Execució de missions'],'Verificación técnica':['Technical verification','Verificació tècnica'],'Análisis y defensa':['Analysis and defence','Anàlisi i defensa'],'Si nos clasificamos':['If we qualify','Si ens classificam'],
'18 dic 2026':['Dec 18, 2026','18 des 2026'],'Entrega del PDR':['PDR submission','Lliurament del PDR'],'Entregado':['Submitted','Lliurat'],'Fecha por confirmar':['Date to be confirmed','Data per confirmar'],'Mar – abr 2027':['Mar – Apr 2027','Març – abr 2027'],'Lanzamiento regional':['Regional launch','Llançament regional'],'30 abr 2027':['Apr 30, 2027','30 abr 2027'],'12 – 13 may 2027':['May 12 – 13, 2027','12 – 13 maig 2027'],'Final nacional · Granada':['National final · Granada','Final nacional · Granada'],
'Objetivo principal: lanzamiento regional en el Aeròdrom de Binissalem · marzo – abril 2027 (fecha por confirmar)':['Main goal: regional launch at Aeròdrom de Binissalem · March – April 2027 (date to be confirmed)','Objectiu principal: llançament regional a l’Aeròdrom de Binissalem · març – abril 2027 (data per confirmar)'],'días para el lanzamiento regional en el Aeròdrom de Binissalem':['days to the regional launch at Aeròdrom de Binissalem','dies per al llançament regional a l’Aeròdrom de Binissalem'],'día para el lanzamiento regional en el Aeròdrom de Binissalem':['day to the regional launch at Aeròdrom de Binissalem','dia per al llançament regional a l’Aeròdrom de Binissalem'],'Si lo ganamos: final nacional en Granada, dentro de':['If we win it: national final in Granada, in','Si el guanyam: final nacional a Granada, d’aquí a'],'días':['days','dies'],'día':['day','dia'],'días para la final nacional de Granada, nuestro objetivo':['days to the national final in Granada, our goal','dies per a la final nacional de Granada, el nostre objectiu'],'día para la final nacional de Granada, nuestro objetivo':['day to the national final in Granada, our goal','dia per a la final nacional de Granada, el nostre objectiu'],
'DIARIO DE MISIÓN':['MISSION LOG','DIARI DE MISSIÓ'],'Bitácora':['Logbook','Bitàcola'],
'Lo que vamos consiguiendo, paso a paso, desde el primer boceto hasta el lanzamiento.':['What we achieve, step by step, from the first sketch to the launch.','El que anam aconseguint, pas a pas, des del primer esbós fins al llançament.'],
'Web':['Website','Web'],'Hito':['Milestone','Fita'],'¡Web en marcha!':['Website live!','Web en marxa!'],'PDR entregado':['PDR submitted','PDR lliurat'],
'Publicamos la web del equipo, con el modelo 3D del CanSat y un juego para probar nuestra misión secundaria.':['We published the team website, with the 3D model of the CanSat and a game to try our secondary mission.','Publicam la web de l’equip, amb el model 3D del CanSat i un joc per provar la nostra missió secundària.'],
'Entregamos el Informe Preliminar de Diseño: el equipo, las dos misiones, el presupuesto y la planificación hasta mayo.':['We submitted the Preliminary Design Review: the team, both missions, the budget and the plan up to May.','Lliuram l’Informe Preliminar de Disseny: l’equip, les dues missions, el pressupost i la planificació fins al maig.'],
'Fase 2 en curso':['Phase 2 in progress','Fase 2 en curs'],
'Ahora diseñamos sensores, programación, estructura y sistema de recuperación. Pronto contaremos las primeras pruebas.':['We are now designing the sensors, code, structure and recovery system. We will share the first tests soon.','Ara dissenyam sensors, programació, estructura i sistema de recuperació. Aviat explicarem les primeres proves.'],
'DATOS DE VUELO':['FLIGHT DATA','DADES DE VOL'],
'Aquí publicaremos los datos que envíe nuestro CanSat en cada prueba y el día del lanzamiento: temperatura, presión, altitud y recorrido.':['Here we will publish the data our CanSat sends in every test and on launch day: temperature, pressure, altitude and path.','Aquí publicarem les dades que enviï el nostre CanSat a cada prova i el dia del llançament: temperatura, pressió, altitud i recorregut.'],
'SIN DATOS TODAVÍA':['NO DATA YET','ENCARA SENSE DADES'],'Ver ejemplo simulado':['See simulated example','Veure exemple simulat'],'Abrir un archivo CSV':['Open a CSV file','Obrir un fitxer CSV'],'Descargar plantilla':['Download template','Descarregar plantilla'],
'Todavía no hemos hecho pruebas de vuelo':['We have not done any flight tests yet','Encara no hem fet proves de vol'],
'Cuando las hagamos, los datos aparecerán aquí. Si tienes un CSV de telemetría, arrástralo a este recuadro para verlo (no se sube a ningún sitio).':['When we do, the data will appear here. If you have a telemetry CSV, drop it in this box to view it (it is not uploaded anywhere).','Quan les fem, les dades apareixeran aquí. Si tens un CSV de telemetria, arrossega’l a aquest requadre per veure’l (no es puja enlloc).'],
'ALTITUD (m) · TIEMPO (s)':['ALTITUDE (m) · TIME (s)','ALTITUD (m) · TEMPS (s)'],'TEMPERATURA (°C) · ALTITUD (m)':['TEMPERATURE (°C) · ALTITUDE (m)','TEMPERATURA (°C) · ALTITUD (m)'],'PRESIÓN (hPa) · TIEMPO (s)':['PRESSURE (hPa) · TIME (s)','PRESSIÓ (hPa) · TEMPS (s)'],'RECORRIDO GPS (vista desde arriba)':['GPS PATH (top view)','RECORREGUT GPS (vista des de dalt)'],'SIN DATOS GPS':['NO GPS DATA','SENSE DADES GPS'],
'FORMATO CSV: tiempo_s, altitud_m, temperatura_c, presion_hpa, lat, lon · Si no hay altitud, se calcula a partir de la presión.':['CSV FORMAT: tiempo_s, altitud_m, temperatura_c, presion_hpa, lat, lon · If altitude is missing, it is calculated from pressure.','FORMAT CSV: tiempo_s, altitud_m, temperatura_c, presion_hpa, lat, lon · Si no hi ha altitud, es calcula a partir de la pressió.'],
'DATOS REALES DE NUESTRO CANSAT':['REAL DATA FROM OUR CANSAT','DADES REALS DEL NOSTRE CANSAT'],'EJEMPLO SIMULADO · NO SON DATOS REALES':['SIMULATED EXAMPLE · NOT REAL DATA','EXEMPLE SIMULAT · NO SÓN DADES REALS'],'ARCHIVO ABIERTO EN TU DISPOSITIVO':['FILE OPENED ON YOUR DEVICE','FITXER OBERT AL TEU DISPOSITIU'],
'm de altitud máxima':['m maximum altitude','m d’altitud màxima'],'m/s de descenso medio':['m/s average descent','m/s de descens mitjà'],'°C mín. / máx.':['°C min / max','°C mín. / màx.'],
'No se ha podido leer el archivo. Revisa que sea un CSV con cabecera.':['The file could not be read. Check that it is a CSV with a header row.','No s’ha pogut llegir el fitxer. Comprova que sigui un CSV amb capçalera.'],
'PATROCINADORES':['SPONSORS','PATROCINADORS'],'Nos apoyan':['Our supporters','Ens donen suport'],
'Un CanSat se construye con ingenio y con la ayuda de quienes creen en el proyecto.':['A CanSat is built with ingenuity and with the help of those who believe in the project.','Un CanSat es construeix amb enginy i amb l’ajuda de qui creu en el projecte.'],
'Nuestro centro educativo':['Our school','El nostre centre educatiu'],'Alojamiento de nuestra web':['Our web hosting','Allotjament de la nostra web'],
'¿Quieres apoyarnos?':['Want to support us?','Vols donar-nos suport?'],'Buscamos empresas e instituciones que quieran despegar con nosotros.':['We are looking for companies and institutions that want to lift off with us.','Cercam empreses i institucions que vulguin enlairar-se amb nosaltres.'],
'Escríbenos ▸':['Write to us ▸','Escriu-nos ▸'],'Tu logo en nuestro CanSat':['Your logo on our CanSat','El teu logo al nostre CanSat'],'Tu logo en nuestro informe CDR':['Your logo in our CDR report','El teu logo al nostre informe CDR'],'Tu logo en esta web':['Your logo on this website','El teu logo en aquesta web'],'Tu logo en nuestras redes sociales':['Your logo on our social media','El teu logo a les nostres xarxes socials'],
'CONTACTO':['CONTACT','CONTACTE'],'¿Quieres volar':['Want to fly','Vols volar'],'con':['with','amb'],'nosotros?':['us?','nosaltres?'],
'Abrir en Outlook':['Open in Outlook','Obrir a Outlook'],'App de correo':['Mail app','App de correu'],'Copiar correo':['Copy email','Copiar correu'],'Correo copiado ✓':['Email copied ✓','Correu copiat ✓'],
'SÍGUENOS':['FOLLOW US','SEGUEIX-NOS'],
'Aviso legal':['Legal notice','Avís legal'],'Privacidad':['Privacy','Privacitat'],'Web del IES S\'Arenal':['IES S\'Arenal website','Web de l’IES S\'Arenal'],
'· Participamos en CanSat Spain 2026–27, organizado por ESERO Spain ·':['· We take part in CanSat Spain 2026–27, organised by ESERO Spain ·','· Participam a CanSat Spain 2026–27, organitzat per ESERO Spain ·'],'Volver al despegue ↑':['Back to lift-off ↑','Tornar a l’enlairament ↑'],
'A LA DIANA':['TO TARGET','A LA DIANA'],'VIENTO':['WIND','VENT'],'DESCENSO':['DESCENT','DESCENS'],'BATERÍA SERVOS':['SERVO BATTERY','BATERIA SERVOS'],'TELEMETRÍA':['TELEMETRY','TELEMETRIA'],'PRESIÓN':['PRESSURE','PRESSIÓ'],'RADIO':['RADIO','RÀDIO'],'SIN SEÑAL':['NO SIGNAL','SENSE SENYAL'],
'SEÑAL PERDIDA':['SIGNAL LOST','SENYAL PERDUT'],'SERVOS EN POSICIÓN NEUTRA':['SERVOS IN NEUTRAL POSITION','SERVOS EN POSICIÓ NEUTRA'],
'← → GIRAR · ESPACIO FRENAR · C CAMBIAR CÁMARA · ESC SALIR':['← → TURN · SPACE BRAKE · C SWITCH CAMERA · ESC EXIT','← → GIRAR · ESPAI FRENAR · C CANVIAR CÀMERA · ESC SORTIR'],
'← → GIRAR · ESPACIO FRENAR · C CÁMARA · ESC SALIR':['← → TURN · SPACE BRAKE · C CAMERA · ESC EXIT','← → GIRAR · ESPAI FRENAR · C CÀMERA · ESC SORTIR'],
'Frenar':['Brake','Frenar'],'Persecución':['Chase','Persecució'],'Cenital':['Top view','Zenital'],'A bordo':['On board','A bord'],'Lateral':['Side','Lateral'],'Desde la diana':['From the target','Des de la diana'],'Cámara':['Camera','Càmera'],'Salir ✕':['Exit ✕','Sortir ✕'],
'MISIÓN DE PRUEBA · 500 M · AERÒDROM DE BINISSALEM':['TEST MISSION · 500 M · AERÒDROM DE BINISSALEM','MISSIÓ DE PROVA · 500 M · AERÒDROM DE BINISSALEM'],
'Lleva el CanSat hasta la diana. Vigila el viento, la batería de los servos y la señal de radio, y frena antes de tocar el suelo.':['Bring the CanSat to the target. Watch the wind, the servo battery and the radio signal, and brake before touching the ground.','Porta el CanSat fins a la diana. Vigila el vent, la bateria dels servos i el senyal de ràdio, i frena abans de tocar terra.'],
'DIFICULTAD':['DIFFICULTY','DIFICULTAT'],'Fácil':['Easy','Fàcil'],'Normal':['Normal','Normal'],'Difícil':['Hard','Difícil'],'MODO':['MODE','MODE'],'Control remoto':['Remote control','Control remot'],'Autónomo':['Autonomous','Autònom'],'PARTIDA':['GAME','PARTIDA'],'Libre':['Free','Lliure'],'Reto del día':['Daily challenge','Repte del dia'],
'Tú diriges el CanSat desde la estación de tierra con los servos, como en nuestra idea de control remoto.':['You steer the CanSat from the ground station with the servos, like in our remote-control idea.','Tu dirigeixes el CanSat des de l’estació de terra amb els servos, com en la nostra idea de control remot.'],
'El CanSat se guía solo hacia la diana con su GPS. Tú solo decides cuándo frenar. Observa cómo lo hace el algoritmo.':['The CanSat guides itself to the target with its GPS. You only decide when to brake. Watch how the algorithm does it.','El CanSat es guia tot sol cap a la diana amb el GPS. Tu només decideixes quan frenar. Observa com ho fa l’algorisme.'],
'Lanzar ▸':['Launch ▸','Llançar ▸'],'Volver a la web':['Back to the website','Tornar a la web'],
'SIMULACIÓN DE JUEGO · NO SON DATOS REALES DE NUESTRO CANSAT':['GAME SIMULATION · NOT REAL DATA FROM OUR CANSAT','SIMULACIÓ DE JOC · NO SÓN DADES REALS DEL NOSTRE CANSAT'],
'¡En la diana!':['Bullseye!','A la diana!'],'¡Muy cerca!':['Very close!','Molt a prop!'],'Buen intento':['Good try','Bon intent'],'El viento ha ganado':['The wind won','El vent ha guanyat'],
'm de la diana':['m from target','m de la diana'],'m/s al aterrizar':['m/s at landing','m/s en aterrar'],'% de batería':['% battery','% de bateria'],'puntos':['points','punts'],
'TEMPERATURA Y PRESIÓN SIMULADAS CON LA ATMÓSFERA ESTÁNDAR · SON LAS GRÁFICAS QUE PIDE LA MISIÓN PRIMARIA':['TEMPERATURE AND PRESSURE SIMULATED WITH THE STANDARD ATMOSPHERE · THESE ARE THE GRAPHS THE PRIMARY MISSION ASKS FOR','TEMPERATURA I PRESSIÓ SIMULADES AMB L’ATMOSFERA ESTÀNDARD · SÓN LES GRÀFIQUES QUE DEMANA LA MISSIÓ PRIMÀRIA'],
'Repetir ↻':['Retry ↻','Repetir ↻'],'Copiar resultado':['Copy result','Copiar resultat'],'Cambiar opciones':['Change options','Canviar opcions'],'Copiado ✓':['Copied ✓','Copiat ✓'],'No se pudo copiar':['Could not copy','No s’ha pogut copiar'],
'▶ REPETICIÓN':['▶ REPLAY','▶ REPETICIÓ'],'Ver repetición ▶':['Watch replay ▶','Veure repetició ▶'],'Guardar en el ranking':['Save to ranking','Desar al rànquing'],'Tu nombre':['Your name','El teu nom'],'Tu nombre para el ranking':['Your name for the ranking','El teu nom per al rànquing'],
'Todavía no hay puntuaciones. ¡Sé el primero!':['No scores yet. Be the first!','Encara no hi ha puntuacions. Sigues el primer!'],
'Aeròdrom de Binissalem · diana':['Aeròdrom de Binissalem · target','Aeròdrom de Binissalem · diana'],'Serra de Tramuntana':['Serra de Tramuntana','Serra de Tramuntana'],
'NAVIS Engineering, inicio':['NAVIS Engineering, home','NAVIS Engineering, inici'],'Activar sonido':['Turn on sound','Activar so'],'Silenciar':['Mute','Silenciar'],'Trayectoria del proyecto por fases':['Project path by phase','Trajectòria del projecte per fases'],'Minijuego: pilota el parafoil':['Mini-game: fly the parafoil','Minijoc: pilota el parapent'],'Radar con la posición del CanSat y la diana':['Radar with the CanSat and target position','Radar amb la posició del CanSat i la diana'],'Girar a la izquierda':['Turn left','Girar a l’esquerra'],'Girar a la derecha':['Turn right','Girar a la dreta'],'Gráfica de altitud frente a tiempo':['Altitude vs time graph','Gràfica d’altitud respecte del temps'],'Gráfica de temperatura frente a altitud':['Temperature vs altitude graph','Gràfica de temperatura respecte de l’altitud'],'Gráfica de presión frente a tiempo':['Pressure vs time graph','Gràfica de pressió respecte del temps'],'Recorrido del CanSat visto desde arriba':['CanSat path seen from above','Recorregut del CanSat vist des de dalt'],'Cerrar ficha':['Close card','Tancar fitxa'],'Cambiar idioma':['Change language','Canviar idioma']
};
const RX=[
 [/^FASE (\d) DE (\d) · (.+) · EN CURSO$/,(m,L)=>L==='en'?`PHASE ${m[1]} OF ${m[2]} · ${tr(cap(m[3]),L).toUpperCase()} · IN PROGRESS`:`FASE ${m[1]} DE ${m[2]} · ${tr(cap(m[3]),L).toUpperCase()} · EN CURS`],
 [/^TU MEJOR PUNTUACIÓN: (\d+) PUNTOS · (\d+) M DE LA DIANA$/,(m,L)=>L==='en'?`YOUR BEST SCORE: ${m[1]} POINTS · ${m[2]} M FROM TARGET`:`LA TEVA MILLOR PUNTUACIÓ: ${m[1]} PUNTS · ${m[2]} M DE LA DIANA`],
 [/^RANKING · (PARTIDA LIBRE|RETO DEL DÍA · (FÁCIL|NORMAL|DIFÍCIL)) · EN ESTE DISPOSITIVO$/,(m,L)=>{const d=m[2]?tr(cap(m[2].toLowerCase()),L).toUpperCase():'';return L==='en'?`RANKING · ${m[2]?'DAILY CHALLENGE · '+d:'FREE GAME'} · ON THIS DEVICE`:`RÀNQUING · ${m[2]?'REPTE DEL DIA · '+d:'PARTIDA LLIURE'} · EN AQUEST DISPOSITIU`}],
 [/^(\d+) m · (Fácil|Normal|Difícil)$/,(m,L)=>`${m[1]} m · ${tr(m[2],L)}`],
 [/^muestras en (\d+) s$/,(m,L)=>L==='en'?`samples in ${m[1]} s`:`mostres en ${m[1]} s`],
 [/^🎥 (.+)$/,(m,L)=>'🎥 '+tr(m[1],L)],
 [/^([1-5]) · (PERSECUCIÓN|CENITAL|A BORDO|LATERAL|DESDE LA DIANA)$/,(m,L)=>m[1]+' · '+tr(m[2],L).toUpperCase()],
 [/^Copia a mano: (.+)$/,(m,L)=>(L==='en'?'Copy by hand: ':'Copia-ho a mà: ')+m[1]],
 [/^(Sin medalla|Medalla de (oro|plata|bronce)) · (modo autónomo|control remoto)\. (.+) Tu mejor puntuación: (\d+) puntos\.$/,(m,L)=>{
   const md={oro:['gold','or'],plata:['silver','plata'],bronce:['bronze','bronze']};const i=L==='en'?0:1;
   const a=m[2]?(L==='en'?`${md[m[2]][0][0].toUpperCase()+md[m[2]][0].slice(1)} medal`:`Medalla d’${md[m[2]][1]}`.replace('d’plata','de plata').replace('d’bronze','de bronze')):(L==='en'?'No medal':'Sense medalla');
   const mo=m[3]==='modo autónomo'?(L==='en'?'autonomous mode':'mode autònom'):(L==='en'?'remote control':'control remot');
   const soft=m[4].startsWith('Aterrizaje suave')?(L==='en'?'Soft landing: between 8 and 12 m/s, the descent speed recommended by the rules.':'Aterratge suau: entre 8 i 12 m/s, la velocitat de descens que recomanen les bases.'):(L==='en'?'You hit the ground too fast: brake just before landing.':'Has tocat terra massa ràpid: frena just abans d’aterrar.');
   return L==='en'?`${a} · ${mo}. ${soft} Your best score: ${m[5]} points.`:`${a} · ${mo}. ${soft} La teva millor puntuació: ${m[5]} punts.`}],
 [/^(\d{1,2}) (ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|OCT|NOV|DIC) (\d{4}) · (.+)$/,(m,L)=>{const es=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'],k=es.indexOf(m[2]);const tag=tr(cap(m[4].toLowerCase()),L).toUpperCase();return L==='en'?`${MES.en[k].toUpperCase()} ${m[1]}, ${m[3]} · ${tag}`:`${m[1]} ${MES.ca[k].toUpperCase()} ${m[3]} · ${tag}`}]
];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1).toLowerCase();
const DU={};for(const k in D)DU[k.toUpperCase()]=k;
const tr=(s,L)=>{if(L==='es')return s;const i=L==='en'?0:1;if(D[s])return D[s][i];const u=DU[s.toUpperCase()];if(u)return s===s.toUpperCase()?D[u][i].toUpperCase():D[u][i];
 for(const [r,f] of RX){const m=s.match(r);if(m)return f(m,L)}return s};
const T=s=>tr(s,LANG());

const ORIG=new WeakMap(),SET=new WeakMap();
const doNode=(n,L)=>{const cur=n.nodeValue;if(!cur||!/[A-Za-zÁÉÍÓÚáéíóúñ]/.test(cur))return;
 // si el texto ha cambiado desde fuera (no lo pusimos nosotros), es un nuevo original en español
 if(SET.get(n)!==cur)ORIG.set(n,cur);const o=ORIG.get(n);const lead=o.match(/^\s*/)[0],trail=o.match(/\s*$/)[0],core=o.trim();if(!core)return;
 const out=L==='es'?o:lead+tr(core.replace(/\s+/g,' '),L)+trail;if(out!==cur){n.nodeValue=out}SET.set(n,out)};
const ATTR=['aria-label','placeholder','title'];
const doEl=(e,L)=>{for(const a of ATTR){const v=e.getAttribute&&e.getAttribute(a);if(!v)continue;const k='data-o-'+a;if(!e.hasAttribute(k)||e.getAttribute('data-s-'+a)!==v)e.setAttribute(k,v);const o=e.getAttribute(k);const out=tr(o,L);e.setAttribute(a,out);e.setAttribute('data-s-'+a,out)}};
const apply=(root,L)=>{if(!root)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||p.closest('script,style,#places'))continue;doNode(n,L)}
 if(root.querySelectorAll){doEl(root,L);root.querySelectorAll('[aria-label],[placeholder],[title]').forEach(e=>doEl(e,L))}};
let busy=false;
const mo=new MutationObserver(ms=>{if(busy)return;const L=LANG();if(L==='es'&&!document.body.dataset.wasTr)return;busy=true;
 for(const m of ms){if(m.type==='characterData')doNode(m.target,L);else m.addedNodes.forEach(x=>x.nodeType===3?doNode(x,L):x.nodeType===1&&apply(x,L))}busy=false});
mo.observe(document.body,{subtree:true,childList:true,characterData:true});
window.__i18n=el=>{busy=true;apply(el,LANG());busy=false};
const setLang=L=>{document.documentElement.lang=L;if(L!=='es')document.body.dataset.wasTr='1';busy=true;apply(document.body,L);busy=false;
 document.querySelectorAll('.lang button').forEach(b=>b.classList.toggle('on',b.dataset.l===L));try{localStorage.setItem('navis-lang',L)}catch(_){}
 drawPosts();cdown();if(DATA)show(DATA,KIND);if(fKey)openF(fKey);
 const ti={es:'NAVIS Engineering · CanSat',en:'NAVIS Engineering · CanSat',ca:'NAVIS Engineering · CanSat'};document.title=ti[L]};
// selector de idioma en el menú
const nav=document.querySelector('nav .links');const box=document.createElement('div');box.className='lang';box.setAttribute('role','group');box.setAttribute('aria-label','Cambiar idioma');
box.innerHTML=['es','en','ca'].map(l=>`<button type="button" data-l="${l}" class="${l==='es'?'on':''}">${l.toUpperCase()}</button>`).join('');
nav.appendChild(box);
box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const order=['es','en','ca'];let L=b.dataset.l;
 if(matchMedia('(max-width:640px)').matches&&b.classList.contains('on'))L=order[(order.indexOf(L)+1)%3];setLang(L)});
let saved=null;try{saved=localStorage.getItem('navis-lang')}catch(_){}
if(!saved){const n=(navigator.language||'es').toLowerCase();saved=n.startsWith('ca')?'ca':n.startsWith('es')?'es':'en'}
cdown();
if(saved!=='es')setTimeout(()=>setLang(saved),60);
})();
