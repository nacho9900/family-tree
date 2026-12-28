// Cada sector se divide exclusivamente entre los progenitores registrados.
const fanParents=new Map(F.flatMap(f=>f.hijos.map(k=>[k,f.progenitores])));
const parentsOf=id=>fanParents.get(id)||[];
const viewport=$('viewport');
let fanRoot,fanZoom=1;
// Las equivalencias se dibujan solo en la vista opcional de Sara.
let exploreSara=false,nearbyOnly=false;
const studyParents=id=>parentsOf(exploreSara ? data.equivalenciasEnEstudio[id]||id : id);
const branches={
 sosa:['Sosa','#865688'], ahumada:['Ahumada','#5d6386'], ibor:['Iver','#a05637'],
 falco:['Falco','#a14857'], barrios:['Barrios','#9b7622'], rodriguez:['Rodríguez','#355b8e'],
 spinetti:['Spinetti','#855284'], leiva:['Leiva','#497945'], gallay:['Gallay','#346f80'],
 mangisch:['Mangisch','#585899'], sala:['Sala','#815b34'],
 negro:['Negro','#236d5c'], caino:['Caino','#9d561b'], galvan:['Galvan','#ac506d'],
 zarate:['Zárate','#338693'], garabello:['Garabello','#bb5431'], borgui:['Borgui','#917434'],
 basilio:['Basilio','#c98527'], ravinale:['Ravinale','#396aa1'], ravera:['Ravera','#7250a0']
};
// Los antepasados que cambian de apellido conservan el color de su rama.
const branchStarts={rosaF:'falco',corinaB:'barrios',inesR:'rodriguez',claraS:'spinetti',juanaL:'leiva',carolinaG:'gallay',albertinaM:'mangisch',victorianaS:'sala',fabian:'negro',rosana:'caino',gladys:'galvan',sara:'zarate',
 claudinaS:'sosa',ramonaA:'ahumada',mariaIbor:'ibor',
 juana:'garabello',maria:'borgui',basilio:'basilio',ravinale:'ravinale',ravera:'ravera'};
const familyColors=new Map();
function rememberBranch(id,inherited='negro'){
 if(familyColors.has(id))return;
 const branch=branchStarts[id]||inherited;
 familyColors.set(id,branch);
 parentsOf(id).forEach(k=>rememberBranch(k,branch));
}
rememberBranch('ignacio');
// El último componente del lugar es el país actual. Una residencia o un apellido
// no prueban el lugar de nacimiento. La defunción sólo agrega una segunda bandera.
const flags={Francia:'🇫🇷',Suiza:'🇨🇭',Italia:'🇮🇹',Argentina:'🇦🇷',Paraguay:'🇵🇾',España:'🇪🇸',Irlanda:'🇮🇪'};
function countries(id){
 const events=P[id].eventos||[];
 const country=type=>events.find(e=>e[0]===type)?.[2]?.split(',').pop().trim();
 const birth=country('BIRT'),death=country('DEAT');
 if(!flags[birth])return [];
 const result=[{emoji:flags[birth],note:'Nacimiento en '+birth}];
 if(flags[death] && death!==birth){
  const source=events.find(e=>e[0]==='DEAT')[3];
  const note=source.every(k=>k==='mh')?' (según el árbol familiar, sin acta)':'';
  result.push({emoji:flags[death],note:'Fallecimiento en '+death+note});
 }
 return result;
}
function countryInfo(id){
 const list=countries(id);
 return list.length?'<div class="countryInfo">'+list.map(({emoji,note})=>
  '<span><b aria-hidden="true">'+emoji+'</b> '+esc(note)+'</span>').join('')+'</div>':'';
}
const deg=Math.PI/180;
// Mantener exactos los extremos sobre los ejes y acotar la longitud de las rutas.
const polar=(r,a)=>[r*Math.sin(a*deg),-r*Math.cos(a*deg)].map(n=>Math.round(n*1e6)/1e6);
function arc(r,a,b){
 // Un arco SVG entre dos puntos idénticos desaparece en las familias con un solo progenitor.
 if(Math.abs(b-a)>359.9999)return arc(r,a,(a+b)/2)+' '+arc(r,(a+b)/2,b);
 return `A${r},${r} 0 ${Math.abs(b-a)>180?1:0} ${a<b?1:0} ${polar(r,b)}`;
}
function familyNode(id,depth=0){
 const branch=exploreSara?'zarate':familyColors.get(id)||'negro';
 const parents=nearbyOnly&&depth===4?[]:studyParents(id).map(k=>familyNode(k,depth+1));
 const farthest=Math.max(depth,...parents.map(p=>p.farthest));
 return {id,branch,depth,parents,farthest};
}
const fanContext=document.createElement('canvas').getContext('2d');
const fanWidths=new Map();
function textWidth(text,size,date=false){
 const font=size+(date?'px sans-serif':'px Georgia'), key=font+'|'+text;
 if(!fanWidths.has(key)){
  fanContext.font=font;
  fanWidths.set(key,fanContext.measureText(text).width);
 }
 return fanWidths.get(key);
}
let artwork;
function drawFan(){
 const tree=familyNode(fanRoot), levels=tree.farthest;
 const core=98, step=levels>5?67:levels>3?94:119;
 const radius=d=>core+d*step;
 const used=new Map(),sectors=[],rings=[];
 // Cada extremo necesita espacio para leer al menos dos renglones.
 function measure(node){
  const minimum=(node.depth<=3?81:112)/((radius(node.depth)-step/2)*deg);
  node.width=Math.max(minimum,node.parents.reduce((total,p)=>total+measure(p),0));
  return node.width;
 }
 measure(tree);
 // El círculo exterior suele estar incompleto. Encuadrar sólo los sectores reales.
 const curves=[],outline=[];
 let minX=-core,maxX=core,minY=-core,maxY=core;
 function include(r,a){
  const [x,y]=polar(r,a);
  outline.push([x,y]);
  minX=Math.min(minX,x);maxX=Math.max(maxX,x);
  minY=Math.min(minY,y);maxY=Math.max(maxY,y);
 }
 function label(txt,r,a,b,size,direction,date=false){
  const flip=direction<0;
  const key='curve'+curves.length;
  const available=Math.max(8,((b-a)*deg*(r-size*.34)-11)*.93);
  const font=Math.min(size,size*available/textWidth(txt,size,date));
  const base=r+(flip?1:-1)*font*.33;
  const from=flip?b:a,to=flip?a:b;
  curves.push(`<path id="${key}" d="M${polar(base,from)} ${arc(base,from,to)}"/>`);
  return `<text font-size="${font}" class="${date?'date':'name'}"><textPath href="#${key}" startOffset="50%">${esc(txt)}</textPath></text>`;
 }
 function flagText(emoji,x,y,size,rotation=0){
  return `<text class="flag" aria-hidden="true" transform="translate(${x} ${y}) rotate(${rotation})" y="${size*.34}" font-size="${size}">${emoji}</text>`;
 }
 function group(id,body,color,mark=''){
  const title=esc([P[id].nombre,P[id].fecha,...countries(id).map(c=>c.note),...(mark?[mark]:[])].join(' · '));
  return `<g role="button" tabindex="0" data-person="${id}" aria-label="${title}" fill="${color}"><title>${title}</title>${body}</g>`;
 }
 function layout(node,a,b,child){
  const {id,depth,parents,branch}=node;
  if(depth){
   if(!used.has(branch))used.set(branch,[]);
   used.get(branch).push(id);
   const inner=radius(depth-1),outer=radius(depth),mid=(inner+outer)/2;
   (rings[depth]??=[]).push({a,b,id});
   include(outer,a);include(outer,b);
   for(let angle=Math.ceil(a/90)*90;angle<b;angle+=90)include(outer,angle);
   for(let angle=a+2;angle<b;angle+=2)include(outer,angle);
   const path=`M${polar(inner,a)} L${polar(outer,a)} ${arc(outer,a,b)} L${polar(inner,b)} ${arc(inner,b,a)}Z`;
   const tint=depth===1?100:Math.max(28,81-depth*6.5);
   const color=branches[branch][1];
   const link=proof.get(child+'>'+id);
   const mark=exploreSara&&P[id].estudio?'En estudio':link&&pendingLink(link)?grades[link.state]:'';
   const rim=outer-6;
   const stripes=mark?`<path class="pending" d="M${polar(rim,a)} ${arc(rim,a,b)}" stroke="url(#uncertain)" stroke-width="8" fill="none" pointer-events="none"/>`:'';
   const shape=`<path class="sector" d="${path}" fill="color-mix(in srgb, ${color} ${tint}%, #fffdf4)"/>`;
   const p=P[id],space=(b-a)*mid*deg;
   const badges=countries(id),stacked=space<112&&badges.length>0;
   const flagSize=stacked?Math.min(17,(space-8)/(badges.length*1.2)):space<125?17:space<156?21:26;
   const stride=flagSize*1.15,reserved=stacked||!badges.length?0:badges.length*stride+6;
   const free=space-reserved;
   let name=free<238||p.nombre.length*10>free-26?p.breve||p.nombre:p.nombre;
   if(free<125 && name.split(' ').length>2)name=name.split(' ')[0]+' '+name.split(' ').at(-1);
   const dateText=exploreSara&&p.estudio?'En estudio':p.por_verificar?'Por verificar':/\d/.test(p.fecha)?p.fecha.replace(' · en revisión',' (en revisión)').replace('antes del 13 dic','< 13 dic'):'';
   // Las fechas dudosas se muestran completas o se reservan para la ficha.
   const year=stacked||dateText.length*5.5>free-10?'':dateText;
   const direction=Math.cos((a+b)/2*deg)<0?-1:1;
   const split=free<184 && name.includes(' ') && name.length*10>free-15;
   const words=name.replace('Giovanni Battista','Giovanni B.').split(' ');
   const last=words.pop(),first=words.join(' '),offset=year?20:11;
   const size=depth<5?27:24;
   // Cada bandera sigue la tangente del arco en su posición y el sentido de lectura del nombre.
   const nameWidth=Math.max(...(split?[first,last]:[name]).map(t=>textWidth(t,split?22:size)));
   const block=Math.min(free-10,Math.max(nameWidth,textWidth(year,split?15:17,true))+9);
   const stepAngle=direction/(mid*deg);
   const startAngle=(a+b)/2-stepAngle*(block+reserved)/2;
   const icons=badges.map(({emoji},i)=>{
    const pos=stacked?mid+direction*20:mid;
    const angle=stacked?(a+b)/2+direction*stride*(i-(badges.length-1)/2)/(pos*deg):startAngle+stepAngle*stride*(i+.5);
    const [x,y]=polar(pos,angle);
    return flagText(emoji,x,y,flagSize,angle+(direction<0?180:0));
   }).join('');
   const left=direction>0?a+stepAngle*reserved:a;
   const right=direction<0?b+stepAngle*reserved:b;
   let lines;
   if(stacked){
    lines=split?label(first,mid,left,right,18,direction)+label(last,mid-direction*19,left,right,18,direction)
               :label(name,mid-direction*9,left,right,21,direction);
   }else if(split){
    lines=label(first,mid+direction*offset,left,right,22,direction)
         +label(last,mid+direction*(offset-22),left,right,22,direction)
         +(year?label(year,mid-direction*21,left,right,15,direction,true):'');
   }else{
    lines=label(name,mid+direction*(year?10:0),left,right,size,direction)
         +(year?label(year,mid-direction*16,left,right,17,direction,true):'');
   }
   sectors.push(group(id,shape+stripes+icons+lines,depth===1?'#fffef7':'#142d2b',mark));
  }
  let start=a;
  const total=parents.reduce((s,p)=>s+p.width,0);
  for(const parent of parents){
   const end=start+(b-a)*parent.width/total;
   layout(parent,start,end,id);
   start=end;
  }
 }
 layout(tree,-180,180);
 const root=P[fanRoot],parts=root.nombre.split(' ');
 const last=parts.splice(fanRoot==='ignacio'?-2:-1).join(' ');
 const first=parts.join(' ');
 const central=(str,y,size)=>{
  const maxWidth=y>35?122:161;
  return `<text y="${y}" font-size="${Math.min(size,size*maxWidth/textWidth(str,size))}">${esc(str)}</text>`;
 };
 const rootBadges=countries(fanRoot);
 const ornament=rootBadges.length
  ?rootBadges.map(({emoji},i)=>flagText(emoji,(i-(rootBadges.length-1)/2)*36,-50,30)).join('')
  :'<path class="ornament" d="M-26 -48H-8M8 -48H26M0 -52l4 4-4 4-4-4Z" stroke="#eee0ae" fill="#eee0ae"/>';
 const center=group(fanRoot,`<circle class="sector" r="${core-1}" fill="#173f35"/>
  <circle class="ornament" r="${core-9}" stroke="#d4c695" stroke-width="1.3" fill="none"/>
  ${ornament}
  ${first?central(first,-11,25)+central(last,18,27):central(last,8,27)}${central(root.estudio?'En estudio':fanRoot==='sara'?'1915 · probable':root.fecha,47,18)}`,'#fffdf4');
 artwork={width:maxX-minX+16,height:maxY-minY+16,core,step,rings,x:(minX+maxX)/2,y:(minY+maxY)/2,
  outline:outline.map(([x,y])=>[x-(minX+maxX)/2,y-(minY+maxY)/2])};
 chart.setAttribute('viewBox',`${minX-8} ${minY-8} ${artwork.width} ${artwork.height}`);
 chart.setAttribute('aria-label','Antepasados de '+root.nombre);
 chart.innerHTML='<defs><pattern id="uncertain" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M3 0V13" stroke="#fffef7" stroke-opacity=".28" stroke-width="4"/></pattern>'+curves.join('')+'</defs>'+sectors.join('')+center;
 $('fanTitle').querySelector('h1').textContent=fanRoot==='ignacio'?'Familia Negro Caino':root.nombre;
 $('count').textContent=(root.estudio?'En estudio · ':'')+(levels?`${levels+1} generaciones · ${sectors.length+1} personas`:'Sin padres registrados');
 $('generations').hidden=fanRoot!=='ignacio';
 $('studyNotice').hidden=!exploreSara;
 $('rootShortcuts').hidden=fanRoot!=='ignacio';
 $('generations').textContent=nearbyOnly?'Ver todas las generaciones':'Ver 5 generaciones';
 const legend=$('legend');
 legend.replaceChildren();
 for(const [key,ids] of used){
  const [label,color]=branches[key],btn=document.createElement('button');
  btn.style.setProperty('--color',color);
  btn.textContent=label;
  btn.setAttribute('aria-label','Ver rama '+label);
  btn.onclick=()=>sheet('Rama '+label,exploreSara?'Familias en estudio':'Antepasados de '+root.nombre,ids.map(entry).join(''));
  legend.append(btn);
 }
 $('home').hidden=fanRoot==='ignacio';
 invalidateMotion();
}
function selectSector(id){
 finishMotion();
 chart.querySelectorAll('[aria-pressed=true]').forEach(g=>g.setAttribute('aria-pressed','false'));
 if(id)chart.querySelectorAll('[data-person="'+id+'"]').forEach(g=>g.setAttribute('aria-pressed','true'));
 copySelection();
}
function chooseRoot(){
 const normalize=text=>text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const options=Object.keys(P)
  .map(id=>({id,rank:(P[id].estudio?2:0)+(parentsOf(id).length?0:1),text:normalize(personNames(id)+' '+(P[id].apellido||''))}))
  .sort((a,b)=>a.rank-b.rank);
 sheet('Cambiar centro','Abanico familiar',
  '<div class="centerSearch"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'+
  '<input type="search" id="centerQuery" aria-label="Buscar por nombre, apellido o año" placeholder="Nombre, apellido o año" aria-controls="centerResults" autocomplete="off" spellcheck="false" autofocus></div>'+
  '<div id="centerCount" role="status" aria-atomic="true"></div><div id="centerResults" role="group" aria-label="Personas para centrar"></div>');
 const input=$('centerQuery'),results=$('centerResults'),status=$('centerCount');
 function filter(){
  const terms=normalize(input.value).split(' ');
  const matches=options.filter(({text})=>terms.every(term=>text.includes(term)));
  status.textContent=matches.length===1?'1 persona · Enter para centrar':matches.length?matches.length+' personas':'No se encontraron personas. Probá con otro nombre o apellido.';
  results.innerHTML=matches.map(({id})=>personRow(id,true)).join('');
  results.scrollTop=0;
 }
 input.oninput=filter;
 input.onkeydown=e=>{
  if(e.isComposing||!['Enter','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='Enter'&&results.childElementCount===1)results.firstElementChild.click();
  else results.firstElementChild?.focus();
 };
 results.onkeydown=e=>{
  if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
  e.preventDefault();
  const next=e.key==='ArrowUp'?e.target.previousElementSibling||input:e.target.nextElementSibling;
  next?.focus();
 };
 filter();
 input.focus({preventScroll:true});
}
// El encuadre y las medidas de los controles sólo cambian al redimensionar o cambiar de raíz.
// Las coordenadas de los gestos se expresan en píxeles respecto del centro del encuadre.
const treeView=$('tree'),surface=$('fanSurface'),zoomValue=$('zoomValue');
const zoomLimit=7;
const clamp=(n,limit)=>Math.max(-limit,Math.min(limit,n));
let offsetX=0,offsetY=0,frameId=0,restTimer=0,gesture=null,displayZoom=0;
let frame={width:0,height:0,cx:0,cy:0},origin=null;

// El SVG conserva la tipografía, los botones accesibles y la impresión.
// Durante el gesto, el compositor mueve una textura ya dibujada. No se
// repintan ni el SVG ni los píxeles del canvas en cada evento de entrada.
const motion=document.createElement('div'),bitmap=document.createElement('canvas');
const accent=document.createElementNS(chart.namespaceURI,'svg');
const selected=document.createElementNS(chart.namespaceURI,'g');
motion.id='fanMotion';
motion.setAttribute('aria-hidden','true');
motion.append(bitmap,accent);
viewport.append(motion);
let textureReady=false,revision=0,building=false,preview=false;
bitmap.addEventListener('contextlost',()=>{
 revision++;textureReady=false;building=false;
 positionLayers();
});
bitmap.addEventListener('contextrestored',prepareMotion);
function invalidateMotion(){
 revision++;building=false;textureReady=false;
 finishMotion();
 accent.replaceChildren(selected);
 bitmap.width=bitmap.height=1;
 accent.setAttribute('viewBox',chart.getAttribute('viewBox'));
 copySelection();
}
function copySelection(){
 const paths=chart.querySelectorAll('[aria-pressed=true] .sector');
 selected.replaceChildren(...Array.from(paths,path=>path.cloneNode(false)));
}
// Una regla :hover sobre los sectores obliga al navegador a volver a
// dibujar el SVG completo. Sólo el contorno cambia al pasar de persona.
function outlineEvent(event,kind){
 accent.querySelector('.'+kind)?.remove();
 if(event.type.endsWith('out')||(kind==='hover'&&restTimer))return;
 const group=event.target.closest('g[data-person]');
 if(!group||(kind==='focus'&&!group.matches(':focus-visible')))return;
 const border=group.querySelector('.sector').cloneNode(false);
 border.classList.add(kind);
 if(kind==='focus')accent.append(border);
 else accent.prepend(border);
}
for(const event of ['pointerover','pointerout','focusin','focusout']){
 viewport.addEventListener(event,e=>outlineEvent(e,event.startsWith('pointer')?'hover':'focus'));
}
function prepareMotion(){
 if(textureReady||building||treeView.hidden)return;
 const token=revision;
 building=true;
 async function build(){
  if(token!==revision)return;
  let src;
  try{
   if(treeView.hidden||restTimer)return;
   const longest=Math.max(artwork.width,artwork.height);
   // Acotar el coste en pantallas de alta densidad y árboles pequeños.
   const pixels=Math.min(3584,Math.ceil(Math.max(frame.width,frame.height)*Math.min(devicePixelRatio,2)*3));
   const ratio=Math.min(pixels/longest,Math.sqrt(12000000/(artwork.width*artwork.height)));
   const width=Math.round(artwork.width*ratio),height=Math.round(artwork.height*ratio);
   const copy=chart.cloneNode(true);
   copy.querySelectorAll('[aria-pressed=true]').forEach(g=>g.removeAttribute('aria-pressed'));
   copy.setAttribute('width',width);copy.setAttribute('height',height);
   const style=document.createElementNS(chart.namespaceURI,'style');
   style.textContent='svg{font:15px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;--paper:#f7f5ed;--serif:Georgia,"Times New Roman",serif}'+
    [...document.querySelector('style').sheet.cssRules].filter(r=>r.selectorText?.startsWith('#chart ')).map(r=>r.cssText).join('');
   copy.prepend(style);
   src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml'}));
   const img=new Image();
   img.src=src;
   await img.decode();
   if(token!==revision||treeView.hidden)return;
   bitmap.width=width;bitmap.height=height;
   bitmap.getContext('2d').drawImage(img,0,0,width,height);
   textureReady=true;
   if(!frameId)positionLayers();
  }catch{
   // Si falla la copia local, el mismo control de cámara funciona sobre SVG.
   if(token===revision)bitmap.width=bitmap.height=1;
  }finally{
   if(src)URL.revokeObjectURL(src);
   if(token===revision)building=false;
  }
 }
 if(window.requestIdleCallback)requestIdleCallback(build,{timeout:350});
 else setTimeout(build,48);
}
function positionFan(layer){
 layer.style.transform='translate3d('+offsetX+'px,'+offsetY+'px,0) scale('+fanZoom+')';
}
function positionLayers(){
 // Con píxeles suficientes se puede conservar el canvas al soltar. Para
 // niveles de detalle superiores, volver al vector a la resolución nativa.
 const cached=textureReady&&(!!restTimer||frame.width*fanZoom*devicePixelRatio<=bitmap.width);
 if(preview!==cached){
  preview=cached;
  viewport.classList.toggle('fanCached',preview);
 }
 positionFan(motion);
 // El SVG también resuelve el foco y los títulos cuando el puntero está quieto.
 if(!preview||!restTimer)positionFan(surface);
}
function finishMotion(){
 clearTimeout(restTimer);
 restTimer=0;
 viewport.classList.remove('moving');
 positionLayers();
}
function localPoint(e){
 origin??=viewport.getBoundingClientRect();
 return {x:e.clientX-origin.left-frame.cx,y:e.clientY-origin.top-frame.cy};
}
// En escritorio el borde del abanico puede entrar entre los botones. Ajustamos
// la escala sólo si algún sector alcanzaría una de las cuatro esquinas ocupadas.
function fitCorners(scale,w,h,header,footer){
 const corners=[header,footer].map(row=>({
  left:w/2-row.offsetLeft-row.firstElementChild.offsetWidth-14,
  right:w/2-row.offsetLeft-row.lastElementChild.offsetWidth-10,
  vertical:h/2-(row===header?row.offsetTop+row.offsetHeight:h-row.offsetTop)-10
 }));
 for(const [x,y] of artwork.outline){
  const c=corners[y<0?0:1];
  const width=x<0?c.left:c.right;
  if(Math.abs(x)*scale>width&&Math.abs(y)*scale>c.vertical){
   scale=Math.min(scale,Math.max(width/Math.abs(x),c.vertical/Math.abs(y)));
  }
 }
 return scale;
}
function sizeFan(reset=false){
 if(!artwork||treeView.hidden)return;
 origin=null;
 const w=viewport.clientWidth,h=viewport.clientHeight;
 if(!w||!h)return;
 const header=$('fanHeader'),footer=$('fanBottom'),notices=$('fanNotices');
 const headEdge=header.offsetTop+header.offsetHeight+10;
 const left=header.offsetLeft;
 const hasNote=exploreSara;
 const narrow=!artwork.rings.length||w<760||w<h*1.18||h<300;
 const sideNote=hasNote&&!narrow&&w-h>=450;
 const noteW=sideNote?Math.min(276,(w-h)/2-left-8):w-2*left;
 notices.style.setProperty('--noticeW',noteW+'px');
 notices.style.setProperty('--noticeY',headEdge+'px');
 const pad=Math.min(14,Math.max(6,Math.min(w,h)*.015));
 const top=hasNote&&!sideNote?headEdge+notices.offsetHeight+8:narrow?headEdge:pad;
 const bottom=narrow?h-footer.offsetTop+10:pad;
 let scale=Math.min((w-2*pad)/artwork.width,Math.max(64,h-top-bottom)/artwork.height);
 if(!artwork.rings.length)scale=Math.min(scale,1.45);
 if(!narrow&&top===pad)scale=fitCorners(scale,w,h,header,footer);
 const width=artwork.width*scale,height=artwork.height*scale;
 const cx=w/2,cy=top+(h-top-bottom)/2;
 const ratio=frame.width?width/frame.width:1;
 frame={width,height,cx,cy,w,h};
 for(const layer of [surface,motion]){
  layer.style.width=width+'px';layer.style.height=height+'px';
  layer.style.left=(cx-width/2)+'px';layer.style.top=(cy-height/2)+'px';
 }
 if(reset){fanZoom=1;offsetX=0;offsetY=0}
 else{
  offsetX=clamp(offsetX*ratio,panLimit(width*fanZoom,w));
  offsetY=clamp(offsetY*ratio,panLimit(height*fanZoom,h));
 }
 if(frameId)cancelAnimationFrame(frameId);
 paintFan();
 prepareMotion();
}
function paintFan(){
 frameId=0;
 positionLayers();
 const displaced=fanZoom>1||offsetX!==0||offsetY!==0;
 if(displaced!==awayFromHome){
  awayFromHome=displaced;
  viewport.classList.toggle('zoomed',displaced);
 }
 if(displayZoom===fanZoom)return;
 if(!displayZoom||((displayZoom<=1)!==(fanZoom<=1)))$('smaller').disabled=fanZoom<=1;
 if(!displayZoom||((displayZoom>=zoomLimit)!==(fanZoom>=zoomLimit)))$('bigger').disabled=fanZoom>=zoomLimit;
 const pct=Math.round(100*fanZoom)+'%';
 if(zoomValue.textContent!==pct)zoomValue.textContent=pct;
 displayZoom=fanZoom;
}
let lastMove=0,awayFromHome=false;
function restFan(){
 const wait=150-(performance.now()-lastMove);
 if(wait>0){restTimer=setTimeout(restFan,wait);return}
 // Una pausa con el botón apretado sigue siendo parte del mismo arrastre.
 if(pointers.size||gesture)return;
 finishMotion();
 prepareMotion();
}
function releaseFan(){
 if(!restTimer||pointers.size||gesture)return;
 clearTimeout(restTimer);
 restFan();
}
// Permite desplazar incluso al 100 % y mantiene una parte del dibujo a la vista.
function panLimit(size,available){
 return size/2-Math.min(size,available)*.1;
}
function moveFan(x,y,zoom=fanZoom){
 x=clamp(x,panLimit(frame.width*zoom,frame.w));
 y=clamp(y,panLimit(frame.height*zoom,frame.h));
 if(fanZoom===zoom&&offsetX===x&&offsetY===y)return;
 offsetX=x;offsetY=y;fanZoom=zoom;
 lastMove=performance.now();
 if(!restTimer){
  viewport.classList.add('moving');
  restTimer=setTimeout(restFan,155);
 }
 if(!frameId)frameId=requestAnimationFrame(paintFan);
}
function fitFan(){wheelMode='';moveFan(0,0,1)}
function zoomFan(value,point={x:0,y:0},to=point){
 const zoom=Math.min(zoomLimit,Math.max(1,value)),ratio=zoom/fanZoom;
 moveFan(to.x-(point.x-offsetX)*ratio,to.y-(point.y-offsetY)*ratio,zoom);
}
const fanResize=new ResizeObserver(()=>sizeFan());
fanResize.observe(viewport);
fanResize.observe($('fanHeader'));
window.addEventListener('scroll',()=>{origin=null},{passive:true});
// El navegador entrega tanto la rueda como el deslizamiento de dos dedos
// mediante WheelEvent. Decidir una sola vez por gesto, incluida su inercia.
const wheelZoom=$('wheelZoom');
const wheelPreference='abanico.zoomConRueda';
let wheelMode='',wheelTime=-Infinity;
try{
 const stored=localStorage.getItem(wheelPreference);
 if(stored==='on'||stored==='off')wheelZoom.value=stored;
}catch{}
wheelZoom.onchange=()=>{
 wheelMode='';
 try{localStorage.setItem(wheelPreference,wheelZoom.value)}catch{}
};
function wheelAction(event){
 if(event.ctrlKey||event.metaKey){wheelMode='';return 'pinch'}
 if(event.shiftKey){wheelMode='';return 'pan'}
 const now=performance.now();
 if(!wheelMode||now-wheelTime>160){
  const notch=event.deltaMode!==0||Math.abs(event.deltaY)>=40||Math.abs(event.wheelDeltaY)===120;
  const zoom=wheelZoom.value==='on'||(wheelZoom.value==='auto'&&notch);
  wheelMode=zoom&&!event.deltaX?'zoom':'pan';
 }
 wheelTime=now;
 return wheelMode;
}
viewport.addEventListener('wheel',event=>{
 event.preventDefault();
 if(gesture||(!event.deltaX&&!event.deltaY))return;
 const unit=event.deltaMode===1?16:event.deltaMode===2?frame.h:1;
 const mode=wheelAction(event);
 if(mode==='pan'){
  const horizontal=event.shiftKey&&!event.deltaX;
  const dx=horizontal?event.deltaY:event.deltaX,dy=horizontal?0:event.deltaY;
  moveFan(offsetX-dx*unit,offsetY-dy*unit);
 }else{
  const dy=event.deltaY*unit;
  const step=mode==='pinch'?-dy*.012:clamp(-dy*.002,.22);
  zoomFan(fanZoom*Math.exp(step),localPoint(event));
 }
},{passive:false});

// Safari entrega una escala acumulada. No aplicar también el gesto de los punteros.
viewport.addEventListener('gesturestart',e=>{
 e.preventDefault();
 gesture={zoom:fanZoom,anchor:localPoint(e),x:offsetX,y:offsetY};
},{passive:false});
viewport.addEventListener('gesturechange',e=>{
 e.preventDefault();
 if(!gesture||!(e.scale>0))return;
 const {zoom,anchor,x,y}=gesture;
 const target=Math.min(zoomLimit,Math.max(1,zoom*e.scale));
 moveFan(anchor.x-(anchor.x-x)*target/zoom,anchor.y-(anchor.y-y)*target/zoom,target);
},{passive:false});
viewport.addEventListener('gestureend',e=>{e.preventDefault();gesture=null;releaseFan()},{passive:false});

const pointers=new Map();
let dragged=false;
function pinch(){
 const [a,b]=pointers.values();
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(b.x-a.x,b.y-a.y)};
}
viewport.addEventListener('pointerdown',e=>{
 if(e.button!==0||pointers.size>=2)return;
 if(!pointers.size){dragged=false;wheelMode=''}
 // Capturar desde el inicio, aunque el cursor cruce el borde o un control.
 viewport.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,localPoint(e));
 if(pointers.size===2)dragged=true;
});
viewport.addEventListener('pointermove',e=>{
 const old=pointers.get(e.pointerId);
 if(!old)return;
 if(!e.buttons&&e.pointerType==='mouse'){endPointer(e);return}
 const pos=localPoint(e);
 if(pointers.size===2){
  const from=pinch();
  pointers.set(e.pointerId,pos);
  const to=pinch();
  if(!gesture&&from.distance>1)zoomFan(fanZoom*to.distance/from.distance,from,to);
  return;
 }
 const dx=pos.x-old.x,dy=pos.y-old.y;
 if(gesture||(!dragged&&Math.hypot(dx,dy)<4))return;
 dragged=true;
 pointers.set(e.pointerId,pos);
 moveFan(offsetX+dx,offsetY+dy);
});
function endPointer(e){
 if(e.type==='lostpointercapture'&&e.target!==viewport)return;
 if(pointers.delete(e.pointerId))releaseFan();
}
for(const event of ['pointerup','pointercancel','lostpointercapture']){
 viewport.addEventListener(event,endPointer);
}
// Algunos motores consideran también el hueco interior del arco al pulsar
// exactamente sobre un eje. Resolver el clic con los mismos límites del dibujo.
function personAt(e){
 const p=localPoint(e);
 const unit=artwork.width/(frame.width*fanZoom);
 const x=artwork.x+(p.x-offsetX)*unit,y=artwork.y+(p.y-offsetY)*unit;
 const depth=Math.ceil((Math.hypot(x,y)-artwork.core)/artwork.step);
 if(depth<=0)return fanRoot;
 const angle=Math.atan2(x,-y)/deg;
 return artwork.rings[depth]?.find(s=>angle>=s.a&&angle<=s.b)?.id;
}
viewport.addEventListener('click',e=>{
 if(dragged&&e.detail){e.preventDefault();e.stopPropagation();return}
 if(!e.detail)return; // Los lectores de pantalla activan el botón SVG directamente.
 e.stopPropagation();
 const id=personAt(e);
 if(!id){closePerson();return}
 const rect=origin;
 const covered=e.clientX>rect.right-Math.min(rect.width*(rect.width<=960 ? .47 : .39),396)-36;
 $('panel').classList.toggle('onLeft',covered);
 $('panel').classList.toggle('onTop',e.clientY>rect.top+rect.height*.54&&rect.width<=700);
 person(id);
});
window.addEventListener('blur',()=>{gesture=null;pointers.clear();releaseFan()});
viewport.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const step=e.shiftKey?120:48;
 const arrows={ArrowRight:[-step,0],ArrowLeft:[step,0],ArrowDown:[0,-step],ArrowUp:[0,step]};
 if(e.key==='+'||e.key==='=')zoomFan(fanZoom+.5);
 else if(e.key==='-')zoomFan(fanZoom-.5);
 else if(e.key==='0')fitFan();
 else if(arrows[e.key])moveFan(offsetX+arrows[e.key][0],offsetY+arrows[e.key][1]);
 else return;
 e.preventDefault();
});
function showFan(id,studySara=false){
 wheelMode='';
 nearbyOnly=false;
 exploreSara=studySara&&id==='sara';
 fanRoot=id;
 rememberBranch(id,P[id].estudio?(['carlota','ulapes','mayo12'].includes(P[id].estudio)?'zarate':'garabello'):'negro');
 if(modal.open)modal.close();
 if(treeView.hidden)view('tree');
 closePerson();closeFanMenu();
 drawFan();sizeFan(true);
}
$('studyLink').innerHTML=saraLink+branchLink;
$('back').innerHTML=closeIcon;
$('generations').onclick=()=>{
 nearbyOnly=!nearbyOnly;
 closePerson();
 drawFan();sizeFan(true);
};
$('markPending').onchange=e=>{
 chart.classList.toggle('clean',!e.target.checked);
 invalidateMotion();prepareMotion();
};
$('smaller').onclick=()=>zoomFan(fanZoom-.5);
$('bigger').onclick=()=>zoomFan(fanZoom+.5);
$('fit').onclick=fitFan;
chart.addEventListener('keydown',e=>{
 const target=e.target.closest('[data-person]');
 if(target&&(e.key==='Enter'||e.key===' ')){
  e.preventDefault();person(target.dataset.person);
 }
});

let openFanButton=null;
function closeFanMenu(restore=false){
 if(!openFanButton)return;
 const button=openFanButton;
 openFanButton=null;
 button.setAttribute('aria-expanded','false');
 $(button.getAttribute('aria-controls')).hidden=true;
 if(restore)button.focus({preventScroll:true});
}
for(const id of ['fanBranches','fanOptions']){
 const button=$(id);
 button.onclick=()=>{
  const opening=openFanButton!==button;
  closeFanMenu();
  if(!opening)return;
  openFanButton=button;
  button.setAttribute('aria-expanded','true');
  const menu=$(button.getAttribute('aria-controls'));
  menu.hidden=false;menu.scrollTop=0;
  menu.querySelector('input,#rootShortcuts:not([hidden]) button,#legend button')?.focus({preventScroll:true});
 };
}
document.addEventListener('click',e=>{
 if(!openFanButton||openFanButton.contains(e.target))return;
 const menu=$(openFanButton.getAttribute('aria-controls'));
 if(!menu.contains(e.target)||e.target.closest('button'))closeFanMenu();
},true);
function expandFan(value){
 treeView.classList.toggle('expanded',value);
 document.querySelector('header').inert=value;
 const button=$('fanExpand');
 button.setAttribute('aria-pressed',String(value));
 button.querySelector('path').setAttribute('d',value?'M2 7h5V2m6 0v5h5m0 6h-5v5m-6 0v-5H2':'M2 7V2h5m6 0h5v5m0 6v5h-5m-6 0H2v-5');
 button.title=value?'Salir de pantalla completa':'Pantalla completa';
 button.setAttribute('aria-label',button.title);
 $('fanSearch').hidden=!value;
}
$('fanExpand').onclick=()=>expandFan(!treeView.classList.contains('expanded'));
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||modal.open||treeView.hidden)return;
 if(openFanButton)closeFanMenu(true);
 else if(!$('panel').hidden)closePerson(true);
 else if(treeView.classList.contains('expanded'))expandFan(false);
});
function arrangeShortcuts(){
 const mobile=compactFan.matches;
 const parent=mobile?$('fanBranchMenu'):$('fanBranches').parentElement;
 parent.insertBefore($('rootShortcuts'),mobile?parent.firstElementChild:$('home'));
}
const compactFan=matchMedia('(max-width:510px)');
compactFan.addEventListener('change',arrangeShortcuts);
arrangeShortcuts();
