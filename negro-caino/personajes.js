// El parentesco se recorre desde los mismos vínculos que usa el abanico.
const figures=%%PERSONAJES%%;
const figByPerson=new Map(figures.map(item=>[item.id,item]));
const figIcons={
 link:'<path d="m9 15 6-6M7 12l-2 2a4 4 0 0 0 5.7 5.7l3.1-3.1M17 12l2-2a4 4 0 0 0-5.7-5.7l-3.1 3.1"/>',
 family:'<circle cx="12" cy="5" r="2.8"/><circle cx="5" cy="19" r="2.8"/><circle cx="19" cy="19" r="2.8"/><path d="M12 8v4m-7 4v-4h14v4"/>',
 book:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>'
};
function figIcon(name){
 return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+figIcons[name]+'</svg>';
}
const figName=f=>f.nombre||P[f.id].nombre;
function figCard(f){
 const {id,periodo,lugar,oficio,texto,relacion,detalle,retrato:r}=f;
 const title=esc(figName(f));
 const surname=P[id].apellido||P[id].nombre.split(' ').at(-1);
 const initials=(P[id].nombre[0]+surname[0]).toUpperCase();
 const art=r?
  '<figure class="figPortrait"><div class="figFrame"><span aria-hidden="true">'+esc(initials)+'</span>'+
  '<img src="'+esc(r.url)+'" referrerpolicy="no-referrer" alt="Retrato de '+title+'"></div>'+
  '<figcaption><a href="'+esc(r.enlace)+'" target="_blank" rel="noopener noreferrer" title="'+esc(r.credito)+'">Retrato · Wikimedia Commons ↗</a></figcaption></figure>':
  '<div class="figPlate"><div class="figWhen"><span>'+esc(periodo)+'</span>'+esc(lugar)+'</div><div class="figEtching" aria-hidden="true">'+f.dibujo+'</div></div>';
 return '<article class="figCard'+(r?' figFeature':'')+'" id="perfil-'+f.slug+'" tabindex="-1" data-branch="'+(f.hermano?'side':'direct')+'" aria-labelledby="fig-'+id+'">'+art+
  '<div class="figBody"><div class="label">'+(r?esc(lugar)+' · '+esc(periodo)+' &nbsp; / &nbsp; ':'')+esc(oficio)+'</div>'+
  '<h2 id="fig-'+id+'">'+title+'</h2><p>'+esc(texto)+'</p>'+
  (r?'<p>'+esc(detalle)+'</p>':'')+
  '<div class="figRelation">'+figIcon('family')+'<span>'+esc(relacion)+'</span></div>'+
  '<div class="figActions">'+
  '<button class="figKin" data-kinship="'+id+'" aria-label="Parentesco de '+title+' con Ignacio">Parentesco</button>'+
  '<button data-person="'+id+'" aria-label="Ficha de '+title+'">Ficha</button>'+
  '<button data-evidence="'+id+'" aria-label="Fuentes de '+title+'">'+figIcon('book')+' Fuentes</button>'+
  '<button class="figLink" title="Copiar enlace" aria-label="Copiar enlace de '+title+'" data-copy-figure="'+id+'">'+figIcon('link')+'</button></div>'+
  '</div></article>';
}
function filterFigures(filter){
 const all=filter==='all';
 for(const b of $('figures').querySelectorAll('[data-kin]'))b.setAttribute('aria-pressed',String(filter===b.dataset.kin));
 let n=0;
 for(const card of $('figGallery').children){
  card.hidden=!all&&card.dataset.branch!==filter;
  if(!card.hidden)n++;
 }
 const caption={
  all:'historias de la familia, desde la fundación de Villeta hasta la vida de un médico en Federal.',
  direct:'antepasados de Ignacio según el árbol familiar.',
  side:'hermanos y hermanas de antepasados de Ignacio.'
 };
 $('figCaption').textContent=n+' '+caption[filter];
}
function setFigureURL(slug=''){
 const url=new URL(location.href);
 url.hash='personajes'+(slug?'/'+slug:'');
 if(location.href!==url.href)history.replaceState(null,'',url);
}
function loadFigures(){
 if(!$('figGallery').childElementCount){
  $('figGallery').innerHTML=figures.map(figCard).join('');
  for(const img of $('figGallery').querySelectorAll('img')){
   const fallback=()=>{img.hidden=true;img.closest('figure').querySelector('a').textContent='Ver retrato en Wikimedia ↗'};
   img.addEventListener('error',fallback,{once:true});
   if(img.complete&&!img.naturalWidth)fallback();
  }
 }
 filterFigures('all');
 setFigureURL();
}
function openProfile(id){
 const f=figByPerson.get(id);
 if(!f)return;
 if(modal.open)modal.close();
 view('figures');
 setFigureURL(f.slug);
 const card=$('perfil-'+f.slug);
 card.focus({preventScroll:true});
 card.scrollIntoView({block:matchMedia('(max-width:700px)').matches?'start':'center'});
}
function visitFigures(){
 const match=location.hash.match(/^#personajes(?:\/([a-z0-9-]+))?$/);
 if(!match)return false;
 const found=figures.find(f=>f.slug===match[1]);
 if(found)openProfile(found.id);
 else view('figures');
 return true;
}
function figureRelation(f){
 const path=paths.get(f.hermano||f.id);
 const uncertain=path.filter(pendingLink);
 const lineage=['ignacio',...path.map(link=>link.parent)];
 const line=lineage.map((key,i)=>{
  const link=path[i-1];
  return '<li>'+personRef(key)+(link&&pendingLink(link)?gradeLabel(link.state):'')+'</li>';
 }).join('');
 const side=f.hermano?'<li class="figSibling">'+personRef(f.id)+'<small>Padres en común · '+
  parentsOf(f.id).map(id=>esc(P[id].nombre)).join(' y ')+'</small></li>':'';
 let html='<p>'+esc(f.relacion)+'</p><ol class="figPath">'+line+side+'</ol>';
 if(uncertain.length){
  html+='<p class="figCaveat">'+(uncertain.some(l=>l.child==='rosaF')?
  'Falta una partida de Rosa Falco que identifique a sus padres. El recorrido sigue la filiación del árbol familiar. ':
  '')+(uncertain.some(l=>l.state==='bibliografia')?'Las generaciones marcadas como estudio publicado proceden de bibliografía genealógica.':'')+'</p>';
 }
 if(f.hermano)html+='<div class="section">Documentos sobre los hermanos</div>'+references(f.parentesco);
 html+='<details><summary>Fuentes de cada vínculo directo</summary>'+path.map(proofLine).join('')+'</details>';
 sheet(figName(f),f.hermano?'Rama colateral · Parentesco con Ignacio':'Línea directa · Parentesco con Ignacio',html);
}
async function copyFigure(f){
 const target=new URL(location.protocol==='file:'?'https://nacho9900.github.io/family-tree/':location.href);
 target.hash='personajes/'+f.slug;
 try{
  await navigator.clipboard.writeText(target.href);
  const notice=$('figNotice');
  notice.textContent='Enlace copiado';
  clearTimeout(copyFigure.timer);
  copyFigure.timer=setTimeout(()=>{notice.textContent=''},2300);
 }catch{
  sheet('Compartir esta historia',figName(f),'<input readonly aria-label="Enlace para compartir" value="'+esc(target.href)+'">');
  modal.querySelector('input').select();
 }
}
$('figures').addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 const d=b.dataset;
 if(d.kin){filterFigures(d.kin);setFigureURL()}
 if(d.kinship)figureRelation(figByPerson.get(d.kinship));
 if(d.evidence){
  const f=figByPerson.get(d.evidence);
  sheet(figName(f),'Fuentes de la historia','<p>'+esc(f.detalle)+'</p>'+
   '<div class="figSources">'+f.fuentes.map(k=>'<button class="entry" data-doc="'+k+'"><span>'+esc(docs[k].titulo)+'<small>'+esc(docs[k].lugar)+'</small></span>'+arrow+'</button>').join('')+'</div>'+
   (f.retrato?'<p class="figCredit">Retrato · '+esc(f.retrato.credito)+' · <a href="'+esc(f.retrato.enlace)+'" target="_blank" rel="noopener noreferrer">Wikimedia Commons ↗</a></p>':''));
 }
 if(d.copyFigure)copyFigure(figByPerson.get(d.copyFigure));
});
