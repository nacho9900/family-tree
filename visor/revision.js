// El cuaderno conserva una valoración por vínculo, independiente de las demás fichas.
const grades={acta:'Con acta',testimonio:'Confirmado de palabra',bibliografia:'Estudio publicado',indice:'Índice sin cotejo del original',familiar:'Árbol familiar',probable:'Identidad probable',pendiente:'Pendiente de revisión'};
const pendingLink=link=>!['acta','testimonio'].includes(link.state);
const results={hallazgo:'Hallazgo',parcial:'Revisión parcial',sin_coincidencia:'Sin coincidencia en el tramo',acceso:'Acceso limitado'};
const reviewRoot=P[data.raiz].nombre;
const reviewKeys=value=>(value||'').trim().split(/\s+/).filter(Boolean);
const reviewRefs=keys=>keys.length?references(keys):'';
const reviewCount=(n,one,many)=>n+' '+(n===1?one:many);
const reviewIntro=text=>'<p class="bookIntro">'+esc(text)+'</p>';
const proof=new Map();
for(const [child,ids,state,keys,note] of cuaderno.filiaciones||[]){
 for(const parent of reviewKeys(ids)){
  proof.set(child+'>'+parent,{child,parent,state:Object.hasOwn(grades,state)?state:'pendiente',refs:reviewKeys(keys),note:note||''});
 }
}
const paths=new Map();
function traceFamily(id,path=[]){
 // Recorrer en anchura para conservar el camino más corto si se repite un antepasado.
 const queue=[[id,path]];
 for(const [child,trail] of queue){
  if(paths.has(child))continue;
  paths.set(child,trail);
  for(const parent of parentsOf(child)){
   const key=child+'>'+parent;
   if(!proof.has(key))proof.set(key,{child,parent,state:'pendiente',refs:[],note:''});
   queue.push([parent,[...trail,proof.get(key)]]);
  }
 }
}
traceFamily(data.raiz);
function reviewAncestors(id){
 const depths=new Map([[id,0]]);
 for(const [child,depth] of depths){
  for(const parent of parentsOf(child)){
   if(!depths.has(parent))depths.set(parent,depth+1);
  }
 }
 return depths;
}
function above(id){
 return reviewAncestors(id).size-1;
}
const gradeLabel=state=>'<span class="grade '+state+'">'+grades[state]+'</span>';
function linkGrades(link){
 return gradeLabel(link.state);
}
function trailButton(id){
 const path=paths.get(id);
 if(!path)return '';
 if(!path.length){
  return (branchRows.length?'<button class="link trailLink" data-notebook="byBranch">Qué buscar en cada rama</button>':'')+
   (linksArray.length?'<button class="link trailLink" data-notebook="links">Revisar las filiaciones del árbol</button>':'');
 }
 const n=path.filter(pendingLink).length;
 const last=path[path.length-1];
 return '<div class="linkStatus">'+linkGrades(last)+'<small>Vínculo con '+esc(P[last.child].nombre)+'</small></div>'+
  '<button class="trailLink" data-trail="'+esc(id)+'">Ver parentesco con '+esc(reviewRoot)+arrow+
  '<small>'+reviewCount(path.length,'vínculo','vínculos')+' · '+(n?n+' por verificar':'sin vínculos pendientes')+'</small></button>';
}
const personRef=id=>'<button class="link" data-person="'+esc(id)+'">'+esc(P[id].nombre)+'</button>';
const proofNote=link=>(link.note?'<p>'+esc(link.note)+'</p>':'')+
 (link.refs.length?reviewRefs(link.refs):'<small>Sin fuentes asociadas.</small>');
function proofLine(link){
 return '<div class="proofLine">'+linkGrades(link)+'<div>'+personRef(link.child)+' → '+personRef(link.parent)+'</div>'+
  proofNote(link)+'</div>';
}
function showTrail(id){
 const path=paths.get(id);
 if(!path?.length)return;
 sheet(P[id].nombre,'Parentesco desde '+reviewRoot,
 '<p>Cada paso muestra una filiación y las fuentes disponibles para comprobarla.</p>'+path.map(proofLine).join(''));
}
function openBook(section){
 if(modal.open)modal.close();
 if($('research').hidden)view('research');
 for(const b of $('bookMenu').querySelectorAll('button')){
  const on=b.dataset.notebook===section;
  b.setAttribute('aria-pressed',String(on));
  $(b.dataset.notebook).hidden=!on;
 }
 window.scrollTo(0,0);
}
const reviewQuestions=cuaderno.preguntas||[],reviewDates=cuaderno.fechas||[],reviewLog=cuaderno.busquedas||[];
$('tasks').innerHTML=reviewQuestions.length?reviewIntro('Preguntas para avanzar en '+(data.titulo||'el árbol familiar')+'. Los recuentos de antepasados pueden superponerse.')+
 reviewQuestions.map(([id,question,where,goal,other,refs],i)=>{
  const n=above(id), sources=reviewRefs(reviewKeys(refs));
  return '<article class="task"><div class="label">'+String(i+1).padStart(2,'0')+' · '+esc(where)+'</div><h3>'+esc(question)+'</h3>'+
   (n?'<div class="impact">'+reviewCount(n,'antepasado','antepasados')+' de '+esc(P[id].nombre)+'</div>':'')+
   '<p>'+esc(goal)+'</p>'+(other||sources?'<details><summary>Cómo comprobarlo</summary>'+(other?'<p>'+esc(other)+'</p>':'')+sources+'</details>':'')+
   '<div class="taskLinks">'+personRef(id)+(reviewLog.length?'<button class="link" data-find="'+esc(id)+'">Ver búsquedas</button>':'')+'</div></article>';
 }).join(''):reviewIntro('Todavía no hay preguntas de investigación.');
const linksArray=[...proof.values()];
function branchSummary([root,title,target,record,why,keys]){
 const members=reviewAncestors(root);
 const last=Math.max(...members.values());
 const oldest=[...members].filter(([,depth])=>depth===last).map(([k])=>k);
 const color=branches.get(familyColors.get(root))?.[1]||'var(--pine)';
 return '<details class="branchTask" style="--branchColor:'+esc(color)+'"><summary><b>'+esc(title)+'</b>'+
  '<span>'+reviewCount(members.size,'persona','personas')+' · '+reviewCount(last+1,'generación','generaciones')+'</span></summary>'+
  '<p>Desde '+personRef(root)+(last?' hasta la generación más lejana registrada':'')+'.</p>'+
  (last?'<div class="taskLinks">'+oldest.map(personRef).join('')+'</div>':'')+
  '<h3>'+esc(record)+'</h3><p>'+esc(why)+'</p>'+reviewRefs(reviewKeys(keys))+
  '<div class="taskLinks"><button class="link" data-center="'+esc(root)+'">Ver abanico</button>'+
  (paths.get(target)?.length?'<button class="link" data-trail="'+esc(target)+'">Parentesco con '+esc(P[target].nombre)+'</button>':'')+'</div></details>';
}
const branchRows=cuaderno.ramas||[];
$('byBranch').innerHTML=branchRows.length?reviewIntro('Abrí una rama para ver sus antepasados más lejanos y el próximo documento que conviene buscar. Una persona puede figurar en varias ramas.')+
 branchRows.map(branchSummary).join(''):reviewIntro('Todavía no hay búsquedas organizadas por rama.');
$('datesReview').innerHTML=reviewDates.length?reviewIntro(reviewCount(reviewDates.length,'caso','casos')+' para cotejar. Las diferencias entre fechas pueden orientar la búsqueda de otros registros.')+
 reviewDates.map(([id,heading,note,keys])=>'<article><div class="label">'+esc(heading)+'</div><h3>'+personRef(id)+'</h3><p>'+esc(note)+'</p>'+reviewRefs(reviewKeys(keys))+'</article>').join(''):
 reviewIntro('No hay fechas señaladas para revisar.');
$('links').innerHTML=linksArray.length?reviewIntro(reviewCount(linksArray.length,'vínculo registrado','vínculos registrados')+'. Las rayas del abanico señalan las filiaciones pendientes de confirmar.')+
 Object.entries(grades).map(([key,title])=>{
  const list=linksArray.filter(l=>l.state===key);
  if(!list.length)return '';
  return '<details class="proofGroup" '+(key==='testimonio'?'open':'')+'><summary>'+title+' · '+list.length+'</summary>'+
   list.map(l=>'<details class="proofRow"><summary>'+esc(P[l.child].nombre)+' → '+esc(P[l.parent].nombre)+
   '<small>Incluye a esta persona y su ascendencia · '+(1+above(l.parent))+'</small></summary>'+linkGrades(l)+proofNote(l)+
   (paths.get(l.parent)?.at(-1)===l?'<button class="link trailLink" data-trail="'+esc(l.parent)+'">Ver el recorrido desde '+esc(reviewRoot)+'</button>':'')+'</details>').join('')+'</details>';
 }).join(''):reviewIntro('Todavía no hay filiaciones registradas.');
const cleanLog=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
for(const [k,title] of Object.entries(results))$('logState').add(new Option(title,k));
function renderLog(){
 const q=cleanLog($('filterLog').value).trim().split(/\s+/);
 const estado=$('logState').value;
 const list=reviewLog.filter(row=>{
  const text=cleanLog(row.join(' ')), years=String(row[1]).match(/\d{4}/g)||[];
  return (!estado||row[3]===estado)&&q.every(s=>text.includes(s)||
   (/^\d{4}$/.test(s)&&years.length===2&&+years[0]<=+s&&+s<=+years[1]));
 });
 $('logTotal').textContent=reviewLog.length?list.length+' de '+reviewCount(reviewLog.length,'búsqueda','búsquedas')+'. Cada resultado se limita al tramo indicado.':'Todavía no hay búsquedas registradas.';
 $('logList').innerHTML=list.map(([town,dates,target,state,read,control,refs])=>
  '<article><div class="label">'+esc(town)+' · '+esc(dates)+'</div><h3>'+esc(target)+'</h3>'+
  '<span class="grade '+esc(state)+'">'+esc(results[state]||state)+'</span><p>'+esc(read)+'</p>'+
  (control?'<p><b>Control.</b> '+esc(control)+'</p>':'')+reviewRefs(reviewKeys(refs))+'</article>').join('')||
  (reviewLog.length?'<p>No hay entradas con estos filtros. <button class="link" data-clear-log>Limpiar filtros</button></p>':'');
}
$('filterLog').oninput=renderLog;
$('logState').onchange=renderLog;
$('research').addEventListener('click',e=>{
 const b=e.target.closest('[data-find],[data-clear-log]');
 if(!b)return;
 const p=P[b.dataset.find];
 const terms=p?[p.nombre,p.apellido||p.nombre.split(/\s+/).at(-1),p.nombre.split(/\s+/)[0]]:[];
 $('filterLog').value=terms.find(term=>reviewLog.some(row=>cleanLog(row.join(' ')).includes(cleanLog(term))))||'';
 $('logState').value='';
 renderLog();openBook('log');
});
renderLog();
