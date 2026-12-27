// Cada sector se divide exclusivamente entre los progenitores registrados.
const fanParents=new Map(F.flatMap(f=>f.hijos.map(k=>[k,f.progenitores])));
const parentsOf=id=>fanParents.get(id)||[];
const viewport=$('viewport');
let fanRoot,fanZoom=1;
let nearbyOnly=false,exploreStudy=false;
const studyParents=id=>parentsOf(exploreStudy ? data.equivalenciasEnEstudio?.[id]||id : id);

// Cada progenitor inicia una rama. Al subir se conserva el color por la
// primera línea y se separan las demás en las primeras cuatro generaciones.
// Con ramas[id] = {nombre, color} se puede iniciar una rama a cualquier altura.
const fanPalette=['#236d5c','#9d561b','#984665','#355b8e','#75508c','#497345','#a14840',
 '#346f80','#785a36','#585899','#785071','#497068','#825232','#316d91','#81514d','#596536'];
const branches=new Map(),familyColors=new Map();
function familyName(id){
 const p=P[id];
 return p.apellido || p.nombre.trim().split(/\s+/).at(-1);
}
function startBranch(id){
 if(branches.has(id))return;
 const opt=data.ramas?.[id];
 const color=/^#[a-f\d]{6}$/i.test(opt?.color)?opt.color:fanPalette[branches.size%fanPalette.length];
 branches.set(id,[opt?.nombre||familyName(id),color]);
}
function rememberBranch(id){
 const queue=[{id,depth:0,branch:id}];
 for(let i=0;i<queue.length;i++){
  const item=queue[i];
  if(familyColors.has(item.id))continue;
  const branch=data.ramas?.[item.id]?item.id:item.branch;
  startBranch(branch);
  familyColors.set(item.id,branch);
  parentsOf(item.id).forEach((parent,index)=>{
   const split=index>0&&item.depth<3;
   queue.push({id:parent,depth:item.depth+1,branch:split?parent:branch});
  });
 }
}
parentsOf(data.raiz).forEach(startBranch);
parentsOf(data.raiz).forEach(id=>rememberBranch(id));

// Sólo cuentan los países explícitos al final del lugar del evento.
// El diccionario banderas admite nuevos países y grafías locales.
const flags=new Map(Object.entries({
 Argentina:'🇦🇷',Bolivia:'🇧🇴',Brasil:'🇧🇷',Canadá:'🇨🇦',Chile:'🇨🇱',Colombia:'🇨🇴',Cuba:'🇨🇺',
 Ecuador:'🇪🇨','Estados Unidos':'🇺🇸',México:'🇲🇽',Paraguay:'🇵🇾',Perú:'🇵🇪',Uruguay:'🇺🇾',Venezuela:'🇻🇪',
 Alemania:'🇩🇪',Austria:'🇦🇹',Bélgica:'🇧🇪',España:'🇪🇸',Francia:'🇫🇷',Italia:'🇮🇹',Irlanda:'🇮🇪',
 'Países Bajos':'🇳🇱',Polonia:'🇵🇱',Portugal:'🇵🇹','Reino Unido':'🇬🇧',Suiza:'🇨🇭',
 ...data.banderas
}));
function countries(id){
 const events=P[id].eventos||[];
 const country=type=>events.find(e=>e[0]===type)?.[2]?.split(',').pop().trim();
 const birth=country('BIRT'),death=country('DEAT');
 if(!flags.get(birth))return [];
 const result=[{emoji:flags.get(birth),note:'Nacimiento en '+birth}];
 if(flags.get(death)&&death!==birth){
  result.push({emoji:flags.get(death),note:'Fallecimiento en '+death});
 }
 return result;
}
function countryInfo(id){
 const list=countries(id);
 return list.length?'<div class="countryInfo">'+list.map(({emoji,note})=>
  '<span><b aria-hidden="true">'+esc(emoji)+'</b> '+esc(note)+'</span>').join('')+'</div>':'';
}
const deg=Math.PI/180;
// Mantener exactos los extremos sobre los ejes y acotar la longitud de las rutas.
const polar=(r,a)=>[r*Math.sin(a*deg),-r*Math.cos(a*deg)].map(n=>Math.round(n*1e6)/1e6);
function arc(r,a,b){
 // Un arco SVG entre dos puntos idénticos desaparece en las familias con un solo progenitor.
 if(Math.abs(b-a)>359.9999)return arc(r,a,(a+b)/2)+' '+arc(r,(a+b)/2,b);
 return `A${r},${r} 0 ${Math.abs(b-a)>180?1:0} ${a<b?1:0} ${polar(r,b)}`;
}
function familyNode(id,depth=0,path=new Set()){
 const branch=familyColors.get(id);
 path.add(id);
 const parents=nearbyOnly&&depth===4?[]:studyParents(id).filter(k=>!path.has(k)).map(k=>{
  if(!familyColors.has(k))rememberBranch(k);
  return familyNode(k,depth+1,path);
 });
 path.delete(id);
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
 const used=new Map(),people=new Set([fanRoot]),sectors=[],rings=[];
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
  return `<text class="flag" aria-hidden="true" transform="translate(${x} ${y}) rotate(${rotation})" y="${size*.34}" font-size="${size}">${esc(emoji)}</text>`;
 }
 function group(id,body,color,mark=''){
  const title=esc([P[id].nombre,P[id].fecha,...countries(id).map(c=>c.note),...(mark?[mark]:[])].filter(Boolean).join(' · '));
  return `<g role="button" tabindex="0" data-person="${esc(id)}" aria-label="${title}" fill="${color}"><title>${title}</title>${body}</g>`;
 }
 function layout(node,a,b,child){
  const {id,depth,parents,branch}=node;
  if(depth){
   people.add(id);
   if(!used.has(branch))used.set(branch,new Set());
   used.get(branch).add(id);
   const inner=radius(depth-1),outer=radius(depth),mid=(inner+outer)/2;
   (rings[depth]??=[]).push({a,b,id});
   include(outer,a);include(outer,b);
   for(let angle=Math.ceil(a/90)*90;angle<b;angle+=90)include(outer,angle);
   for(let angle=a+2;angle<b;angle+=2)include(outer,angle);
   const path=`M${polar(inner,a)} L${polar(outer,a)} ${arc(outer,a,b)} L${polar(inner,b)} ${arc(inner,b,a)}Z`;
   const tint=depth===1?100:Math.max(28,81-depth*6.5);
   const color=branches.get(branch)[1];
   const link=proof.get(child+'>'+id);
   const mark=P[id].estudio?'En estudio':link&&pendingLink(link)?grades[link.state]:'';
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
   const dateText=p.estudio?'En estudio':p.por_verificar?'Por verificar':/\d/.test(p.fecha)?String(p.fecha):'';
   // Las fechas dudosas se muestran completas o se reservan para la ficha.
   const year=stacked||dateText.length*5.5>free-10?'':dateText;
   const direction=Math.cos((a+b)/2*deg)<0?-1:1;
   const split=free<184 && name.includes(' ') && name.length*10>free-15;
   const words=name.trim().split(/\s+/);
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
 if(!levels)for(let angle=0;angle<360;angle+=3)include(core,angle);
 const root=P[fanRoot],name=root.nombre.trim();
 const surname=familyName(fanRoot);
 const last=name.endsWith(' '+surname)?surname:'';
 const first=last?name.slice(0,-last.length).trimEnd():name;
 const central=(str,y,size)=>{
  if(!str)return '';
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
  ${central(first,last?-11:7,25)}${central(last,18,27)}${central(root.fecha,47,18)}`,'#fffdf4');
 artwork={width:maxX-minX+16,height:maxY-minY+16,core,step,rings,x:(minX+maxX)/2,y:(minY+maxY)/2,
  outline:outline.map(([x,y])=>[x-(minX+maxX)/2,y-(minY+maxY)/2])};
 chart.setAttribute('viewBox',`${minX-8} ${minY-8} ${artwork.width} ${artwork.height}`);
 chart.setAttribute('aria-label','Antepasados de '+root.nombre);
 chart.innerHTML='<defs><pattern id="uncertain" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M3 0V13" stroke="#fffef7" stroke-opacity=".28" stroke-width="4"/></pattern>'+curves.join('')+'</defs>'+sectors.join('')+center;
 const home=fanRoot===data.raiz;
 $('fanTitle').querySelector('h1').textContent=home&&data.titulo?data.titulo:root.nombre;
 $('count').textContent=levels?`${levels+1} generaciones · ${people.size} personas`:'1 generación · 1 persona';
 $('generations').hidden=!nearbyOnly&&levels<5;
 $('generations').textContent=nearbyOnly?'Ver todas las generaciones':'Ver 5 generaciones';
 const legend=$('legend'),shortcuts=$('rootShortcuts');
 legend.replaceChildren();
 shortcuts.replaceChildren();
 const labels=new Map();
 for(const key of used.keys()){
  const label=branches.get(key)[0];
  labels.set(label,(labels.get(label)||0)+1);
 }
 for(const [key,ids] of used){
  const [branchName,color]=branches.get(key),btn=document.createElement('button');
  const label=labels.get(branchName)>1?P[key].nombre:branchName;
  btn.style.setProperty('--color',color);
  btn.textContent=label;
  btn.setAttribute('aria-label','Ver rama '+label);
  btn.onclick=()=>sheet('Rama '+label,'Antepasados de '+root.nombre,[...ids].map(entry).join(''));
  legend.append(btn);
  if(home&&parentsOf(fanRoot).includes(key)){
   const shortcut=document.createElement('button');
   shortcut.dataset.center=key;
   shortcut.style.setProperty('--color',color);
   shortcut.setAttribute('aria-label','Centrar en '+P[key].nombre);
   shortcut.textContent=label;
   shortcut.title=P[key].nombre;
   shortcuts.append(shortcut);
  }
 }
 shortcuts.hidden=!shortcuts.childElementCount;
 $('fanBranches').hidden=!used.size;
 $('home').dataset.center=data.raiz;
 $('home').hidden=home;
 $('fanBranches').parentElement.hidden=home&&!used.size;
 $('choose').hidden=Object.keys(P).length===1;
 invalidateMotion();
}
function selectSector(id){
 finishMotion();
 chart.querySelectorAll('[aria-pressed=true]').forEach(g=>g.setAttribute('aria-pressed','false'));
 if(id)chart.querySelectorAll('[data-person="'+CSS.escape(id)+'"]').forEach(g=>g.setAttribute('aria-pressed','true'));
}
function chooseRoot(){
 const options=Object.keys(P).filter(id=>id===data.raiz||parentsOf(id).length);
 sheet('Cambiar centro','Abanico familiar','<p>Elegí el centro del abanico.</p>'+
  options.map(id=>entry(id).replace('data-person','data-center')).join(''));
}
// El encuadre y las medidas de los controles sólo cambian al redimensionar o cambiar de raíz.
// Las coordenadas de los gestos se expresan en píxeles respecto del centro del encuadre.
const treeView=$('tree'),surface=$('fanSurface'),zoomValue=$('zoomValue');
const zoomLimit=7;
const clamp=(n,limit)=>Math.max(-limit,Math.min(limit,n));
let offsetX=0,offsetY=0,frameId=0,restTimer=0,gesture=null,displayZoom=0;
let frame={width:0,height:0,cx:0,cy:0},origin=null;

// Al 700 % el SVG completo puede medir más de 10 000 píxeles físicos.
// Reutilizar una única copia para desplazar sólo la parte visible durante el
// gesto. La capa vectorial conserva los botones y vuelve a pintar al detenerse.
const motion=document.createElement('canvas');
motion.id='fanMotion';
motion.setAttribute('aria-hidden','true');
viewport.append(motion);
const motionCtx=motion.getContext('2d');
let snapshot=null,preview=false,revision=0,pendingSnapshot=false;
function invalidateMotion(){
 finishMotion();
 revision++;snapshot=null;pendingSnapshot=false;
}
function prepareMotion(){
 if(!motionCtx||snapshot||pendingSnapshot||Math.max(frame.width,frame.height)*zoomLimit<3600)return;
 const token=revision;
 pendingSnapshot=true;
 const idle=window.requestIdleCallback||((f)=>setTimeout(f,250));
 idle(async()=>{
  if(token!==revision)return;
  if(treeView.hidden||restTimer){pendingSnapshot=false;return}
  let src;
  try{
   const ratio=Math.min(3584/Math.max(artwork.width,artwork.height),Math.sqrt(12000000/(artwork.width*artwork.height)));
   const cache=document.createElement('canvas');
   cache.width=Math.round(artwork.width*ratio);cache.height=Math.round(artwork.height*ratio);
   const copy=chart.cloneNode(true);
   copy.querySelectorAll('[aria-pressed=true]').forEach(g=>g.removeAttribute('aria-pressed'));
   copy.setAttribute('width',cache.width);copy.setAttribute('height',cache.height);
   // La imagen SVG independiente necesita también las reglas para texto, rayas y banderas.
   const style=document.createElementNS(chart.namespaceURI,'style');
   style.textContent='svg{font:15px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;--paper:#f7f5ed;--serif:Georgia,"Times New Roman",serif}'+
    [...document.querySelector('style').sheet.cssRules].filter(r=>r.selectorText?.startsWith('#chart ')).map(r=>r.cssText).join('');
   copy.prepend(style);
   src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml'}));
   const img=new Image();
   img.src=src;
   await img.decode();
   if(token!==revision)return;
   cache.getContext('2d').drawImage(img,0,0,cache.width,cache.height);
   snapshot=cache;
  }catch{
   // Si el navegador no decodifica el SVG local, seguir con el vector original.
  }finally{
   if(src)URL.revokeObjectURL(src);
  }
 });
}
function drawMotion(){
 const {w,h,width,height,cx,cy}=frame;
 const dpr=Math.min(devicePixelRatio,Math.sqrt(4500000/(w*h)));
 const pixelsX=Math.round(w*dpr),pixelsY=Math.round(h*dpr);
 if(motion.width!==pixelsX||motion.height!==pixelsY){
  motion.width=pixelsX;motion.height=pixelsY;
 }
 motionCtx.setTransform(pixelsX/w,0,0,pixelsY/h,0,0);
 motionCtx.clearRect(0,0,w,h);
 const dw=width*fanZoom,dh=height*fanZoom;
 motionCtx.drawImage(snapshot,cx+offsetX-dw/2,cy+offsetY-dh/2,dw,dh);
 if(!preview){preview=true;viewport.classList.add('preview')}
}
function positionVector(){
 surface.style.transform='translate3d('+offsetX+'px,'+offsetY+'px,0) scale('+fanZoom+')';
}
function finishMotion(){
 if(!preview)return;
 positionVector();
 viewport.classList.remove('preview');
 preview=false;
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
 const hasNote=!!notices.querySelector(':scope > :not([hidden])');
 const narrow=w<760||w<h*1.18||h<300;
 const sideNote=hasNote&&!narrow&&w-h>=450;
 const noteW=sideNote?Math.min(276,(w-h)/2-left-8):w-2*left;
 notices.style.setProperty('--noticeW',noteW+'px');
 notices.style.setProperty('--noticeY',headEdge+'px');
 const pad=Math.min(14,Math.max(6,Math.min(w,h)*.015));
 const top=hasNote&&!sideNote?headEdge+notices.offsetHeight+8:narrow?headEdge:pad;
 const bottom=narrow?h-footer.offsetTop+10:pad;
 let scale=Math.min((w-2*pad)/artwork.width,Math.max(64,h-top-bottom)/artwork.height);
 if(!narrow&&top===pad)scale=fitCorners(scale,w,h,header,footer);
 const width=artwork.width*scale,height=artwork.height*scale;
 const cx=w/2,cy=top+(h-top-bottom)/2;
 const ratio=frame.width?width/frame.width:1;
 frame={width,height,cx,cy,w,h};
 surface.style.width=width+'px';surface.style.height=height+'px';
 surface.style.left=(cx-width/2)+'px';surface.style.top=(cy-height/2)+'px';
 if(reset){fanZoom=1;offsetX=0;offsetY=0}
 else{offsetX*=ratio;offsetY*=ratio}
 if(frameId)cancelAnimationFrame(frameId);
 paintFan();
 prepareMotion();
}
function paintFan(){
 frameId=0;
 if(snapshot&&restTimer&&$('panel').hidden&&fanZoom>2&&Math.max(frame.width,frame.height)*fanZoom>3600){
  drawMotion();
 }else if(preview)finishMotion();
 else positionVector();
 if(displayZoom===fanZoom)return;
 if((displayZoom>1)!==(fanZoom>1))viewport.classList.toggle('zoomed',fanZoom>1);
 if(!displayZoom||((displayZoom<=1)!==(fanZoom<=1)))$('smaller').disabled=fanZoom<=1;
 if(!displayZoom||((displayZoom>=zoomLimit)!==(fanZoom>=zoomLimit)))$('bigger').disabled=fanZoom>=zoomLimit;
 const pct=Math.round(100*fanZoom)+'%';
 if(zoomValue.textContent!==pct)zoomValue.textContent=pct;
 displayZoom=fanZoom;
}
let lastMove=0;
function restFan(){
 const wait=170-(performance.now()-lastMove);
 if(wait>0){restTimer=setTimeout(restFan,wait);return}
 restTimer=0;
 finishMotion();
 viewport.classList.remove('moving');
 prepareMotion();
}
function moveFan(x,y,zoom=fanZoom){
 // Cada borde sigue al alcance del usuario sin perder el dibujo fuera del lienzo.
 x=clamp(x,frame.width*(zoom-1)/2);y=clamp(y,frame.height*(zoom-1)/2);
 if(fanZoom===zoom&&offsetX===x&&offsetY===y)return;
 offsetX=x;offsetY=y;fanZoom=zoom;
 if(frameId)return;
 lastMove=performance.now();
 if(!restTimer){
  viewport.classList.add('moving');
  restTimer=setTimeout(restFan,180);
 }
 frameId=requestAnimationFrame(paintFan);
}
function zoomFan(value,point={x:0,y:0},to=point){
 const zoom=Math.min(zoomLimit,Math.max(1,value)),ratio=zoom/fanZoom;
 moveFan(to.x-(point.x-offsetX)*ratio,to.y-(point.y-offsetY)*ratio,zoom);
}
const fanResize=new ResizeObserver(()=>sizeFan());
fanResize.observe(viewport);
fanResize.observe($('fanHeader'));
window.addEventListener('scroll',()=>{origin=null},{passive:true});
// El navegador puede enviar la rueda y el deslizamiento vertical como el mismo
// evento. El pellizco sigue ampliando incluso si se elige desplazar con dos dedos.
const wheelZoom=$('wheelZoom');
const wheelPreference='abanico.zoomConRueda';
try{wheelZoom.checked=localStorage.getItem(wheelPreference)!=='off'}catch{}
wheelZoom.onchange=()=>{
 try{localStorage.setItem(wheelPreference,wheelZoom.checked?'on':'off')}catch{}
};
viewport.addEventListener('wheel',event=>{
 event.preventDefault();
 if(gesture)return;
 const unit=event.deltaMode===1?16:event.deltaMode===2?frame.h:1;
 const vertical=wheelZoom.checked&&!event.shiftKey&&Math.abs(event.deltaY)>Math.abs(event.deltaX);
 if(event.ctrlKey||vertical){
  const dy=event.deltaY*unit;
  const step=event.ctrlKey?-dy*.012:clamp(-dy*.002,.22);
  zoomFan(fanZoom*Math.exp(step),localPoint(event));
 }else if(fanZoom>1){
  const horizontal=event.shiftKey&&!event.deltaX;
  const dx=horizontal?event.deltaY:event.deltaX,dy=horizontal?0:event.deltaY;
  moveFan(offsetX-dx*unit,offsetY-dy*unit);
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
viewport.addEventListener('gestureend',e=>{e.preventDefault();gesture=null},{passive:false});

const pointers=new Map();
let dragged=false;
function pinch(){
 const [a,b]=pointers.values();
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(b.x-a.x,b.y-a.y)};
}
viewport.addEventListener('pointerdown',e=>{
 if(e.button!==0||pointers.size>=2)return;
 if(!pointers.size)dragged=false;
 pointers.set(e.pointerId,localPoint(e));
 if(pointers.size===2){
  dragged=true;
  for(const pointer of pointers.keys())viewport.setPointerCapture(pointer);
 }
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
 if(gesture||fanZoom<=1||(!dragged&&Math.hypot(dx,dy)<4))return;
 if(!dragged)viewport.setPointerCapture(e.pointerId);
 dragged=true;
 pointers.set(e.pointerId,pos);
 moveFan(offsetX+dx,offsetY+dy);
});
function endPointer(e){pointers.delete(e.pointerId)}
for(const event of ['pointerup','pointercancel','lostpointercapture','pointerleave']){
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
window.addEventListener('blur',()=>{gesture=null;pointers.clear()});
viewport.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const step=e.shiftKey?120:48;
 const arrows={ArrowRight:[-step,0],ArrowLeft:[step,0],ArrowDown:[0,-step],ArrowUp:[0,step]};
 if(e.key==='+'||e.key==='=')zoomFan(fanZoom+.5);
 else if(e.key==='-')zoomFan(fanZoom-.5);
 else if(e.key==='0')zoomFan(1);
 else if(fanZoom>1&&arrows[e.key])moveFan(offsetX+arrows[e.key][0],offsetY+arrows[e.key][1]);
 else return;
 e.preventDefault();
});
function showFan(id=data.raiz,study=false){
 nearbyOnly=false;
 exploreStudy=study;
 fanRoot=id;
 if(id!==data.raiz)rememberBranch(id);
 if(modal.open)modal.close();
 if(treeView.hidden)view('tree');
 closePerson();closeFanMenu();
 drawFan();sizeFan(true);
}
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
$('fit').onclick=()=>zoomFan(1);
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
