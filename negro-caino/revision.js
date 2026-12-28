// Cada fuente se asigna al vínculo que respalda, aunque figure en más fichas.
const grades={acta:'Con acta',testimonio:'Confirmado de palabra',bibliografia:'Estudio publicado',indice:'Índice sin cotejo del original',familiar:'Árbol familiar',probable:'Identidad probable'};
const pendingLink=link=>!['acta','testimonio'].includes(link.state);
const results={hallazgo:'Hallazgo',parcial:'Revisión parcial',sin_coincidencia:'Sin coincidencia en el tramo',acceso:'Acceso limitado'};
const proof=new Map();
for(const [child,ids,state,keys,note] of cuaderno.filiaciones){
 for(const parent of ids.split(' ')){
  proof.set(child+'>'+parent,{child,parent,state,refs:keys.split(' '),note});
 }
}
const paths=new Map();
function traceFamily(id,path=[]){
 if(!paths.has(id))paths.set(id,path);
 for(const parent of parentsOf(id)){
  const link=proof.get(id+'>'+parent);
  traceFamily(parent,[...path,link]);
 }
}
traceFamily('ignacio');
function above(id){
 const family=new Set();
 function walk(person){
  for(const parent of parentsOf(person)){
   if(family.has(parent))continue;
   family.add(parent);
   walk(parent);
  }
 }
 walk(id);
 return family.size;
}
const gradeLabel=state=>'<span class="grade '+state+'">'+grades[state]+'</span>';
function linkGrades(link){
 const oral=link.state!=='testimonio'&&link.refs.some(k=>k==='testimonioNegro'||k==='testimonioDirecto');
 return gradeLabel(link.state)+(oral?' '+gradeLabel('testimonio'):'');
}
function trailButton(id){
 const path=paths.get(id);
 if(!path)return '';
 if(!path.length){
  const negro=paths.get('giuseppe');
  const shortcut=id==='ignacio'&&negro?.length&&negro.every(l=>l.refs.includes('testimonioNegro'))
   ?'<button class="trailLink rootTrail" data-trail="giuseppe">De Ignacio a Giuseppe Negro'+arrow+
    '<small>'+negro.length+' vínculos confirmados por Ignacio</small></button>':'';
  return '<button class="branchLink" data-center="rosana"><span><small>RAMA MATERNA</small>Explorar la familia Caino</span>'+arrow+'</button>'+
   '<button class="link trailLink" data-center="angelaC">Basilicata · Angiola Veneranda Caino</button>'+
   '<button class="link trailLink" data-center="albertinaM">Suiza · Mangisch y Heinzmann</button>'+
   '<button class="link trailLink" data-center="pierreFG">Saboya · Gallay y Bouvet</button>'+
   '<button class="link trailLink" data-notebook="byBranch">Qué buscar en cada rama</button>'+
   '<button class="link trailLink" data-notebook="press">Diarios, boletines y revistas</button>'+shortcut+'<button class="link trailLink" data-notebook="links">Revisar las filiaciones del árbol</button>';
 }
 const n=path.filter(pendingLink).length;
 const status=n?n+' por verificar':path.some(link=>link.parent==='sara')?'Falta vincular el bautismo de Sara con su vida adulta':'sin vínculos pendientes';
 const last=path[path.length-1];
 return '<div class="linkStatus">'+linkGrades(last)+'<small>Vínculo con '+esc(P[last.child].nombre)+'</small></div>'+
  '<button class="trailLink" data-trail="'+id+'">Ver parentesco con Ignacio'+arrow+
  '<small>'+path.length+' '+(path.length===1?'vínculo':'vínculos')+' · '+status+'</small></button>';
}
const personRef=id=>'<button class="link" data-person="'+id+'">'+esc(P[id].nombre)+'</button>';
function proofLine(link){
 return '<div class="proofLine">'+linkGrades(link)+'<div>'+personRef(link.child)+' → '+personRef(link.parent)+'</div>'+
 '<p>'+esc(link.note)+'</p>'+references(link.refs)+'</div>';
}
function showTrail(id){
 const path=paths.get(id);
 sheet(P[id].nombre,'Parentesco desde Ignacio',
 '<p>Cada paso muestra la fuente de esa filiación. Una partida antigua puede estar bien leída aunque quede pendiente un vínculo más cercano.</p>'+
 path.map(proofLine).join(''));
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
$('tasks').innerHTML='<p class="bookIntro">Primero, las partidas que podrían aclarar más de una generación. Los recuentos corresponden al abanico de Ignacio y se superponen entre ramas.</p>'+
 cuaderno.preguntas.map(([id,question,where,goal,other,refs],i)=>{
  const n=above(id);
  return '<article class="task"><div class="label">'+String(i+1).padStart(2,'0')+' · '+esc(where)+'</div><h3>'+esc(question)+'</h3>'+
   (n?'<div class="impact">'+n+' antepasados por encima de '+esc(P[id].nombre)+'</div>':'')+
   '<p>'+esc(goal)+'</p><details><summary>Cómo comprobarlo</summary><p>'+esc(other)+'</p>'+references(refs.split(' '))+'</details>'+
   '<div class="taskLinks">'+personRef(id)+'<button class="link" data-find="'+id+'">Ver búsquedas</button>'+
   (id==='sara'?'<button class="link" data-sara-fan>Explorar hipótesis</button>':'')+'</div></article>';
 }).join('');
const linksArray=[...proof.values()];
function branchSummary([root,title,target,record,why,keys]){
 const depth=paths.get(root).length;
 const members=[...paths].filter(([id,path])=>id===root||path.some(l=>l.parent===root));
 const last=Math.max(...members.map(([,path])=>path.length));
 const oldest=members.filter(([,path])=>path.length===last).map(([k])=>k);
 const color=branches[familyColors.get(root)][1];
 return '<details class="branchTask" style="--branchColor:'+color+'"><summary><b>'+esc(title)+'</b>'+
  '<span>'+members.length+' personas · '+(last-depth+1)+' generaciones</span></summary>'+
  '<p>Desde '+personRef(root)+' hasta la generación '+(last+1)+' de Ignacio.</p>'+
  '<div class="taskLinks">'+oldest.map(personRef).join('')+'</div>'+
  '<h3>'+esc(record)+'</h3><p>'+esc(why)+'</p>'+references(keys.split(' '))+
  '<div class="taskLinks"><button class="link" data-center="'+root+'">Ver abanico</button>'+
  (root==='ignC'?'<button class="link" data-center="angelaC">Ver la familia de Angiola en Lauria</button>':'')+
  '<button class="link" data-trail="'+target+'">Parentesco con '+esc(P[target].nombre)+'</button></div></details>';
}
const branchRows=cuaderno.ramas.filter(r=>paths.get(r[0]).length===3);
$('byBranch').innerHTML='<p class="bookIntro">Cada rama empieza en uno de tus bisabuelos. Abrila para ver la generación más lejana y el documento que conviene buscar. Los recuentos incluyen los vínculos en revisión del abanico principal.</p>'+
 branchRows.map(branchSummary).join('')+
 '<h3 class="moreBranches">Otras líneas para explorar</h3><p class="bookIntro">Estos recuentos empiezan más atrás. Las personas de cada línea ya están incluidas en la rama de su bisabuelo o bisabuela.</p>'+
 cuaderno.ramas.filter(r=>!branchRows.includes(r)).map(branchSummary).join('');
$('datesReview').innerHTML='<p class="bookIntro">'+cuaderno.fechas.length+' casos para cotejar. Se comparan fechas de las fichas y se incluyen versiones distintas que figuran en las notas. Un nacimiento anterior a la boda es una pista para buscar otros registros.</p>'+
 cuaderno.fechas.map(([id,heading,note,keys])=>'<article><div class="label">'+esc(heading)+'</div><h3>'+personRef(id)+'</h3><p>'+esc(note)+'</p>'+references(keys.split(' '))+'</article>').join('');
$('links').innerHTML='<p class="bookIntro">Los '+linksArray.length+' vínculos directos del abanico de Ignacio. Las rayas marcan identidades probables y filiaciones que dependen del árbol, de una publicación o de un índice sin cotejar. También señalan las hipótesis en el abanico de Sara. Los testimonios confirmados se distinguen de los vínculos con acta.</p>'+
 Object.entries(grades).map(([key,title])=>{
  const list=linksArray.filter(l=>l.state===key);
  if(!list.length)return '';
  return '<details class="proofGroup" '+(key==='testimonio'?'open':'')+'><summary>'+title+' · '+list.length+'</summary>'+
   list.map(l=>'<details class="proofRow"><summary>'+esc(P[l.child].nombre)+' → '+esc(P[l.parent].nombre)+
   '<small>Incluye a esta persona y su ascendencia · '+(1+above(l.parent))+'</small></summary>'+linkGrades(l)+'<p>'+esc(l.note)+'</p>'+
   references(l.refs)+'<button class="link trailLink" data-trail="'+l.parent+'">Ver el recorrido desde Ignacio</button></details>').join('')+'</details>';
 }).join('');
const cleanLog=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
for(const [k,title] of Object.entries(results))$('logState').add(new Option(title,k));
function renderLog(){
 const q=cleanLog($('filterLog').value).trim().split(/\s+/);
 const estado=$('logState').value;
 const list=cuaderno.busquedas.filter(row=>{
  const text=cleanLog(row.join(' ')), years=row[1].match(/\d{4}/g)||[];
  return (!estado||row[3]===estado)&&q.every(s=>text.includes(s)||
   (/^\d{4}$/.test(s)&&years.length===2&&+years[0]<=+s&&+s<=+years[1]));
 });
 $('logTotal').textContent=list.length+' de '+cuaderno.busquedas.length+' búsquedas. Cada resultado se limita al tramo indicado.';
 $('logList').innerHTML=list.map(([town,dates,target,state,read,control,refs])=>
  '<article><div class="label">'+esc(town)+' · '+esc(dates)+'</div><h3>'+esc(target)+'</h3>'+
  '<span class="grade '+state+'">'+results[state]+'</span><p>'+esc(read)+'</p>'+
  (control?'<p><b>Control.</b> '+esc(control)+'</p>':'')+references(refs.split(' '))+'</article>').join('')||
  '<p>No hay entradas con estos filtros. <button class="link" data-clear-log>Limpiar filtros</button></p>';
}
$('filterLog').oninput=renderLog;
$('logState').onchange=renderLog;
$('research').addEventListener('click',e=>{
 const b=e.target.closest('[data-find],[data-clear-log]');
 if(!b)return;
 const filters={pedroPR:'Pedro Pablo Romero',joseFG:'José Fernando Galvan',claudinaS:'Claudina Sosa',angelaC:'Caino',ignC:'Ignacio Caino',gotardo:'Gotardo',carolinaG:'Carolina Gallay',juan:'Juan Negro',sara:'Sara',camila:'Jaime',juana:'La Morra',giovanni:'Giovanni',berg:'Bergui',giacomoC:'Giacomo',pedroM:'Mangisch',franSt:'Stoppello',itPascSF:'Pascual Caino',
  ramonaA:'Ahumada',ramonSosa:'Ramón Sosa',mariaIbor:'Iver',
  rosaF:'Falco',gabF:'Falco',estH:'Herrera',benO:'Ocampo',juanAmO:'Amaranto'};
 $('filterLog').value=filters[b.dataset.find]||'';
 $('logState').value='';
 renderLog();openBook('log');
});
renderLog();
