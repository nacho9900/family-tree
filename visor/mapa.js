// La cartografía en línea se carga al abrir el mapa.
const places=%%LUGARES%%;
const trades=%%OFICIOS%%;
const heatBands=[[1,'#f7cd66'],[3,'#f8a142'],[6,'#f36b32'],[10,'#d43937'],[20,'#962048']];
let atlas,loading=false,ready=false,offlineAtlas=false,pins=[],zone='all',chosen=-1,heatOn=true,kind='present',visited=[],routeId=null;
const geoPoint=p=>[p.lon,p.lat];
const geoFilter=()=>places.filter(p=>zone==='all'||p.zone===zone);
const compactGeo=()=>matchMedia('(max-width:760px)').matches;
const geoList=ids=>[...new Set(ids)];
const geoNum=(n,s,p=s+'s')=>n+' '+(n===1?s:p);
const geoCount=list=>geoNum(geoList(list.flatMap(p=>p[kind])).length,kind==='born'?'nacimiento':'persona');
const geoLabel=p=>p.name.split(' · ')[0];
const geoDates=p=>p.date;
const geoPersonNote=(p,id)=>{
 const facts=p.facts[id]||[];
 const occupation=trades[id]?.[0];
 return [...new Set([...facts.map(f=>f[1]),occupation,P[id].estudio||P[id].pista?'En estudio':''].filter(Boolean))].join(' · ')||P[id].rol;
};
const geoEntry=(p,id)=>'<button class="entry" data-person="'+id+'"><span><b>'+esc(P[id].nombre)+'</b><small>'+esc(geoPersonNote(p,id))+'</small></span>'+arrow+'</button>';
const byName=(a,b)=>a.name.localeCompare(b.name,'es');
const townRow=(p,note='')=>'<button class="entry" data-place="'+p.id+'"><span><b>'+esc(p.name)+'</b><small>'+esc(note||p.region)+'</small></span>'+
 (note?'':'<span class="rowN">'+(!p.present.length?geoNum(p.people.length,'vínculo')+' en estudio':heatOn?geoCount([p]):geoNum(p.present.length,'persona'))+'</span>')+arrow+'</button>';
function townPanel(html,back=true){
 $('townPanel').hidden=false;$('townBack').hidden=!back;
 $('mapFacts').innerHTML=html;$('mapFacts').scrollTop=0;
}
function showTowns(list=places){
 const sorted=[...list].sort(byName);
 townPanel('<div class="label" id="townTotal"></div><input id="townQuery" type="search" aria-label="Buscar en el mapa" placeholder="Localidad, persona u oficio"><div id="townMatches"></div>',list.length!==places.length);
 const q=$('townQuery');
 function update(){
  const words=cleanLog(q.value).trim().split(/\s+/);
  const match=sorted.filter(p=>{
   const text=cleanLog([p.name,p.region,p.note,...p.people.map(id=>P[id].nombre+' '+(trades[id]?.[0]||''))].join(' '));
   return words.every(w=>text.includes(w));
  });
  $('townTotal').textContent=geoNum(match.length,'localidad','localidades')+(heatOn&&!q.value.trim()?' · '+geoCount(match):'');
  $('townMatches').innerHTML=match.map(p=>townRow(p)).join('')||'<p>Sin coincidencias en esta selección.</p>';
 }
 q.oninput=update;update();
 if(!compactGeo()&&list===places)q.focus({preventScroll:true});
}
function mapInfo(p){
 const born=new Set(p.born);
 const others=p.people.filter(k=>!born.has(k));
 const section=(title,ids)=>ids.length?'<div class="section">'+title+' · '+ids.length+'</div>'+ids.map(id=>geoEntry(p,id)).join(''):'';
 const link='https://www.openstreetmap.org/?mlat='+p.lat+'&mlon='+p.lon+'#map=13/'+p.lat+'/'+p.lon;
 const refs=geoList(p.refs.concat(p.people.flatMap(k=>trades[k]?.[1]||[])));
 townPanel('<div class="label">'+esc(p.region)+'</div><h2>'+esc(geoLabel(p))+'</h2><div class="geoMeta">'+esc(geoDates(p))+'</div><p>'+esc(p.note)+'</p>'+
  section('Nacieron acá',p.born)+section('Otros vínculos',others)+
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
// No cargar librerías ni teselas mientras el árbol no tenga coordenadas.
for(const button of document.querySelectorAll('[data-zone]')){
 const z=button.dataset.zone;
 button.hidden=z!=='all'&&!places.some(p=>p.zone===z);
}
if(!places.length){
 $('atlasTools').hidden=$('atlasLegend').hidden=true;
 $('geocanvas').innerHTML='<p>Todavía no hay localidades. Agregá coordenadas y eventos en tu archivo arbol.json y volvé a generar el HTML.</p>';
}
function openMap(i){
 if(!places.length){view('map');return}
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
 if(offlineAtlas){embedOSM(p);return}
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
 if(offlineAtlas){if(!panel)showTowns(list);return}
 if(!atlas||!list.length)return;
 const mob=compactGeo(),w=$('map').clientWidth,h=$('map').clientHeight;
 const padding={top:mob?78:102,left:panel&&!mob?$('townPanel').offsetWidth+40:mob?38:80,right:mob?43:80,bottom:panel&&mob?Math.round(h*.51):mob?80:96};
 const opts={duration:ready&&!matchMedia('(prefers-reduced-motion:reduce)').matches?430:0,retainPadding:false};
 atlas.stop();atlas.resize();
 if(list.length===1){
  atlas.easeTo({...opts,center:geoPoint(list[0]),zoom:Math.max(atlas.getZoom(),11.5),offset:[(padding.left-padding.right)/2,(padding.top-padding.bottom)/2]});
 }else{
  const bb=new maplibregl.LngLatBounds();
  list.forEach(p=>bb.extend(geoPoint(p)));
  const cam=atlas.cameraForBounds(bb,{padding,maxZoom:12});
  if(cam)atlas.easeTo({...opts,center:cam.center,zoom:cam.zoom});
 }
 if(!atlas.isZooming())refreshGeo();
}
// Red hexagonal de Mercator anclada al mundo. Se redondean las tres coordenadas
// cúbicas para que cada punto pertenezca a una sola celda incluso en los bordes.
function hexBins(list,z,metric){
 const radius=31/(512*2**(Math.round(z*2)/2));
 const cells=new Map(),root=Math.sqrt(3);
 for(const p of list){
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
 // Sólo agrupar botones que se taparían entre sí. Los números indican localidades.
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
  const v=members[0],group=members.length>1;
  const label=group?geoNum(members.length,'localidad','localidades'):v.name;
  const el=document.createElement('button');
  el.className='pin'+(group?' cluster':'')+(members.some(p=>p.id===chosen)?' active':'');
  el.setAttribute('aria-label','Ver '+label+(group?' · '+members.slice(0,3).map(p=>p.name).join(', '):''));
  const detail=heatOn&&members.some(p=>p[kind].length)?' · '+geoCount(members):'';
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
 const all=routeId?visited:geoFilter(),used=all.filter(p=>p[kind].length);
 sheet('Cómo leer el mapa','Geografía familiar','<p>El calor muestra '+geoCount(all)+' en '+geoNum(used.length,'localidad','localidades')+'.</p><p>Cada hexágono cuenta una vez a cada persona con un hecho en esa zona. Una persona puede figurar en varias zonas. <b>Nacimientos</b> incluye los lugares probables. Los destinos previstos y las menciones indirectas quedan fuera del cálculo.</p><p>Los números en los círculos verdes cuentan localidades cercanas. Tocá uno para acercarte. Los puntos representan localidades, nunca domicilios.</p>');
}
$('heatKey').innerHTML=heatBands.map(([v,c])=>'<span><i style="background:'+c+'"></i>'+v+(v===20?'+':'')+'</span>').join('');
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
 const bbox=[p.lon-.055,p.lat-.036,p.lon+.055,p.lat+.036].join(',');
 const frame=document.createElement('iframe');
 frame.title='OpenStreetMap · '+p.name;
 frame.src='https://www.openstreetmap.org/export/embed.html?bbox='+bbox+'&layer=mapnik&marker='+p.lat+','+p.lon;
 $('geocanvas').replaceChildren(frame);
}
function fallbackMap(){
 if(offlineAtlas)return;
 ready=false;offlineAtlas=true;
 if(atlas){atlas.remove();atlas=null}
 $('heatSwitch').hidden=$('atlasLegend').hidden=true;
 $('atlasStatus').hidden=false;$('atlasStatus').textContent='Sin capa vectorial. Explorá los lugares en la lista.';
 embedOSM(places[chosen>=0?chosen:0]);if($('townPanel').hidden)showTowns(geoFilter());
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
