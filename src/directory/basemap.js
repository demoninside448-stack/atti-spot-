import {Map as GLMap, Marker, Popup, NavigationControl, ScaleControl, LngLatBounds} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {groupOf} from './categories';
import {shopPin,userPin} from './mapMarkers';

const point=b=>[b.lng,b.lat];
const collection=features=>({type:'FeatureCollection',features});
const feature=(geometry,properties={})=>({type:'Feature',geometry,properties});
const asPoint=b=>({type:'Point',coordinates:point(b)});

// Use a single WebGL camera for streets, route lines and the whole shop layer.
export function startMap({el,location,dark,view,trail,choose,popupEl,status,fail,mini=false}){
  const map=new GLMap({
    container:el,center:view?.center||point(location),zoom:view?.zoom??13,
    minZoom:2,maxZoom:19,dragRotate:false,touchPitch:false,pitchWithRotate:false,
    style:'https://tiles.openfreemap.org/styles/'+(dark?'dark':'liberty'),
    pixelRatio:Math.min(devicePixelRatio||1,1.5),fadeDuration:0,
    renderWorldCopies:false,refreshExpiredTiles:true,scrollZoom:!mini,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new NavigationControl({showCompass:false}),'top-left');
  if(!mini)map.addControl(new ScaleControl({unit:'metric'}),'bottom-left');
  let alive=true,initialized=false,ready=false,selected=null,popup=null,highlight=null;
  let records=new Map(),currentList=[],pendingFocus=null,lastFingerprint='',miniMarker=null,gpsMarker=null,directRoute=null,fitDirect=false,tileErrors=0,lastError=0;
  const stops=[],size=new ResizeObserver(()=>{if(alive)map.resize()});
  size.observe(el);
  const timer=setTimeout(()=>{if(alive&&!ready)fail()},mini?6500:15000);
  function markReady(){
    if(!alive||ready||!initialized)return;
    ready=true;clearTimeout(timer);status('ready');
  }
  map.on('webglcontextlost',fail);
  map.on('error',e=>{
    if(!alive)return;
    if(!initialized||(!ready&&!e.tile&&e.sourceId==='openmaptiles')){fail();return}
    // If tiles stop loading after moving outside the initial area, recover with
    // the independent raster renderer rather than leaving an empty canvas.
    if(e.tile||e.sourceId==='openmaptiles'){
      const now=Date.now();tileErrors=now-lastError<5000?tileErrors+1:1;lastError=now;
      if(tileErrors>=3)fail();
    }
  });
  // Only check for the first usable street tile, never scan rendered features every frame.
  function checkTile(e){
    if(initialized&&e.sourceId==='openmaptiles'&&e.tile?.state==='loaded'){tileErrors=0;if(!ready)markReady()}
  }
  map.on('sourcedata',checkTile);
  map.once('idle',()=>{
    if(!ready&&initialized&&map.getSource('openmaptiles')&&
      map.querySourceFeatures('openmaptiles',{sourceLayer:'transportation'}).length)markReady();
  });
  function clearSelection(){
    pendingFocus=null;selected=null;map.stop();popup?.remove();highlight?.remove();
    popup=null;highlight=null;
  }
  function select(b,animate=true){
    if(!initialized){pendingFocus={b,animate};return}
    clearSelection();selected=b.id;
    const gr=groupOf(b), icon=document.createElement('button');
    icon.type='button';icon.className='map-pin-selected';icon.style.setProperty('--pin-color',gr.color);
    icon.textContent=gr.icon;icon.setAttribute('aria-label',b.name);
    icon.onclick=e=>{e.stopPropagation();choose(b,true)};
    highlight=new Marker({element:icon}).setLngLat(point(b)).addTo(map);
    const compact=el.clientHeight<430;
    popup=new Popup({offset:23,maxWidth:compact?'238px':'260px',anchor:compact?'bottom':undefined,focusAfterOpen:false,closeOnClick:true})
      .setLngLat(point(b)).setDOMContent(popupEl(b));
    const show=()=>{if(alive&&selected===b.id&&popup)popup.addTo(map)};
    const opts={center:point(b),zoom:Math.max(map.getZoom(),17),offset:compact?[0,Math.round(el.clientHeight*.29)]:[0,0]};
    if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){map.easeTo({...opts,duration:0});show()}
    else {map.once('moveend',show);map.easeTo({...opts,duration:420})}
  }
  function showUser(coords,recenter=true){
    if(!gpsMarker)gpsMarker=new Marker({element:userPin()}).setLngLat(point(coords)).addTo(map);
    else gpsMarker.setLngLat(point(coords));
    if(recenter){clearSelection();map.jumpTo({center:point(coords),zoom:16});}
  }
  function centerOn(coords,zoom=16){clearSelection();map.jumpTo({center:point(coords),zoom})}
  function update(list){
    if(mini){
      miniMarker?.remove();miniMarker=list[0]?new Marker({element:shopPin(list[0])}).setLngLat(point(list[0])).addTo(map):null;
      return;
    }
    currentList=list;records=new Map(list.map(b=>[String(b.id),b]));
    if(selected!=null&&!records.has(String(selected)))clearSelection();
    if(pendingFocus&&!records.has(String(pendingFocus.b.id)))pendingFocus=null;
    if(!initialized)return;
    const key=JSON.stringify(list.map(b=>[b.id,b.lat,b.lng,groupOf(b).color]));
    if(lastFingerprint===key)return;
    lastFingerprint=key;
    map.getSource('atti-places').setData(collection(list.map(b=>feature(asPoint(b),{key:String(b.id),color:groupOf(b).color}))));
  }
  function setRoute(route,fit=true){
    directRoute=route;fitDirect=fit;
    if(!initialized)return;
    const coords=route?.points?.map(([lat,lng])=>[lng,lat])||[];
    const data=collection(coords.length>1?[feature({type:'LineString',coordinates:coords})]:[]);
    if(map.getSource('atti-direct-route'))map.getSource('atti-direct-route').setData(data);
    else if(route){
      map.addSource('atti-direct-route',{type:'geojson',data});
      map.addLayer({id:'atti-direct-route',type:'line',source:'atti-direct-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#e54d10','line-width':5}});
    }
    if(route&&fit){
      const bounds=new LngLatBounds();[point(route.origin),...coords,point(route.shop)].forEach(p=>bounds.extend(p));
      map.fitBounds(bounds,{padding:{top:32,bottom:42,left:40,right:55},maxZoom:16,duration:0});
    }
    fitDirect=false;
  }
  function plotRoute(){
    if(!trail)return;
    const coords=trail.points?.map(([lat,lng])=>[lng,lat])||[];
    if(coords.length>1){
      map.addSource('atti-path',{type:'geojson',data:feature({type:'LineString',coordinates:coords})});
      map.addLayer({id:'atti-path',type:'line',source:'atti-path',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#e54d10','line-width':5}});
    }
    const bounds=new LngLatBounds();coords.forEach(c=>bounds.extend(c));
    [trail.origin,...trail.stops].forEach((b,i)=>{
      bounds.extend(point(b));
      const btn=document.createElement(i?'button':'span');
      btn.className=i?'route-number':'route-origin';
      btn.title=i?b.name:'Start';btn.textContent=i?String(i):'';
      if(i){btn.type='button';btn.setAttribute('aria-label',i+'. '+b.name);btn.onclick=e=>{e.stopPropagation();choose(b,true)}}
      stops.push(new Marker({element:btn}).setLngLat(point(b)).addTo(map));
    });
    if(!view)map.fitBounds(bounds,{padding:45,maxZoom:16,duration:0});
  }
  map.once('style.load',()=>{
    if(!alive)return;
    if(dark){
        const apply=(id,key,value)=>{if(map.getLayer(id))map.setPaintProperty(id,key,value);};
        apply('background','background-color','#34312e');
        apply('water','fill-color','#395a75');apply('waterway','line-color','#699bb9');
        apply('landuse_residential','fill-color','#403a34');
        apply('landcover_wood','fill-pattern',null);apply('landcover_wood','fill-color','#454641');
        apply('landuse_park','fill-color','#454641');
        apply('building','fill-color','#45413c');apply('building','fill-outline-color','#56504a');
        for(const id of ['highway_minor','highway_path','highway_major_subtle','highway_motorway_subtle'])apply(id,'line-color','#8e867d');
        for(const id of ['highway_major_casing','highway_motorway_casing'])apply(id,'line-color','#62574c');
        for(const id of ['highway_major_inner','highway_motorway_inner'])apply(id,'line-color','#d0ae81');
        for(const id of ['railway','railway_minor','railway_transit'])apply(id,'line-color','#96918c');
        for(const l of map.getStyle().layers){
          if(l.type==='symbol'&&['place','transportation_name','water_name'].includes(l['source-layer'])){
            apply(l.id,'text-color','#dfd3c5');apply(l.id,'text-halo-color','#34312e');apply(l.id,'text-halo-width',1);
          }
        }
    }
    // Atti supplies its own points of interest. Leave road names and town labels visible.
    for(const item of map.getStyle().layers){
      if(item['source-layer']==='poi')map.setLayoutProperty(item.id,'visibility','none');
    }
    map.addSource('atti-places',{type:'geojson',data:collection([]),maxzoom:14});
    map.addLayer({id:'atti-shops',source:'atti-places',type:'circle',paint:{
      'circle-radius':5,'circle-color':['get','color'],'circle-stroke-width':1.25,'circle-stroke-color':'#fff'
    }});
    initialized=true;if(mini){if(directRoute)setRoute(directRoute,fitDirect);return}plotRoute();update(currentList);
    if(pendingFocus)select(pendingFocus.b,pendingFocus.animate);
    map.on('click',e=>{
      const {x,y}=e.point;
      const hits=map.queryRenderedFeatures([[x-11,y-11],[x+11,y+11]],{layers:['atti-shops']});
      let nearest=null,distance=Infinity;
      for(const hit of hits){
        const b=records.get(hit.properties.key);if(!b)continue;
        const d=map.project(point(b)).dist(e.point);
        if(d<distance){nearest=b;distance=d}
      }
      if(nearest)choose(nearest,true);
    });
  });
  return {update,select,clearSelection,showUser,centerOn,setRoute,
    view:()=>({center:map.getCenter().toArray(),zoom:map.getZoom()}),
    destroy(){alive=false;clearTimeout(timer);size.disconnect();clearSelection();miniMarker?.remove();gpsMarker?.remove();stops.forEach(s=>s.remove());map.remove()}
  };
}
