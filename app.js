const KEY='miDiario.v1', $=id=>document.getElementById(id);
const BASE={Gimnasio:'🏋️',Cole:'🏫',Exámenes:'📝'};
const MESES='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hoy=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const fecha=d=>+d.slice(8)+' de '+MESES[+d.slice(5,7)-1]+' de '+d.slice(0,4);
let db={days:{},cats:{...BASE}};
try{db=JSON.parse(localStorage.getItem(KEY))||db}catch(e){}
let detalle=null, instalar=null, tab='inicio', periodo=hoy().slice(0,7);

function save(){try{localStorage.setItem(KEY,JSON.stringify(db));return true}catch(e){toast('No se ha podido guardar en este navegador');return false}}
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',3500)}

function validDay(o){
  return o&&/^\d{4}-\d{2}-\d{2}$/.test(o.d)&&!isNaN(Date.parse(o.d))&&Array.isArray(o.r||[])&&(o.r||[]).every(x=>x&&typeof x.c==='string'&&x.c.trim()&&x.c!=='__proto__');
}
function subs(l){
  const m=new Map();
  for(const s of Array.isArray(l)?l:[]){const t=String(s??'').trim().slice(0,60);if(t)m.set(t.toLowerCase(),t[0].toUpperCase()+t.slice(1))}
  return [...m.values()];
}
function merge(o){
  const day=db.days[o.d]||{r:[],nota:''};
  for(const x of o.r||[]){
    const name=x.c.trim(), c=Object.keys(db.cats).find(k=>k.toLowerCase()===name.toLowerCase())||name;
    if(!Object.hasOwn(db.cats,c))db.cats[c]=String(x.e||'⭐');
    day.r=day.r.filter(y=>y.c!==c);
    if(x.n!==0)day.r.push({c,s:subs(x.s),n:+x.n>0?+x.n:1,t:String(x.t||''),v:x.v!=null&&x.v!==''&&isFinite(+x.v)?+x.v:null,u:String(x.u||'')});
  }
  if(o.nota&&!day.nota.includes(o.nota))day.nota=(day.nota?day.nota+'\n':'')+o.nota;
  db.days[o.d]=day;
}
function stats(pref){
  const dates=Object.keys(db.days).filter(d=>d.startsWith(pref)).sort(), c={};
  for(const d of dates)for(const x of db.days[d].r){
    const s=c[x.c]||(c[x.c]={veces:0,dias:[],vals:{}});
    s.veces+=x.n;s.dias.push(d);
    for(const t of x.s||[]){s.subs||=new Map();const k=t.toLowerCase(),y=s.subs.get(k)||{t,dias:[]};y.dias.push(d);s.subs.set(k,y)}
    if(!x.s?.length)s.sin=(s.sin||0)+1;
    if(x.v!=null)(s.vals[x.u]||(s.vals[x.u]=[])).push(x.v);
  }
  return {dates,c,top:Object.entries(c).sort((p,q)=>q[1].veces-p[1].veces)};
}
function racha(dias){
  let best=0,run=0,prev=null;
  for(const d of dias){const t=Date.parse(d)/864e5;run=prev!==null&&t-prev===1?run+1:1;prev=t;best=Math.max(best,run)}
  return best;
}
const fmt=n=>(Math.round(n*10)/10).toLocaleString('es-ES');
function valores(s){
  return Object.entries(s.vals).map(([u,v])=>{
    const sum=v.reduce((a,b)=>a+b,0);
    return /^nota$/i.test(u)?'nota media '+fmt(sum/v.length):fmt(sum)+' '+u;
  }).join(' · ');
}
function periodos(){
  const p=new Set([hoy().slice(0,7),hoy().slice(0,4)]);
  Object.keys(db.days).forEach(d=>{p.add(d.slice(0,7));p.add(d.slice(0,4))});
  return [...p].sort().reverse();
}
const nombre=p=>p.length===4?'Año '+p:MESES[+p.slice(5)-1]+' '+p.slice(0,4);
const selector=()=>`<select id="periodo" aria-label="Periodo">${periodos().map(p=>`<option value="${p}" ${p===periodo?'selected':''}>${nombre(p)}</option>`).join('')}</select>`;

const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const REGLAS=[
 ['Gimnasio','🏋️',/\b(gimnasio|gym|gim|pesas)\b/],
 ['Entreno','🤸',/\b(entrenar|entrenado|entrene|entreno|entrenamiento)\b/],
 ['Cole','🏫',/\b(cole|colegio|instituto|insti|universidad|uni|a clase|en clase)\b/],
 ['Exámenes','📝',/\b(examen|examenes|parcial|parciales)\b/],
 ['Flexiones','💪',/\bflexion(es)?\b/],['Abdominales','🔥',/\babdominales\b/],
 ['Sentadillas','🦵',/\bsentadillas?\b/],['Dominadas','🧗',/\bdominadas?\b/],
 ['Correr','🏃',/\b(correr|corrido|corri|running)\b/],['Piscina','🏊',/\b(piscina|nadar|nadado|nade|natacion)\b/],
 ['Bici','🚴',/\b(bici|bicicleta)\b/],['Fútbol','⚽',/\bfutbol\b/],
 ['Estudiar','📚',/\b(estudiar|estudiado|estudie|estudiando)\b/],['Leer','📖',/\b(leer|leido|lei)\b/],
 ['Trabajo','💼',/\b(trabajar|trabajado|trabaje|curro|currado)\b/],['Amigos','🧑‍🤝‍🧑',/\b(amigos|amigas|colegas)\b/]];
const NUM={dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,quince:15,veinte:20,treinta:30,cuarenta:40,cincuenta:50,cien:100};
function preparar(t){
  return norm(t).replace(/\b[a-z]+\b/g,w=>Object.hasOwn(NUM,w)?NUM[w]:w)
    .replace(/\bmedia hora\b/g,'0.5 horas').replace(/\buna? hora y media\b/g,'1.5 horas').replace(/\buna hora\b/g,'1 hora')
    .replace(/(\d+) y medio/g,'$1.5').replace(/(\d),(\d)/g,'$1.$2');
}
function interpretar(texto){
  const out=new Map(), t=preparar(texto);
  const frases=t.split(/\.(?!\d)|[,;!?\n]|\b(?:y|pero|luego|despues|aunque|tambien)\b/);
  const reglas=[...REGLAS];
  for(const [c,e] of Object.entries(db.cats))if(!reglas.some(r=>r[0]===c))
    reglas.push([c,e,new RegExp('\\b'+norm(c).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b')]);
  for(const f of frases){
    const futuro=/\b(voy a|vamos a|tengo que|manana|ayer|quiero|queria|que viene)\b/.test(f.replace(/\b(por|esta|de) la manana\b|\besta manana\b/g,''));
    if(futuro)continue;
    const hallados=reglas.map(([c,e,re])=>[c,e,f.match(re)]).filter(x=>x[2]);
    const libre=f.match(/\b(?:he hecho|hice) (\d+) ([a-zñ]{4,})/);
    if(libre&&!hallados.length&&!/^(horas?|minutos?|kilometros?|cosas|veces)$/.test(libre[2]))
      hallados.push([libre[2][0].toUpperCase()+libre[2].slice(1),'⭐',libre]);
    for(const [c,e,m] of hallados){
      if(/\b(no|ni|sin|nunca|tampoco)\b/.test(f.slice(0,m.index))||/\bno (he ido|fui|he podido|pude)\b/.test(f))continue;
      let v=null,u='',q;
      if(['Flexiones','Abdominales','Sentadillas','Dominadas'].includes(c)||e==='⭐'){
        if(q=f.match(/(\d+) /)){v=+q[1];u='rep'}
      }else if(q=f.match(/([\d.]+) ?(km|kilometros?)\b/)){v=+q[1];u='km'}
      else if(q=f.match(/([\d.]+) ?(horas?|minutos?)\b/)){v=q[2][0]==='m'?Math.round(q[1]/6)/10:+q[1];u='h'}
      out.set(c,{c,e,n:1,v,u});
    }
  }
  const ex=out.get('Exámenes'), nota=t.match(/\b(?:sacado|saque|nota(?: es| ha sido| de)?) (?:un |una )?(10|\d(?:\.\d+)?)\b/);
  if(ex&&nota){ex.v=+nota[1];ex.u='nota'}
  if(out.has('Gimnasio'))out.delete('Entreno');
  return [...out.values()];
}

let borrador='', quitadas=new Set(), extras=[], rec=null, oyendo=false;
try{borrador=localStorage.getItem(KEY+'.borrador')||''}catch(e){}
function guardaBorrador(){try{localStorage.setItem(KEY+'.borrador',borrador)}catch(e){}}
const KIA=KEY+'.groq';
function clave(){try{return localStorage.getItem(KIA)||''}catch(e){return ''}}
let ia=null, pensando=false, aviso='';
const alDia=()=>ia&&ia.texto===borrador.trim();
const detectadas=()=>[...(alDia()?ia.lista:interpretar(borrador)).filter(x=>!quitadas.has(x.c)),...extras];

function conocidos(){
  const o={};for(const c in db.cats)o[c]=new Set();
  for(const d of Object.values(db.days))for(const x of d.r)for(const s of x.s||[])o[x.c]?.add(s);
  return Object.fromEntries(Object.entries(o).map(([c,s])=>[c,[...s].slice(-40)]));
}
async function pedir(modelo,texto){
  const corte=new AbortController(), t=setTimeout(()=>corte.abort(),20000);
  try{
    return await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',signal:corte.signal,
      headers:{Authorization:'Bearer '+clave(),'Content-Type':'application/json'},
      body:JSON.stringify({model:modelo,temperature:0,reasoning_effort:'low',response_format:{type:'json_object'},messages:[
        {role:'system',content:`Extraes las actividades de un diario personal dictado por voz en español. Hoy es ${hoy()}. Responde solo JSON: {"actividades":[{"c":"Categoría","e":"emoji","s":["Subtema"],"v":null,"u":""}]}.
Incluye solo lo que la persona dice que HA HECHO hoy. Excluye negaciones, planes futuros y cosas de otros días. No inventes.

CATEGORÍA "c": el tema general y corto (Gimnasio, Deporte, Cole, Exámenes, Cine, Cena, Comida...). Una sola entrada por categoría.
SUBTEMA "s": valora en cada actividad si ha dado un detalle que merezca contarse aparte. Si no lo ha dado, deja [].
Elige el nivel útil para hacer recuentos a lo largo de un año, ni demasiado fino ni demasiado general:
- Gimnasio: grupos trabajados en una sesión, p. ej. "Pecho y bíceps", "Espalda y tríceps", "Pierna".
- Otros deportes: categoría "Deporte" y el deporte como subtema ("Rugby"). "He entrenado" sin más: categoría "Entreno" y [].
- Comidas: el alimento principal en general ("Pescado", "Pasta", "Carne"), sin guarniciones, cocción ni especie.
- Cine y series: el título concreto, uno por película o serie.
- Exámenes: la asignatura.
- Cualquier tema nuevo: aplica el mismo criterio. Con quién estaba no es un subtema.

Categorías y subtemas que ya existen (reutiliza el mismo nombre si es lo mismo): ${JSON.stringify(conocidos())}
"v" es una cantidad opcional y "u" su unidad: "rep", "km", "h" (pasa los minutos a horas) o "nota" para la nota de un examen.`},
        {role:'user',content:texto}]})});
  }finally{clearTimeout(t)}
}
async function analizar(){
  const texto=borrador.trim();
  if(!clave()||!texto||pensando||alDia())return;
  pensando=true;aviso='';pintaDetectado();
  try{
    let r=await pedir('openai/gpt-oss-120b',texto);
    if(r.status===404||r.status===429)r=await pedir('openai/gpt-oss-20b',texto);
    if(!r.ok)throw new Error(r.status===401?'clave incorrecta':r.status===429?'límite gratuito alcanzado':'error '+r.status);
    const j=JSON.parse((await r.json()).choices[0].message.content), lista=new Map();
    for(const x of j.actividades){
      let c=String(x?.c||'').trim().slice(0,30);
      if(!c||c==='__proto__')continue;
      c=Object.keys(db.cats).find(k=>norm(k)===norm(c))||c[0].toUpperCase()+c.slice(1);
      const v=x.v!=null&&x.v!==''&&isFinite(+x.v)?+x.v:null;
      lista.set(c,{c,s:subs([...(lista.get(c)?.s||[]),...(Array.isArray(x.s)?x.s:[])]),e:db.cats[c]||String(x.e||'⭐').slice(0,8),n:1,v,u:v==null?'':String(x.u||'').slice(0,8)});
    }
    ia={texto,lista:[...lista.values()]};
  }catch(e){
    aviso='Sin IA ('+(/^(clave|límite|error)/.test(e.message)?e.message:'no hay conexión con Groq')+'). Uso palabras clave.';
  }
  pensando=false;pintaDetectado();
}
const etiqueta=x=>`${esc(x.e||db.cats[x.c]||'⭐')} ${esc(x.c)}${x.s?.length?': '+esc(x.s.join(', ')):''}${x.v!=null?' · '+fmt(x.v)+' '+esc(x.u):''}`;
function pintaDetectado(){
  const box=$('detectado');if(!box)return;
  const l=detectadas();
  box.innerHTML=`<p class="sub">${pensando?'Pensando…':aviso||(alDia()?'Analizado con IA':'')}</p>`+(l.map(x=>`<span class="chip"><button class="en" data-a="sub" data-c="${esc(x.c)}">${etiqueta(x)} ✎</button><button class="en" data-a="quitar" data-c="${esc(x.c)}" aria-label="Quitar">✕</button></span>`).join('')||'<span class="sub">Aún no he detectado actividades.</span>')+'<button class="chip" data-a="anadir">+ Añadir</button>';
  $('guardar').disabled=pensando||(!borrador.trim()&&!l.length);
}
function parar(){oyendo=false;rec?.stop();const b=$('mic');if(b){b.classList.remove('on');b.innerHTML='🎙️<span>Escuchar</span>'}}
function escuchar(){
  if(oyendo)return parar();
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return toast('Usa el micrófono del teclado en el cuadro de texto');
  oyendo=true;$('mic').classList.add('on');$('mic').innerHTML='⏹️<span>Parar</span>';
  const nueva=()=>{
    rec=new SR();rec.lang='es-ES';rec.interimResults=false;rec.continuous=false;
    rec.onresult=e=>{
      for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)borrador=(borrador+' '+e.results[i][0].transcript.trim()+'.').trim();
      guardaBorrador();if($('texto'))$('texto').value=borrador;pintaDetectado();
    };
    rec.onerror=e=>{if(e.error!=='no-speech'){parar();toast(e.error==='not-allowed'?'Da permiso al micrófono':e.error==='network'?'Para escuchar necesitas internet':'El micrófono se ha parado')}};
    rec.onend=()=>{if(oyendo)nueva();else analizar()};
    rec.start();
  };
  nueva();
}
async function guardarHoy(){
  parar();
  // primero se analiza y se enseña; la segunda pulsación guarda
  if(clave()&&borrador.trim()&&!alDia()&&!aviso){await analizar();if(alDia())toast('Revisa y pulsa Guardar otra vez');return}
  const r=detectadas();
  merge({d:hoy(),r,nota:borrador.trim()});
  if(!save()){delete db.days[hoy()];return}
  borrador='';ia=null;aviso='';extras=[];quitadas.clear();guardaBorrador();toast('Día guardado');render();
}

const corta=d=>+d.slice(8)+' '+MESES[+d.slice(5,7)-1].slice(0,3);
const lista=s=>[...(s.subs?.values()||[])].sort((p,q)=>q.dias.length-p.dias.length);
function vistaDetalle(){
  const x=stats(periodo).c[detalle], l=x?lista(x):[], max=l[0]?.dias.length||1;
  return `<button data-a="volver">← Volver</button>${selector()}<div class="card center"><div class="big">${fmt(x?.veces||0)}</div><div class="sub">${x?.veces===1?'vez':'veces'}${l.length?' · '+l.length+(l.length===1?' subtema':' subtemas distintos'):''}</div></div>`+
  l.map(y=>`<div class="card"><div class="row"><b>${esc(y.t)}</b><b>${y.dias.length}</b></div><div class="bar"><i style="width:${y.dias.length/max*100}%"></i></div><div class="sub">${y.dias.map(corta).reverse().join(' · ')}</div></div>`).join('')+
  (x?.sin?`<div class="card sub">Sin detalle: ${x.sin}</div>`:'')+(x?'':'<div class="card sub">Aún no hay datos en este periodo.</div>');
}
const views={
inicio(){
  const s=stats(hoy().slice(0,7));
  const names=Object.keys(db.cats);
  const d=db.days[hoy()];
  const hoyHtml=d?`<div class="card center"><div class="big">🔒</div><b>Día guardado</b><p class="sub">Vuelve mañana para contarme otro.</p><p>${d.r.map(x=>`<span class="chip">${etiqueta(x)}</span>`).join('')}</p></div>`
  :`<div class="card center"><button id="mic" class="mic" data-a="escuchar">🎙️<span>Escuchar</span></button>
  <textarea id="texto" rows="4" placeholder="Aquí aparecerá lo que digas">${esc(borrador)}</textarea>
  <div id="detectado"></div><button id="guardar" class="pri wide" data-a="guardar">Guardar el día</button></div>`;
  const iaHtml=clave()?'':`<div class="card"><b>Activar IA (Groq)</b><p class="sub">Pega tu clave. Se guarda solo en este móvil.</p><input id="clave" type="password" placeholder="gsk_..." autocomplete="off"><button class="wide" data-a="activar">Activar</button></div>`;
  const app=matchMedia('(display-mode: standalone)').matches?'':instalar?'<button class="pri wide" data-a="instalar">📲 Instalar la app</button>':'<p class="sub">Para instalarla, abre este enlace en Chrome: ⋮ → Instalar aplicación.</p>';
  return `${app}<h2>Hoy</h2>${hoyHtml}${iaHtml}
  <h2>Este mes</h2><div class="grid">${names.map(n=>`<div class="card" data-a="ver" data-c="${esc(n)}"><div>${esc(db.cats[n])} ${esc(n)} ›</div><div class="big">${fmt(s.c[n]?.veces||0)}</div><div class="sub">${s.c[n]?esc(valores(s.c[n])):'veces'}</div></div>`).join('')}</div>`;
},
stats(){
  const s=stats(periodo), max=s.top[0]?.[1].veces||1;
  return selector()+`<h2>${s.dates.length} días apuntados</h2>`+(s.top.length?s.top.map(([n,x])=>`<div class="card" data-a="ver" data-c="${esc(n)}"><div class="row"><b>${esc(db.cats[n])} ${esc(n)} ›</b><b>${fmt(x.veces)}</b></div><div class="bar"><i style="width:${x.veces/max*100}%"></i></div><div class="sub">Mejor racha: ${racha(x.dias)} d. ${esc(valores(x))}</div></div>`).join(''):'<div class="card sub">Aún no hay datos en este periodo.</div>');
},
diario(){
  const ds=Object.keys(db.days).sort().reverse();
  return `<h2>Tus días</h2>`+(ds.length?ds.map(d=>`<div class="card"><div class="row"><b>${fecha(d)}</b><button class="mini" data-a="borrar" data-d="${d}">Borrar</button></div>${db.days[d].r.map(x=>`<div>${esc(db.cats[x.c])} ${esc(x.c)}${x.s?.length?': '+esc(x.s.join(', ')):''}${x.n>1?' ×'+x.n:''} <span class="sub">${esc([x.t,x.v!=null?x.v+' '+x.u:''].filter(Boolean).join(' · '))}</span></div>`).join('')}<div class="sub" style="white-space:pre-line">${esc(db.days[d].nota)}</div></div>`).join(''):'<div class="card sub">Tu diario está vacío. Apunta tu primer día en Inicio.</div>');
},
wrapped(){
  return `<h2>Tu resumen</h2><div class="card">${selector()}<select id="cat" aria-label="Categoría"><option value="">Todo</option>${Object.keys(db.cats).map(c=>`<option>${esc(c)}</option>`).join('')}</select><button class="pri wide" data-a="wrapped">Ver mi Wrapped</button></div>
  ${clave()?'<h2>Inteligencia artificial</h2><div class="card"><p class="sub">IA activada. Lo que dictas se envía a Groq.</p><button class="wide" data-a="olvidar">Borrar mi clave de este móvil</button></div>':''}
  <h2>Copia de seguridad</h2><div class="card"><p class="sub">Tus datos solo están en este móvil. Haz una copia de vez en cuando.</p><button class="wide" data-a="exportar">Descargar copia</button><label class="sub">Restaurar copia<input type="file" id="file" accept=".json,application/json"></label></div>`;
}};

const TITLES={inicio:['Mi Diario',()=>fecha(hoy())],stats:['Estadísticas',()=>'Tus números'],diario:['Diario',()=>'Tus apuntes'],wrapped:['Wrapped',()=>'Del mes o del año']};
function render(){
  $('title').textContent=TITLES[tab][0];$('subtitle').textContent=TITLES[tab][1]();
  if(oyendo)parar();
  $('main').innerHTML=detalle?vistaDetalle():views[tab]();
  if(detalle){$('title').textContent=(db.cats[detalle]||'')+' '+detalle;$('subtitle').textContent=nombre(periodo)}
  pintaDetectado();
  $('nav').innerHTML=[['inicio','➕','Inicio'],['stats','📊','Datos'],['diario','📖','Diario'],['wrapped','✨','Wrapped']].map(([k,i,l])=>`<button data-tab="${k}" class="${k===tab?'on':''}"><span>${i}</span>${l}</button>`).join('');
}

let slides=[],pos=0;
const COLORS=['#c6f24e','#ff8fc7','#8fd3ff','#ffb04d','#b9a4ff'];
function wrapped(cat){
  const s=stats(periodo);
  let top=cat?s.top.filter(t=>t[0]===cat):s.top;
  if(!top.length)return toast('No hay datos para ese resumen');
  const t=nombre(periodo);
  slides=cat?[]:[['Tu '+t,s.dates.length,'días con historia'],['Tu número uno',db.cats[top[0][0]],top[0][0]+'\n'+fmt(top[0][1].veces)+' veces']];
  for(const [n,x] of top.slice(0,cat?1:4))slides.push([db.cats[n]+' '+n,fmt(x.veces),['veces','Mejor racha: '+racha(x.dias)+(racha(x.dias)===1?' día':' días'),valores(x)].filter(Boolean).join('\n')]);
  for(const [n,x] of top.slice(0,cat?1:3)){const y=lista(x)[0];if(y)slides.push(['Lo más repetido en '+n,y.t,y.dias.length+(y.dias.length===1?' vez':' veces')])}
  if(cat&&periodo.length===4){
    const m={};stats(periodo).c[cat].dias.forEach(d=>m[d.slice(5,7)]=(m[d.slice(5,7)]||0)+1);
    const b=Object.entries(m).sort((a,b)=>b[1]-a[1])[0];
    slides.push(['Tu mejor mes',MESES[b[0]-1],b[1]+(b[1]===1?' día':' días')]);
  }
  slides.push(['Así fue '+t,'✨',top.slice(0,5).map(([n,x])=>db.cats[n]+' '+n+': '+fmt(x.veces)).join('\n')]);
  pos=0;$('wrap').style.display='flex';slide();
}
function slide(){
  const [a,b,c]=slides[pos];
  $('wrap').style.background=COLORS[pos%COLORS.length];
  $('slide').innerHTML=`<small>${esc(a)}</small><strong>${esc(b)}</strong><p>${esc(c)}</p>`;
  $('slide').style.animation='none';$('slide').offsetHeight;$('slide').style.animation='';
  $('segs').innerHTML=slides.map((_,i)=>`<i class="${i<=pos?'on':''}"></i>`).join('');
}
$('wnext').onclick=()=>{if(pos<slides.length-1){pos++;slide()}else $('wrap').style.display='none'};
$('wprev').onclick=()=>{if(pos>0){pos--;slide()}};
$('wclose').onclick=()=>$('wrap').style.display='none';

document.addEventListener('click',async e=>{
  const b=e.target.closest('button,[data-a]');if(!b)return;
  if(b.dataset.tab){detalle=null;tab=b.dataset.tab;render();scrollTo(0,0)}
  const a=b.dataset.a;
  if(a==='escuchar')escuchar();
  if(a==='ver'){if(tab==='inicio'){periodo=hoy().slice(0,7);tab='stats'}detalle=b.dataset.c;render();scrollTo(0,0)}
  if(a==='volver'){detalle=null;render()}
  if(a==='instalar'&&instalar){instalar.prompt();instalar=null;render()}
  if(a==='sub'){const x=detectadas().find(y=>y.c===b.dataset.c);const n=prompt('Subtema (separa varios con comas)',(x.s||[]).join(', '));if(n!==null){x.s=subs(n.split(','));if(!alDia()&&!extras.includes(x)){quitadas.add(x.c);extras.push(x)}pintaDetectado()}}
  if(a==='activar'){const k=$('clave').value.trim();if(!k.startsWith('gsk_'))return toast('La clave empieza por gsk_');try{localStorage.setItem(KIA,k)}catch(e){return toast('No se ha podido guardar')}toast('IA activada');render();analizar()}
  if(a==='olvidar'){localStorage.removeItem(KIA);ia=null;render()}
  if(a==='guardar')guardarHoy();
  if(a==='quitar'){quitadas.add(b.dataset.c);extras=extras.filter(x=>x.c!==b.dataset.c);pintaDetectado()}
  if(a==='anadir'){const n=prompt('Nombre de la actividad')?.trim();if(n&&n!=='__proto__'){const c=Object.keys(db.cats).find(k=>norm(k)===norm(n))||n;if(!detectadas().some(x=>x.c===c))extras.push({c,e:db.cats[c]||'⭐',n:1,v:null,u:''});pintaDetectado()}}
  if(a==='borrar'&&confirm('¿Borrar este día?')){
    if(b.dataset.d===hoy()){borrador=db.days[hoy()].nota||'';ia=null;aviso='';quitadas.clear();extras=[];guardaBorrador()}
    delete db.days[b.dataset.d];save();render()}
  if(a==='wrapped')wrapped($('cat').value);
  if(a==='exportar'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));l.download='diario-'+hoy()+'.json';l.click()}
});
document.addEventListener('input',e=>{if(e.target.id==='texto'){borrador=e.target.value;aviso='';guardaBorrador();pintaDetectado()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)parar();else render()});
document.addEventListener('change',async e=>{
  if(e.target.id==='periodo'){periodo=e.target.value;if(tab==='stats'||detalle)render()}
  if(e.target.id==='file'&&e.target.files[0]){
    try{
      const d=JSON.parse(await e.target.files[0].text());
      const list=Object.entries(d.days).map(([k,v])=>({d:k,r:v.r,nota:v.nota}));
      if(!list.every(validDay))throw 0;
      for(const [k,v] of Object.entries(d.cats||{}))if(k!=='__proto__')db.cats[k]=String(v);
      list.forEach(x=>{delete db.days[x.d];merge(x)});save();toast('Copia restaurada');render();
    }catch(err){toast('Ese archivo no es una copia válida')}
  }
});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalar=e;if(tab==='inicio'&&!detalle&&!oyendo)render()});
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
navigator.storage?.persist?.();
