import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {groupOf} from './categories';
import {roadsFor} from './roads';
import {shopPin,userPin} from './mapMarkers';

// This module and its renderer run only if online maps are disabled or unavailable.
export function startMap({el,location,offline,view,dark,trail,choose,popupEl,status,mini=false}){
  const m=L.map(el,{minZoom:3,maxZoom:20,preferCanvas:true,scrollWheelZoom:!mini})
    .setView(view?[view.center[1],view.center[0]]:[location.lat,location.lng],view?Math.round(view.zoom+1):14);
  const point=b=>[b.lat,b.lng];
  const size=new ResizeObserver(()=>m.invalidateSize({pan:false}));size.observe(el);
  m.attributionControl.addAttribution('&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors');
  if(!mini)L.control.scale({imperial:false,position:'bottomleft'}).addTo(m);
  const dots=L.layerGroup().addTo(m);
  let active=true,cleanup,selected=null,pin=null,gpsMarker=null;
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
  if(location.id==='attur'){
    m.createPane('localMapPane').style.zIndex='205';m.createPane('localLabelPane').style.zIndex='208';
    import('./localMap').then(({attachLocalAtturMap})=>{
      if(!active)return;cleanup=attachLocalAtturMap(m,dark);status('local');
    }).catch(()=>{if(active)status('pins')});
  }else if(!offline){
    status('roads');
    roadsFor(location).then(roads=>{
      if(!active)return;
      for(const major of [false,true]){
        const paths=roads.filter(r=>r.major===major).map(r=>r.points);
        if(paths.length)L.polyline(paths,{interactive:false,color:major?(dark?'#ffb46a':'#e7984a'):(dark?'#817970':'#c7bcb0'),weight:major?4:2}).addTo(m).bringToBack();
      }
      const labels=new Set();
      for(const r of roads){
        if(!r.major||!r.name||labels.has(r.name)||labels.size>=10)continue;
        const mid=r.points[Math.floor(r.points.length/2)];if(m.distance(mid,point(location))>3000)continue;
        const span=document.createElement('span');span.textContent=r.name;
        L.tooltip({permanent:true,direction:'center',className:'road-label',pane:'overlayPane'}).setLatLng(mid).setContent(span).addTo(m);
        labels.add(r.name);
      }
      status('local');
    }).catch(()=>{if(active)status('pins')});
  }else status('pins');
  return {update,select,clearSelection,showUser,centerOn,view:()=>({center:[m.getCenter().lng,m.getCenter().lat],zoom:m.getZoom()-1}),
    destroy(){active=false;size.disconnect();cleanup?.();m.remove()}};
}
