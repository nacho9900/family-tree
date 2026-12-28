// Las relaciones y las fechas se resuelven localmente. El proveedor recibe solo solicitudes cartográficas.
const places=%%LUGARES%%;
const trades=%%OFICIOS%%;
// Centros y encuadres orientativos en grados. Sólo se aceptan jurisdicciones explícitas.
// Las coordenadas sirven para navegar, no forman parte de la partida.
function addBirthAreas(){
 const areas=new Map([
  // Lugar, zona, centro [longitud, latitud], encuadre [oeste, sur, este, norte], zoom máximo.
  ['Argentina',['ar',[-65,-38],[-74,-56,-53,-21],4]],
  ['Paraguay',['sa',[-58.4,-23.4],[-62.7,-27.7,-54,-19.1],6]],
  ['Irlanda',['eu',[-8,53.3],[-11,51.3,-5.3,55.5],6]],
  ['Westmeath, Leinster, Irlanda',['eu',[-7.47,53.53],[-8.1,53.26,-6.9,53.85],8]],
  ['Suiza',['eu',[8.2,46.8],[5.8,45.7,10.6,47.9],7]],
  ['Italia',['eu',[12.5,42.4],[6.5,35.4,18.7,47.2],5]],
  ['Francia',['eu',[2.4,46.5],[-5.3,41.2,9.7,51.3],5]],
  ['España',['eu',[-3.7,40.1],[-9.5,35.8,4.5,44],5]],
  ['Córdoba, Argentina',['ar',[-63.9,-32.2],[-65.9,-35.1,-61.7,-29.4],6]],
  ['Entre Ríos, Argentina',['ar',[-59.2,-32],[-60.9,-34.2,-57.7,-30],6]],
  ['Salta, Argentina',['ar',[-64.7,-24.4],[-68.7,-26.5,-62,-21.9],6]],
  ['La Rioja, Argentina',['ar',[-67.4,-29.5],[-69.9,-32,-65,-27.5],6]],
  ['San Juan, Argentina',['ar',[-68.9,-30.9],[-70.7,-32.8,-66.6,-28.3],6]]
 ]);
 const assigned=new Set(places.flatMap(p=>p.born)),groups=new Map();
 for(const [id,person] of Object.entries(P)){
  if(assigned.has(id))continue;
  const event=person.eventos?.find(e=>e[0]==='BIRT'&&e[2]);
  if(!event)continue;
  const [,date,where,refs]=event;
  // Ante un topónimo ambiguo (p. ej. Mercedes), conservarlo en la ficha y
  // usar solo la jurisdicción más específica que sí se puede situar.
  const parts=where.replace(/^Provincia de /,'').split(',').map(s=>s.trim());
  const key=parts.map((_,i)=>parts.slice(i).join(', ')).find(k=>areas.has(k));
  if(!key)continue;
  if(!groups.has(key)){
   const [zone,[lon,lat],bounds,zoom]=areas.get(key);
   const [name,...parents]=key.split(', ');
   const area=parents.length===2?'Condado':parents.length?'Provincia':'País';
   const territory=area==='Condado'?'el condado':area==='Provincia'?'la provincia':'el país';
   const place={id:places.length,area,zone,lon,lat,bounds,zoom,country:parents.at(-1)||name,
    name:area==='Condado'?name+' · '+parents[1]:area==='Provincia'?'Provincia de '+name:name,
    region:area==='Condado'?'Condado · '+parents.join(' · '):parents[0]||'País de origen',
    date:'Ubicación aproximada del nacimiento',
    note:'El anillo representa '+territory+' en conjunto. El centro es orientativo. Todavía falta ubicar con precisión el lugar de nacimiento.',
    people:[],present:[],born:[],facts:{},refs:[]};
   groups.set(key,place);
   places.push(place);
  }
  const p=groups.get(key),year=date.match(/\d{4}/)?.[0];
  const when=year?(date.startsWith('ABT ')?'c. ':date.startsWith('BEF ')?'antes de ':'')+year:'';
  p.born.push(id);
  const detail=key===parts.join(', ')?'':' · '+where;
  p.facts[id]=[[year?+year:0,'Nacimiento'+(when?' · '+when:'')+detail]];
  p.refs.push(...refs);
 }
 for(const p of groups.values()){
  if(p.area==='Condado'&&p.born.includes('santiagoI')){
   p.note='James Evers aparece como Santiago Evers, pastor de Westmeath, en el bautismo de su hijo en Lobos en 1887. El acta de su boda identifica a sus padres, Juan Evers y María Palmer. De cuatro bautismos irlandeses, solo el de Milltown de 1833 coincide con ambos. El anillo señala el condado.';
   p.refs.push('matEv81','westmeath','irJ33','irJ37','irJ38','irJ39');
  }
  if(p.area==='País'&&p.born.includes('miguelBren')&&p.born.includes('anaGillon')){
   p.note='El acta de la boda de James Evers y Marcela Brennan registra a sus cuatro padres como irlandeses. Los nombres de John y Mary aparecen en los libros de Milltown. Michael y Anne son las formas inglesas probables de Miguel y Ana.';
   p.refs.push('santEv87','irJP30','bessGrant','irPax','irA28','irA29','irM30');
  }
  p.born.sort((a,b)=>(p.facts[a][0][0]||9999)-(p.facts[b][0][0]||9999));
  p.people=p.present=p.born;
  p.refs=[...new Set(p.refs)];
 }
}
addBirthAreas();
const heatBands=[[1,'#f7cd66'],[3,'#f8a142'],[6,'#f36b32'],[10,'#d43937'],[20,'#962048']];
let atlas,loading=false,ready=false,offlineAtlas=false,pins=[],zone='all',chosen=-1,heatOn=true,kind='present',visited=[],routeId=null;
const geoPoint=p=>[p.lon,p.lat];
const geoFilter=()=>places.filter(p=>zone==='all'||p.zone===zone);
const compactGeo=()=>matchMedia('(max-width:760px)').matches;
const geoList=ids=>[...new Set(ids)];
const geoNum=(n,s,p=s+'s')=>n+' '+(n===1?s:p);
const geoCount=list=>geoNum(geoList(list.flatMap(p=>p[kind])).length,kind==='born'?'nacimiento':'persona');
const geoPlaces=list=>list.some(p=>p.area)?geoNum(list.length,'lugar','lugares'):geoNum(list.length,'localidad','localidades');
const geoLabel=p=>p.name.split(' · ')[0];
const geoDates=p=>p.date;
const geoPersonNote=(p,id)=>{
 const facts=p.facts[id]||[];
 const occupation=trades[id]?.[0];
 return [...new Set([...facts.map(f=>f[1]),occupation,P[id].estudio||P[id].pista?'En estudio':''].filter(Boolean))].join(' · ')||P[id].rol;
};
const geoEntry=(p,id)=>'<button class="entry" data-person="'+id+'"><span><b>'+esc(P[id].nombre)+'</b><small>'+esc(geoPersonNote(p,id))+'</small></span>'+arrow+'</button>';
const byName=(a,b)=>a.name.localeCompare(b.name,'es');
const townRow=(p,note='')=>'<button class="entry'+(p.area?' areaRow':'')+'" data-place="'+p.id+'"><span><b>'+esc(p.name)+'</b><small>'+esc(note||p.region)+(p.area?' · Ubicación aproximada':'')+'</small></span>'+
 (note?'':'<span class="rowN">'+(!p.present.length?geoNum(p.people.length,'vínculo')+' en estudio':heatOn?geoCount([p]):geoNum(p.present.length,'persona'))+'</span>')+arrow+'</button>';
function townPanel(html,back=true){
 $('townPanel').hidden=false;$('townBack').hidden=!back;
 $('mapFacts').innerHTML=html;$('mapFacts').scrollTop=0;
}
function showTowns(list=places){
 const sorted=[...list].sort(byName);
 townPanel('<div class="label" id="townTotal" role="status"></div><input id="townQuery" type="search" aria-label="Buscar en el mapa" placeholder="Lugar, persona u oficio"><div id="townMatches"></div>',list.length!==places.length);
 const q=$('townQuery');
 const normalize=s=>cleanLog(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const index=sorted.map(p=>normalize([p.name,p.region,p.note,...p.people.map(id=>personNames(id)+' '+geoPersonNote(p,id))].join(' ')));
 function update(){
  const words=normalize(q.value).split(' ');
  const match=sorted.filter((p,i)=>words.every(w=>index[i].includes(w)));
  $('townTotal').textContent=geoPlaces(match)+(heatOn&&!q.value.trim()?' · '+geoCount(match):'');
  $('townMatches').innerHTML=match.map(p=>townRow(p)).join('')||'<p>Sin coincidencias en esta selección.</p>';
 }
 q.oninput=update;update();
 if(!compactGeo()&&list===places)q.focus({preventScroll:true});
}
function mapInfo(p){
 const born=new Set(p.born);
 const others=p.people.filter(k=>!born.has(k));
 const section=(title,ids)=>ids.length?'<div class="section">'+title+' · '+ids.length+'</div>'+ids.map(id=>geoEntry(p,id)).join(''):'';
 const link='https://www.openstreetmap.org/'+(p.area?'':'?mlat='+p.lat+'&mlon='+p.lon)+'#map='+(p.zoom||13)+'/'+p.lat+'/'+p.lon;
 const refs=geoList(p.refs.concat(p.people.flatMap(k=>trades[k]?.[1]||[])));
 const related=p.area?places.filter(q=>q!==p&&q.country===p.country&&(p.area==='País'||q.area==='País')):[];
 townPanel('<div class="label">'+esc(p.region)+'</div><h2>'+esc(geoLabel(p))+'</h2><div class="geoMeta">'+esc(geoDates(p))+'</div><p>'+esc(p.note)+'</p>'+
  ((p.country==='Irlanda'||p.region.endsWith(' · Irlanda'))?'<button class="link" data-notebook="notes" data-story="historiaIrlanda">Ver el vínculo con Milltown →</button>':'')+
  (p.refs.some(k=>['sara16','zar12','ricJ06','marJ58','uMat','wen97','mj12','zar90'].includes(k))?'<button class="link" data-notebook="notes" data-story="historiaSara">Ver la rama de Sara Luisa Zárate →</button>':'')+
  (p.refs.includes('matEv81')?'<button class="link" data-notebook="notes" data-story="bodaEvers">Ver el acta de matrimonio de 1881 →</button>':'')+
  section(p.area?p.area+' de nacimiento':'Nacieron acá',p.born)+section('Otros vínculos',others)+
  (related.length?'<div class="section">Otros orígenes en '+esc(p.country)+'</div>'+related.sort(byName).map(q=>townRow(q)).join(''):'')+
  '<details><summary>Fuentes · '+refs.length+'</summary>'+references(refs)+'</details><a rel="noopener noreferrer" href="'+link+'" target="_blank">Ver en OpenStreetMap ↗</a>');
}
function mapRoute(id){
 if($('map').hidden)view('map');
 routeId=id;chosen=-1;zone='all';
 const stops=places.filter(p=>p.people.includes(id)).map(p=>{
  const facts=p.facts[id]||[];
  return {p,year:Math.min(...facts.map(f=>f[0]),9999),label:facts.map(f=>f[1]).join(' · ')||'Mención en la historia familiar'};
 }).sort((a,b)=>a.year-b.year);
 visited=stops.map(o=>o.p);
 townPanel('<div class="label">Lugares relacionados</div><h2>'+esc(P[id].nombre)+'</h2>'+
  (trades[id]?'<p>'+esc(trades[id][0])+'</p>':'')+stops.map(o=>townRow(o.p,o.label)).join('')+
  '<button class="link" data-person="'+id+'">Volver a la ficha</button>',false);
 startAtlas();fitMap(visited,true);
}
function mapZone(z){
 zone=z;chosen=-1;routeId=null;visited=[];$('townPanel').hidden=true;
 fitMap(geoFilter());
}
function openMap(i){
 if($('map').hidden)view('map');
 startAtlas();
 if(i!==undefined)locate(i);
 else if(chosen>=0)locate(chosen);
 else if(routeId)mapRoute(routeId);
 else mapZone(zone);
}
function locate(i){
 const p=places[i];if(!p)return;
 chosen=i;if(routeId&&!visited.includes(p)){routeId=null;visited=[]}
 if(zone!=='all'&&zone!==p.zone)zone='all';
 mapInfo(p);$('townBack').textContent=routeId?'Volver al recorrido':'Todos los lugares';
 fitMap([p],true);
}
function expandMap(value){
 $('map').classList.toggle('expanded',value);
 $('atlasExpand').setAttribute('aria-pressed',String(value));
 $('atlasExpand').title=value?'Salir de pantalla completa':'Pantalla completa';
 $('atlasExpand').setAttribute('aria-label',$('atlasExpand').title);
 if(atlas)requestAnimationFrame(()=>atlas?.resize());
}
function fitMap(list,panel=false){
 document.querySelectorAll('[data-zone]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.zone===zone&&!routeId)));
 $('townBack').textContent=routeId?'Volver al recorrido':'Todos los lugares';
 if(offlineAtlas){
  if(!panel)showTowns(list);
  if(list.length===1)embedOSM(list[0]);
  return;
 }
 if(!atlas||!list.length)return;
 const mob=compactGeo(),w=$('map').clientWidth,h=$('map').clientHeight;
 const padding={top:mob?78:102,left:panel&&!mob?$('townPanel').offsetWidth+40:mob?38:80,right:mob?43:80,bottom:panel&&mob?Math.round(h*.51):mob?80:96};
 const opts={duration:ready&&!matchMedia('(prefers-reduced-motion:reduce)').matches?430:0,retainPadding:false};
 atlas.stop();atlas.resize();
 if(list.length===1&&!list[0].area){
  atlas.easeTo({...opts,center:geoPoint(list[0]),zoom:Math.max(atlas.getZoom(),11.5),offset:[(padding.left-padding.right)/2,(padding.top-padding.bottom)/2]});
 }else{
  const bb=new maplibregl.LngLatBounds();
  for(const p of list){
   if(p.area){
    bb.extend(p.bounds.slice(0,2));
    bb.extend(p.bounds.slice(2));
   }else bb.extend(geoPoint(p));
  }
  const cam=atlas.cameraForBounds(bb,{padding,maxZoom:list.length===1?list[0].zoom:12});
  if(cam)atlas.easeTo({...opts,center:cam.center,zoom:cam.zoom});
  else if(list.length===1)atlas.easeTo({...opts,center:geoPoint(list[0]),zoom:list[0].zoom-1});
 }
 if(!atlas.isZooming())refreshGeo();
}
// Red hexagonal de Mercator anclada al mundo. Se redondean las tres coordenadas
// cúbicas para que cada punto pertenezca a una sola celda incluso en los bordes.
function hexBins(list,z,metric){
 const radius=31/(512*2**(Math.round(z*2)/2));
 const cells=new Map(),root=Math.sqrt(3);
 for(const p of list){
  if(p.area)continue;
  const x=p.lon/360/radius,y=-Math.asinh(Math.tan(p.lat*Math.PI/180))/(2*Math.PI*radius);
  const q=x/root-y/3,r=y*2/3,s=-q-r;
  let a=Math.round(q),b=Math.round(r),c=Math.round(s);
  const da=Math.abs(a-q),db=Math.abs(b-r),dc=Math.abs(c-s);
  if(da>db&&da>dc)a=-b-c;else if(db>dc)b=-a-c;
  const key=a+','+b;
  if(!cells.has(key))cells.set(key,{x:root*(a+b/2),y:b*1.5,people:new Set(),points:[]});
  const cell=cells.get(key);
  p[metric].forEach(k=>cell.people.add(k));
  cell.points.push(p.id);
 }
 const features=[];
 for(const cell of cells.values()){
  const n=cell.people.size;if(!n)continue;
  const ring=[];
  for(let i=0;i<6;i++){
   const angle=Math.PI*(i/3-1/2);
   const x=radius*(cell.x+Math.cos(angle)),y=radius*(cell.y+Math.sin(angle));
   ring.push([x*360,180/Math.PI*Math.atan(Math.sinh(-2*Math.PI*y))]);
  }
  ring.push(ring[0]);
  features.push({type:'Feature',geometry:{type:'Polygon',coordinates:[ring]},properties:{count:n,ids:cell.points.join(','),tone:heatBands.filter(v=>n>=v[0]).at(-1)[1]}});
 }
 return {type:'FeatureCollection',features};
}
function chooseGroup(list){
 if(list.length===1){locate(list[0].id);return}
 chosen=-1;showTowns(list);fitMap(list,true);
}
function refreshGeo(){
 if(!ready||!atlas)return;
 const list=routeId?visited:geoFilter(),zoom=atlas.getZoom();
 atlas.getSource('densidad').setData(hexBins(list,zoom,kind));
 atlas.setLayoutProperty('calor','visibility',heatOn?'visible':'none');
 atlas.setLayoutProperty('bordes','visibility',heatOn?'visible':'none');
 // Sólo agrupar botones que se taparían entre sí. Las zonas amplias conservan el anillo.
 const groups=[];
 for(const p of list){
  const pos=atlas.project(geoPoint(p));
  const g={x:pos.x,y:pos.y,members:[p]};
  let i;
  while((i=groups.findIndex(a=>Math.hypot(a.x-g.x,a.y-g.y)<31))>=0){
   const a=groups.splice(i,1)[0],n=a.members.length;
   g.members.push(...a.members);g.x+=(a.x-g.x)*n/g.members.length;g.y+=(a.y-g.y)*n/g.members.length;
  }
  groups.push(g);
 }
 pins.forEach(m=>m.remove());pins=[];
 for(const {members,x,y} of groups){
  const v=members[0],group=members.length>1,hasArea=members.some(p=>p.area);
  const selected=members.find(p=>p.id===chosen);
  const county=members.find(p=>p.area==='Condado');
  const label=selected?.area?selected.name:county&&members.every(p=>p.country===county.country)?county.name:group?geoPlaces(members):v.name;
  const el=document.createElement('button');
  el.className='pin'+(group?' cluster':'')+(hasArea?' areaPin':'')+(county?' countyPin':'')+(selected?' active':'');
  const detail=hasArea?(group&&!selected?.area?' · Incluye zonas aproximadas':' · Ubicación aproximada'):
   heatOn&&members.some(p=>p[kind].length)?' · '+geoCount(members):'';
  el.setAttribute('aria-label','Ver '+label+detail+(group?' · '+members.slice(0,3).map(p=>p.name).join(', '):''));
  el.innerHTML='<i>'+(group?members.length:'')+'</i><label>'+esc(label+detail)+'</label>';
  el.onclick=e=>{e.stopPropagation();chooseGroup(members)};
  pins.push(new maplibregl.Marker({element:el}).setLngLat(group?atlas.unproject([x,y]):geoPoint(v)).addTo(atlas));
 }
}
function closeTown(){
 $('townPanel').hidden=true;chosen=-1;
 if(routeId)mapZone('all');else refreshGeo();
}
function heatHelp(){
 const all=routeId?visited:geoFilter(),used=all.filter(p=>!p.area&&p[kind].length);
 const broad=all.filter(p=>p.area).flatMap(p=>p.born);
 sheet('Cómo leer el mapa','Geografía familiar','<p>El calor muestra '+geoCount(used)+' en '+geoPlaces(used)+'.</p><p>Cada hexágono cuenta una vez a cada persona con un hecho en esa zona. Una persona puede figurar en varias zonas. <b>Nacimientos</b> incluye los lugares probables. Los destinos previstos y las menciones indirectas quedan fuera del cálculo.</p>'+
  '<p><b>Los anillos</b> indican que solo conocemos el país, la provincia o el condado de nacimiento. Su centro es orientativo. Esos nacimientos quedan fuera del calor'+(broad.length?' ('+geoNum(broad.length,'nacimiento')+' en esta vista)':'')+'.</p>'+
  '<p>Los números indican cuántos lugares cercanos se agruparon. Si el grupo lleva un anillo, incluye al menos una zona aproximada. Tocá el grupo para elegir un lugar. Los puntos de localidades tampoco representan domicilios.</p>');
}
$('heatKey').innerHTML=heatBands.map(([v,c])=>'<span><i style="background:'+c+'"></i>'+v+(v===20?'+':'')+'</span>').join('');
if(places.some(p=>p.area))$('heatKey').insertAdjacentHTML('afterend','<span class="areaKey">Zona aproximada</span>');
$('dismissTown').innerHTML=closeIcon;
$('dismissTown').onclick=closeTown;
$('townBack').onclick=()=>routeId?mapRoute(routeId):$('browseTown').click();
$('browseTown').onclick=()=>{if(routeId||zone!=='all')mapZone('all');showTowns()};
$('heatKind').onchange=e=>{kind=e.target.value;$('townQuery')?.oninput();refreshGeo()};
$('heatSwitch').onclick=()=>{heatOn=!heatOn;$('heatSwitch').setAttribute('aria-pressed',String(heatOn));$('atlasLegend').hidden=!heatOn;$('townQuery')?.oninput();refreshGeo()};
$('heatHelp').onclick=heatHelp;
$('atlasExpand').onclick=()=>expandMap(!$('map').classList.contains('expanded'));
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||$('map').hidden||modal.open)return;
 if(!$('townPanel').hidden)closeTown();else expandMap(false);
});
function embedOSM(p){
 const bbox=(p.bounds||[p.lon-.055,p.lat-.036,p.lon+.055,p.lat+.036]).join(',');
 const frame=document.createElement('iframe');
 frame.title='OpenStreetMap · '+p.name;
 frame.src='https://www.openstreetmap.org/export/embed.html?bbox='+bbox+'&layer=mapnik'+(p.area?'':'&marker='+p.lat+','+p.lon);
 $('geocanvas').replaceChildren(frame);
}
function fallbackMap(){
 if(offlineAtlas)return;
 ready=false;offlineAtlas=true;
 if(atlas){atlas.remove();atlas=null}
 $('heatSwitch').hidden=$('atlasLegend').hidden=true;
 $('atlasStatus').hidden=false;$('atlasStatus').textContent='Sin capa vectorial. Explorá los lugares en la lista.';
 embedOSM(places[chosen]||visited[0]||geoFilter()[0]);if($('townPanel').hidden)showTowns(geoFilter());
}
function startAtlas(){
 if(atlas||loading||offlineAtlas)return;
 loading=true;
 const url='https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.2/dist/maplibre-gl.';
 function resource(css,hash){
  return new Promise((resolve,reject)=>{
   const el=document.createElement(css?'link':'script');
   el.integrity='sha384-'+hash;el.crossOrigin='anonymous';el.onload=resolve;el.onerror=reject;
   if(css){el.rel='stylesheet';el.href=url+'css'}else el.src=url+'js';
   document.head.append(el);
  })
 }
 Promise.all([resource(true,'gNYNsUmuZqDYiT3gbirWTV5K7rt71RoveS/yXAaU09d4ZUmeDVTD3XoqB6uJAIFR'),resource(false,'1qC0PnXk2fgMDybOtZF1ui4LM5Sxm7o0TbEkwfxTTVdlZvuNENNGCKUub7d644HP')]).then(()=>{
  $('geocanvas').replaceChildren();
  atlas=new maplibregl.Map({container:'geocanvas',style:'https://tiles.openfreemap.org/styles/positron',center:[-25,14],zoom:1.8,attributionControl:false,dragRotate:false,touchPitch:false,pitchWithRotate:false,maxPitch:0,renderWorldCopies:false});
  atlas.touchZoomRotate.disableRotation();
  atlas.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
  atlas.once('load',()=>{
   if(!atlas)return;
   atlas.addSource('densidad',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
   atlas.addLayer({id:'calor',type:'fill',source:'densidad',paint:{'fill-color':['get','tone'],'fill-opacity':.78}});
   atlas.addLayer({id:'bordes',type:'line',source:'densidad',paint:{'line-color':'#fffdf4','line-width':1.6,'line-opacity':.95}});
   atlas.on('click','calor',e=>chooseGroup(e.features[0].properties.ids.split(',').map(k=>places[+k])));
   atlas.on('mouseenter','calor',()=>atlas.getCanvas().style.cursor='pointer');
   atlas.on('mouseleave','calor',()=>atlas.getCanvas().style.cursor='');
   atlas.on('zoomend',refreshGeo);
   if(!$('map').hidden)fitMap(chosen>=0?[places[chosen]]:routeId?visited:geoFilter(),!$('townPanel').hidden);
   ready=true;refreshGeo();
  });
  setTimeout(()=>{if(!ready&&atlas)fallbackMap()},16000);
 }).catch(fallbackMap);
}
