import L from 'leaflet';
import snapshot from './attur-map.json';

// Small, real local map snapshot derived from OpenStreetMap/OpenFreeMap.
// It is not a world map or live navigation data. No network required.
const attr = '<a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a>';
const snapshotAttr='Attur map snapshot · 20 Dec 2026';
export function atturBounds(){
  let minLat=Infinity,minLng=Infinity,maxLat=-Infinity,maxLng=-Infinity;
  const visit=coords=>{
    if(typeof coords?.[0]==='number'){
      minLng=Math.min(minLng,coords[0]);maxLng=Math.max(maxLng,coords[0]);
      minLat=Math.min(minLat,coords[1]);maxLat=Math.max(maxLat,coords[1]);
    }else if(Array.isArray(coords))coords.forEach(visit);
  };
  snapshot.features.features.forEach(f=>visit(f.geometry.coordinates));
  return [[minLat,minLng],[maxLat,maxLng]];
}
export function attachLocalAtturMap(map,dark) {
  const local=L.layerGroup().addTo(map);
  const renderer=L.canvas({pane:'localMapPane',padding:.4}).addTo(map);
  const styleFor=({properties:{kind,cls}})=>{
    if(kind==='water')return {color:dark?'#567d9c':'#82b8d0',weight:1,fillColor:dark?'#395a75':'#b7e1ef',fillOpacity:1};
    if(kind==='waterway')return {color:dark?'#699bb9':'#8bc2d9',weight:cls==='river'?3:1,opacity:.9};
    if(kind==='landcover'||kind==='landuse')return {stroke:false,fillColor:dark?'#43443e':'#e5e5d9',fillOpacity:.7};
    if(cls==='rail')return {color:dark?'#aaa59e':'#888782',weight:2,dashArray:'5 4',opacity:.8};
    const major=['motorway','trunk','primary'].includes(cls);
    const mid=['secondary','tertiary'].includes(cls);
    return {color:major?(dark?'#dcb784':'#e1a16e'):mid?(dark?'#a79d8d':'#c9b69c'):(dark?'#807b73':'#c9c5bc'),weight:major?5:mid?3:1.6,opacity:1,lineCap:'round',lineJoin:'round'};
  };
  const order=f=>f.properties.kind==='landcover'||f.properties.kind==='landuse'?0:f.properties.kind==='water'?1:f.properties.kind==='waterway'?2:3;
  const features=[...snapshot.features.features].sort((a,b)=>order(a)-order(b));
  L.geoJSON(features,{renderer,pane:'localMapPane',interactive:false,style:styleFor}).addTo(local);
  const labels=L.layerGroup().addTo(local);
  function refreshLabels(){
    labels.clearLayers();
    const centers=[], viewport=map.getSize(), center=map.getCenter(), zoom=map.getZoom();
    const sorted=[...snapshot.labels].sort((a,b)=>(a.name==='Attur'?-100000:a.kind==='place'?-2000:0)+center.distanceTo([a.pos[1],a.pos[0]])-((b.name==='Attur'?-100000:b.kind==='place'?-2000:0)+center.distanceTo([b.pos[1],b.pos[0]])));
    for(const l of sorted){
      const pos=[l.pos[1],l.pos[0]],p=map.latLngToContainerPoint(pos);
      if(p.x<50||p.y<35||p.x>viewport.x-50||p.y>viewport.y-35)continue;
      if(centers.some(pt=>Math.abs(pt.x-p.x)<(zoom>=16?105:145)&&Math.abs(pt.y-p.y)<33))continue;
      const label=document.createElement('span');label.textContent=l.name;
      L.tooltip({permanent:true,direction:'center',pane:'localLabelPane',className:'local-street-label '+l.kind,interactive:false,opacity:1}).setLatLng(pos).setContent(label).addTo(labels);
      centers.push(p);if(centers.length>=20)break;
    }
  }
  refreshLabels();map.on('moveend zoomend resize',refreshLabels);
  map.attributionControl.addAttribution(attr);map.attributionControl.addAttribution(snapshotAttr);
  return ()=>{map.off('moveend zoomend resize',refreshLabels);local.remove();renderer.remove();map.attributionControl.removeAttribution(attr);map.attributionControl.removeAttribution(snapshotAttr);};
}
