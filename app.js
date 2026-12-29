const KEY='miDiario.v1', $=id=>document.getElementById(id);
const BASE={Gimnasio:'🏋️',Cole:'🏫',Exámenes:'📝'};
const MESES='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hoy=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const fecha=d=>+d.slice(8)+' de '+MESES[+d.slice(5,7)-1]+' de '+d.slice(0,4);
let db={days:{},cats:{...BASE}};
try{db=JSON.parse(localStorage.getItem(KEY))||db}catch(e){}
let tab='inicio', periodo=hoy().slice(0,7);

function save(){try{localStorage.setItem(KEY,JSON.stringify(db));return true}catch(e){toast('No se ha podido guardar en este navegador');return false}}
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',3500)}

function validDay(o){
  return o&&/^\d{4}-\d{2}-\d{2}$/.test(o.d)&&!isNaN(Date.parse(o.d))&&Array.isArray(o.r||[])&&(o.r||[]).every(x=>x&&typeof x.c==='string'&&x.c.trim()&&x.c!=='__proto__');
}
function merge(o){
  const day=db.days[o.d]||{r:[],nota:''};
  for(const x of o.r||[]){
    const name=x.c.trim(), c=Object.keys(db.cats).find(k=>k.toLowerCase()===name.toLowerCase())||name;
    if(!Object.hasOwn(db.cats,c))db.cats[c]=String(x.e||'⭐');
    day.r=day.r.filter(y=>y.c!==c);
    if(x.n!==0)day.r.push({c,n:+x.n>0?+x.n:1,t:String(x.t||''),v:x.v!=null&&x.v!==''&&isFinite(+x.v)?+x.v:null,u:String(x.u||'')});
  }
  if(o.nota&&!day.nota.includes(o.nota))day.nota=(day.nota?day.nota+'\n':'')+o.nota;
  db.days[o.d]=day;
}
function importar(text){
  // admite uno o varios bloques, con texto alrededor
  const a=text.indexOf('['), b=text.indexOf('{');
  let data;
  try{
    const arr=a>=0&&(b<0||a<b);
    data=JSON.parse(text.slice(arr?a:b,text.lastIndexOf(arr?']':'}')+1));
  }catch(e){return toast('No reconozco el código. Cópialo entero.')}
  const list=Array.isArray(data)?data:[data];
  if(!list.length||!list.every(validDay))return toast('El código tiene algún dato incorrecto');
  list.forEach(merge);
  if(save()){toast(list.length>1?list.length+' días guardados':'Día guardado');render()}
}

function stats(pref){
  const dates=Object.keys(db.days).filter(d=>d.startsWith(pref)).sort(), c={};
  for(const d of dates)for(const x of db.days[d].r){
    const s=c[x.c]||(c[x.c]={veces:0,dias:[],vals:{}});
    s.veces+=x.n;s.dias.push(d);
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

function instrucciones(){
  return `Voy a contarte mi día para mi app "Mi Diario". Hoy es ${hoy()}. Respóndeme solo con un bloque de código JSON con este formato:
{"d":"AAAA-MM-DD","r":[{"c":"Categoría","e":"emoji","n":1,"t":"detalle breve","v":null,"u":""}],"nota":"apunte del día"}
Reglas: varios días = lista de bloques. "n" son las veces ese día (0 borra esa categoría ese día). "v" y "u" son una cantidad opcional (horas, km, o "nota" para la nota de un examen). Usa mis categorías y crea otras nuevas si lo que cuento no encaja: ${Object.keys(db.cats).join(', ')}. No inventes nada; si algo no está claro, pregúntame.
Mi día:
`;
}

const views={
inicio(){
  const s=stats(hoy().slice(0,7));
  const names=Object.keys(db.cats);
  return `<h2>Apuntar</h2><div class="card">
  <button class="pri wide" data-a="copiar">1. Copiar instrucciones para Claude</button>
  <p class="sub" style="margin-top:8px">Pégalas en el chat, cuenta tu día por voz y copia el código que recibas.</p>
  <textarea id="code" rows="3" placeholder="2. Pega aquí el código"></textarea>
  <button class="wide" data-a="guardar">3. Guardar</button></div>
  <h2>Este mes</h2><div class="grid">${names.map(n=>`<div class="card"><div>${esc(db.cats[n])} ${esc(n)}</div><div class="big">${fmt(s.c[n]?.veces||0)}</div><div class="sub">${s.c[n]?esc(valores(s.c[n])):'veces'}</div></div>`).join('')}</div>`;
},
stats(){
  const s=stats(periodo), max=s.top[0]?.[1].veces||1;
  return selector()+`<h2>${s.dates.length} días apuntados</h2>`+(s.top.length?s.top.map(([n,x])=>`<div class="card"><div class="row"><b>${esc(db.cats[n])} ${esc(n)}</b><b>${fmt(x.veces)}</b></div><div class="bar"><i style="width:${x.veces/max*100}%"></i></div><div class="sub">Mejor racha: ${racha(x.dias)} d. ${esc(valores(x))}</div></div>`).join(''):'<div class="card sub">Aún no hay datos en este periodo.</div>');
},
diario(){
  const ds=Object.keys(db.days).sort().reverse();
  return `<h2>Tus días</h2>`+(ds.length?ds.map(d=>`<div class="card"><div class="row"><b>${fecha(d)}</b><button class="mini" data-a="borrar" data-d="${d}">Borrar</button></div>${db.days[d].r.map(x=>`<div>${esc(db.cats[x.c])} ${esc(x.c)}${x.n>1?' ×'+x.n:''} <span class="sub">${esc([x.t,x.v!=null?x.v+' '+x.u:''].filter(Boolean).join(' · '))}</span></div>`).join('')}<div class="sub" style="white-space:pre-line">${esc(db.days[d].nota)}</div></div>`).join(''):'<div class="card sub">Tu diario está vacío. Apunta tu primer día en Inicio.</div>');
},
wrapped(){
  return `<h2>Tu resumen</h2><div class="card">${selector()}<select id="cat" aria-label="Categoría"><option value="">Todo</option>${Object.keys(db.cats).map(c=>`<option>${esc(c)}</option>`).join('')}</select><button class="pri wide" data-a="wrapped">Ver mi Wrapped</button></div>
  <h2>Copia de seguridad</h2><div class="card"><p class="sub">Tus datos solo están en este móvil. Haz una copia de vez en cuando.</p><button class="wide" data-a="exportar">Descargar copia</button><label class="sub">Restaurar copia<input type="file" id="file" accept=".json,application/json"></label></div>`;
}};

const TITLES={inicio:['Mi Diario',()=>fecha(hoy())],stats:['Estadísticas',()=>'Tus números'],diario:['Diario',()=>'Tus apuntes'],wrapped:['Wrapped',()=>'Del mes o del año']};
function render(){
  $('title').textContent=TITLES[tab][0];$('subtitle').textContent=TITLES[tab][1]();
  $('main').innerHTML=views[tab]();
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
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tab){tab=b.dataset.tab;render();scrollTo(0,0)}
  const a=b.dataset.a;
  if(a==='copiar'){try{await navigator.clipboard.writeText(instrucciones());toast('Copiado. Pégalo en el chat.')}catch(e){$('code').value=instrucciones();toast('Copia el texto del cuadro')}}
  if(a==='guardar')importar($('code').value);
  if(a==='borrar'&&confirm('¿Borrar este día?')){delete db.days[b.dataset.d];save();render()}
  if(a==='wrapped')wrapped($('cat').value);
  if(a==='exportar'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));l.download='diario-'+hoy()+'.json';l.click()}
});
document.addEventListener('change',async e=>{
  if(e.target.id==='periodo'){periodo=e.target.value;if(tab==='stats')render()}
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
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
navigator.storage?.persist?.();
