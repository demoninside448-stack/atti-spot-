import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {groupOf} from './categories';
import {roadsFor} from './roads';
import {shopPin,userPin} from './mapMarkers';

// WebGL-independent worldwide tiles, with a bounded local fallback when needed.
export function startMap({el,location,offline,view,dark,trail,choose,popupEl,status,mini=false}){
  const m=L.map(el,{minZoom:3,maxZoom:20,preferCanvas:true,scrollWheelZoom:!mini})
    .setView(view?[view.center[1],view.center[0]]:[location.lat,location.lng],view?Math.round(view.zoom+1):14);
  const point=b=>[b.lat,b.lng];
  const size=new ResizeObserver(()=>m.invalidateSize({pan:false}));size.observe(el);
  m.attributionControl.addAttribution('&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors');
  if(!mini)L.control.scale({imperial:false,position:'bottomleft'}).addTo(m);
  const dots=L.layerGroup().addTo(m);
  let active=true,cleanup,selected=null,pin=null,gpsMarker=null,directLine=null;
  function clearSelection(){
    selected=null;m.stop();pin?.remove();pin=null;m.closePopup();
  }
  function select(b,animate=true){
    clearSelection();selected=b.id;
    const gr=groupOf(b),icon=document.createElement('span');
    icon.className='map-pin-selected';icon.style.setProperty('--pin-color',gr.color);icon.textContent=gr.icon;
    pin=L.marker(point(b),{title:b.name,zIndexOffset:1000,icon:L.divIcon({className:'attimap-marker',html:icon,iconSize:[38,38]})}).addTo(m);
    const show=()=>{if(active&&selected===b.id)L.popup({offset:[0,-20],maxWidth:260}).setLatLng(point(b)).setContent(popupEl(b)).openOn(m)};
    pin.on('click',show);
    if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&m.getCenter().distanceTo(point(b))>2){
      m.once('moveend',show);m.flyTo(point(b),Math.max(18,m.getZoom()),{duration:.42});
    }else{m.setView(point(b),Math.max(18,m.getZoom()),{animate:false});show()}
  }
  function showUser(coords,recenter=true){
    if(!gpsMarker)gpsMarker=L.marker(point(coords),{interactive:false,zIndexOffset:1200,icon:L.divIcon({className:'atti-marker-wrap',html:userPin(),iconSize:[20,20],iconAnchor:[10,10]})}).addTo(m);
    else gpsMarker.setLatLng(point(coords));
    if(recenter){clearSelection();m.setView(point(coords),17,{animate:false})}
  }
  function centerOn(coords,zoom=16){clearSelection();m.setView(point(coords),zoom+1,{animate:false})}
  function setRoute(route,fit=true){
    directLine?.remove();directLine=null;
    if(!route)return;
    directLine=L.polyline(route.points,{color:'#e54d10',weight:5,interactive:false,renderer:L.svg()}).addTo(m);
    if(fit)m.fitBounds(L.latLngBounds([point(route.origin),...route.points,point(route.shop)]),{paddingTopLeft:[40,32],paddingBottomRight:[55,42],maxZoom:17,animate:false});
  }
  function update(list){
    if(selected!=null&&!list.some(b=>b.id===selected))clearSelection();
    dots.clearLayers();
    for(const b of list){
      if(mini){
        L.marker(point(b),{interactive:false,icon:L.divIcon({className:'atti-marker-wrap',html:shopPin(b),iconSize:[24,24],iconAnchor:[12,12]})}).addTo(dots);
        continue;
      }
      L.circleMarker(point(b),{color:'#fff',weight:1.3,radius:5,fillColor:groupOf(b).color,fillOpacity:1})
        .on('click',()=>choose(b,true)).addTo(dots);
    }
  }
  if(trail){
    if(trail.points)L.polyline(trail.points,{color:'#e54d10',weight:5,interactive:false}).addTo(m);
    L.circleMarker(point(trail.origin),{radius:7,color:'#2964cd'}).bindTooltip('Start').addTo(m);
    trail.stops.forEach((b,i)=>L.marker(point(b),{icon:L.divIcon({className:'route-number',html:String(i+1),iconSize:[24,24]})}).on('click',()=>choose(b,true)).addTo(m));
    if(!view)m.fitBounds(trail.points||[point(trail.origin),...trail.stops.map(point)],{padding:[36,36],maxZoom:17});
  }
  let raster=null,rasterReady=false,localPending=false,localActive=false,localBounds=null,timer=null,outside=false;
  const showLocalStatus=()=>{
    if(rasterReady)return;
    const c=m.getCenter();
    outside=!!localBounds&&!localBounds.contains(c);
    status(localActive&&!outside?'local':'pins');
  };
  function removeLocal(){
    cleanup?.();cleanup=null;localActive=false;localBounds=null;
  }
  async function openLocal(){
    if(!active||rasterReady||localPending)return;
    if(localActive){showLocalStatus();return}
    if(location.id==='attur'){
      localPending=true;
      try{
        const {attachLocalAtturMap,atturBounds}=await import('./localMap');
        if(!active||rasterReady)return;
        if(!m.getPane('localMapPane'))m.createPane('localMapPane').style.zIndex='205';
        if(!m.getPane('localLabelPane'))m.createPane('localLabelPane').style.zIndex='208';
        cleanup=attachLocalAtturMap(m,dark);localBounds=L.latLngBounds(atturBounds());localActive=true;showLocalStatus();
      }catch{if(active&&!rasterReady)status('pins')}
      finally{localPending=false}
    }else if(!offline){
      // Preserve the original nearby-road fallback for other supported towns.
      localPending=true;status('roads');
      try{
        const roads=await roadsFor(location);
        if(!active||rasterReady)return;
        const layer=L.layerGroup().addTo(m);
        for(const major of [false,true]){
          const paths=roads.filter(r=>r.major===major).map(r=>r.points);
          if(paths.length)L.polyline(paths,{interactive:false,color:major?(dark?'#ffb46a':'#e7984a'):(dark?'#817970':'#c7bcb0'),weight:major?4:2}).addTo(layer).bringToBack();
        }
        const labels=new Set();
        for(const r of roads){
          if(!r.major||!r.name||labels.has(r.name)||labels.size>=10)continue;
          const mid=r.points[Math.floor(r.points.length/2)];if(m.distance(mid,point(location))>3000)continue;
          const span=document.createElement('span');span.textContent=r.name;
          L.tooltip({permanent:true,direction:'center',className:'road-label',pane:'overlayPane'}).setLatLng(mid).setContent(span).addTo(layer);labels.add(r.name);
        }
        cleanup=()=>layer.remove();localBounds=L.latLng(location.lat,location.lng).toBounds(10000);localActive=roads.length>0;showLocalStatus();
      }catch{if(active&&!rasterReady)status('pins')}
      finally{localPending=false}
    }else status('pins');
  }
  function noTiles(){if(!active)return;rasterReady=false;openLocal()}
  if(!offline){
    // Ordinary interactive view only: no bulk downloads, no prefetch/offline
    // caching. Browser caching, normal Referer and visible attribution remain.
    status('raster-loading');
    m.createPane('attiRasterPane').style.zIndex='200';
    if(dark)m.getPane('attiRasterPane').style.filter='invert(1) hue-rotate(180deg) brightness(.82) saturate(.7)';
    raster=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{pane:'attiRasterPane',maxNativeZoom:19,maxZoom:20,keepBuffer:1,updateWhenIdle:true,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'});
    let loaded=0;
    raster.on('loading',()=>{loaded=0;clearTimeout(timer);timer=setTimeout(noTiles,8000);});
    raster.on('tileload',()=>{if(!active)return;loaded++;rasterReady=true;removeLocal();clearTimeout(timer);status('raster')});
    raster.on('load',()=>{if(!active)return;clearTimeout(timer);if(!loaded)noTiles()});
    raster.addTo(m);
    timer=setTimeout(()=>{if(!rasterReady)noTiles()},8000);
  }else openLocal();
  m.on('moveend',()=>{if(!rasterReady&&localActive)showLocalStatus()});
  return {update,select,clearSelection,showUser,centerOn,setRoute,view:()=>({center:[m.getCenter().lng,m.getCenter().lat],zoom:m.getZoom()-1}),
    destroy(){active=false;clearTimeout(timer);size.disconnect();removeLocal();m.remove()}};
}
