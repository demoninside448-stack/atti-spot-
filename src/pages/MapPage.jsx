import {usePlan} from '../Planner';import {useSearchParams} from 'react-router-dom';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import {roadsFor} from '../directory/roads.js';
import {useTheme} from '../ThemeContext.jsx';
import 'leaflet/dist/leaflet.css';
import { byCategories, mapGroups, allMapCategories, groupOf, categoryLabels, matches } from '../directory/index.js';
import { hasCoords } from '../directory/normalize.js';
import { useAppLocation } from '../LocationContext.jsx';
import { useDirectory } from '../DirectoryContext.jsx';
import { SearchBar, Empty } from '../components/Cards.jsx';
import DataBanner from '../components/DataBanner.jsx';

// Keep a generous click target around each small dot. Only the chosen place
// gets the full emoji marker, so densely packed businesses remain readable.
export const pinIcon = (g, on) => L.divIcon({
  className: 'attimap-marker',
  html: on
    ? `<div class="map-pin-selected" style="--pin-color:${g.color}">${g.icon}</div>`
    : `<div class="map-pin-dot" style="--pin-color:${g.color}"></div>`,
  iconSize: on ? [38,38] : [22,22],
  iconAnchor: on ? [19,19] : [11,11],
});
function popupEl(b) {
  const d = document.createElement('div'); d.className = 'place-popup';
  const t = document.createElement('strong'); t.textContent = b.name;
  const category = document.createElement('div'); category.className = 'place-popup-category'; category.textContent=categoryLabels(b).join(' · ');
  d.append(t,category);
  if(b.address) {const address=document.createElement('div'); address.className='place-popup-address'; address.textContent=b.address; d.append(address);}
  if(b.source==='Demo') {const label=document.createElement('div');label.textContent='Demo listing';d.append(label);}
  const a = document.createElement('a'); a.href = '#/business/' + encodeURIComponent(b.id); a.className='popup-details';a.textContent = 'View details →'; d.append(a);
  if(b.source==='IndiaRestros' && b.sourceUrl) {
    const source=document.createElement('a'); source.href=b.sourceUrl;source.target='_blank';source.rel='noopener noreferrer';
    source.className='popup-source';source.textContent='Restaurant data: IndiaRestros';d.append(source);
  }
  return d;
}
function PlaceRow({b,selected,onSelect,rowRef}) {
  const g=groupOf(b);
  return <li ref={rowRef} className={'map-place'+(selected?' selected':'')}>
    <button className="map-place-main" type="button" aria-pressed={selected} onClick={()=>onSelect(b)}>
      <span className="map-list-icon" style={{'--pin-color':g.color}} aria-hidden="true">{selected ? g.icon : <span/>}</span>
      <span className="map-place-copy">
        <strong>{b.name}</strong>
        <span className="map-place-category">{categoryLabels(b).join(' · ')}</span>
        {b.address && <span className="map-place-address">{b.address}</span>}
      </span>
      <span className="map-place-arrow" aria-hidden="true">›</span>
    </button>
    <div className="map-place-meta">
      {b.source==='IndiaRestros' && b.sourceUrl ? <a href={b.sourceUrl} target="_blank" rel="noopener noreferrer">IndiaRestros</a>
        : <span>{b.source==='Demo'?'Demo':b.source==='Manual'?'Manually added':'OpenStreetMap'}</span>}
      {selected && <Link className="map-place-details" to={'/business/'+b.id}>View details →</Link>}
    </div>
  </li>;
}

export default function MapPage() {
  const {route,offline}=usePlan(),[params]=useSearchParams(),trail=params.get('trail')&&route;
  const { location, locateMe, geo } = useAppLocation(); const dir = useDirectory();
  const [q,setQ]=useState(''), [group,setGroup]=useState('All'), [sel,setSel]=useState(null);
  const el=useRef(null), map=useRef(null), layer=useRef(null), markers=useRef(new Map()), rows=useRef(new Map());
  const {dark}=useTheme();
  const [baseState,setBaseState]=useState('loading'),[roadState,setRoadState]=useState('idle'),[localReady,setLocalReady]=useState(false),[retry,setRetry]=useState(0);
  const focused=useRef(null), selectionVersion=useRef(0);
  const g=mapGroups.find(x=>x.id===group);
  const list=useMemo(()=>trail?trail.stops:byCategories(dir.businesses,g?g.categories:allMapCategories)
    .filter(b=>hasCoords(b)&&matches(q,b.name,categoryLabels(b).join(' '),b.address,b.locality)),[dir.businesses,g,q,trail]);

  const focusPlace=useCallback((b,fromMap=false)=>{
    const m=map.current; if(!m)return;
    const version=++selectionVersion.current;
    m.stop(); m.closePopup();
    focused.current=b.id;setSel(b.id);
    markers.current.forEach(({mk,gr},id)=>{
      const selected=id===b.id;mk.setIcon(pinIcon(gr,selected));mk.setZIndexOffset(selected?1000:0);
    });
    if(fromMap)rows.current.get(b.id)?.scrollIntoView({block:'nearest',behavior:'auto'});
    const point=L.latLng(b.lat,b.lng), zoom=Math.max(m.getZoom(),18);
    const reveal=()=>{
      if(selectionVersion.current!==version || map.current!==m || focused.current!==b.id)return;
      L.popup({offset:[0,-21],maxWidth:260}).setLatLng(point).setContent(popupEl(b)).openOn(m);
    };
    const prefersReduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(prefersReduced || (m.getZoom()===zoom&&m.getCenter().distanceTo(point)<2)) {
      m.setView(point,zoom,{animate:false});reveal();
    } else {
      m.once('moveend',reveal);m.flyTo(point,zoom,{duration:.65});
    }
  },[]);

  // Set up the map once; always remove it on route changes.
  useEffect(()=>{
    if(map.current)return undefined;
    const m=L.map(el.current).setView([location.lat,location.lng],14);
    // The standalone review can be opened without network access. The grid uses
    // Leaflet's genuine projected coordinates, without inventing road geometry.
    const CoordinateGrid = L.GridLayer.extend({
      createTile(coords) {
        const tile=L.DomUtil.create('div','preview-coordinate-tile');
        const corner=m.unproject(L.point(coords.x*256,coords.y*256),coords.z);
        tile.textContent=corner.lat.toFixed(3)+'° N, '+corner.lng.toFixed(3)+'° E';
        return tile;
      }
    });
    new CoordinateGrid({tileSize:256,maxZoom:19,zIndex:0}).addTo(m);
    // Keep vector tiles above the coordinate grid and below all business markers.
    m.createPane('localMapPane').style.zIndex='205';
    m.createPane('localLabelPane').style.zIndex='208';
    m.createPane('streetPane').style.zIndex='210';
    m.attributionControl.addAttribution('&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors');
    L.control.scale({imperial:false,position:'bottomleft'}).addTo(m);
    layer.current=L.layerGroup().addTo(m); map.current=m;
    const ro=typeof ResizeObserver==='function'?new ResizeObserver(()=>m.invalidateSize()):null;
    ro?.observe(el.current);
    const delayed=setTimeout(()=>m.invalidateSize(),150);
    return ()=>{++selectionVersion.current;clearTimeout(delayed);ro?.disconnect();m.remove();map.current=null;layer.current=null;markers.current.clear();};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(()=>{
    ++selectionVersion.current;focused.current=null;setSel(null);
    map.current?.stop();map.current?.closePopup();map.current?.setView([location.lat,location.lng],14);
  },[location.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Street map uses OpenFreeMap, not the restricted OSM public raster tile service.
  // The existing pins remain interactive immediately, even during loading/errors.
  useEffect(()=>{
    const m=map.current;if(!m)return;
    let active=true, expired=false, baseLayer=null, timer;
    const dispose=()=>{
      if(baseLayer&&m.hasLayer(baseLayer))m.removeLayer(baseLayer);
      baseLayer=null;
    };
    if(offline){setBaseState('offline');return;}
    setBaseState('loading');
    const fail=()=>{
      if(!active||expired)return;
      expired=true;clearTimeout(timer);dispose();setBaseState('error');
    };
    timer=setTimeout(fail,35000);
    import('../directory/basemap.js').then(({attachStreetMap})=>{
      if(!active||expired)return;
      try{
        baseLayer=attachStreetMap(m,dark);
        const gl=baseLayer.getMaplibreMap();
        baseLayer.getContainer().style.visibility='hidden';
        let loaded=false, initialError=false;
        const markReady=()=>{if(!active||!baseLayer||loaded)return;loaded=true;baseLayer.getContainer().style.visibility='visible';clearTimeout(timer);setBaseState('ready');};
        // Display real street geometry as soon as it renders; glyphs can arrive later.
        gl.on('render',()=>{
          if(!active||loaded||!baseLayer)return;
          try{if(gl.queryRenderedFeatures().some(f=>f.sourceLayer==='transportation'||f.sourceLayer==='waterway'||f.sourceLayer==='place'))markReady();}catch{}
        });
        gl.once('load',()=>{
          if(!active||!baseLayer)return;
          // A partially loaded background alone is not a usable street map.
          if(initialError&&!gl.queryRenderedFeatures().length){fail();return;}
          markReady();
        });
        // A failed style or initial tile request must not be called a working map.
        gl.on('error',e=>{
          if(active&&!loaded&&e.error){
            initialError=true;
            // Let other initial tiles finish; timeout provides a bounded fallback.
          }
        });
        gl.on('webglcontextlost',fail);
      }catch{fail();}
    }).catch(fail);
    return ()=>{active=false;clearTimeout(timer);dispose();};
  },[location.id,dark,retry,offline]);

  // Keep a genuine local street map available immediately for Attur, including
  // low-data mode; never make users wait for external tiles to see the roads.
  useEffect(()=>{
    const m=map.current;if(!m)return;
    if(location.id!=='attur'){setLocalReady(false);return;}
    let active=true,dispose;
    import('../directory/localMap.js').then(({attachLocalAtturMap})=>{
      if(!active)return;dispose=attachLocalAtturMap(m,dark);setLocalReady(true);
    }).catch(()=>{if(active)setLocalReady(false);});
    return ()=>{active=false;dispose?.();};
  },[location.id,dark]);

  useEffect(()=>{
    const m=map.current;if(!m)return;
    if(baseState!=='error'||offline||location.id==='attur'){setRoadState('idle');return;}
    const group=L.layerGroup().addTo(m), renderer=L.canvas({padding:.25}).addTo(m);
    let active=true;setRoadState('loading');
    roadsFor(location).then(roads=>{
      if(!active)return;
      for(const major of [false,true]){
        const paths=roads.filter(r=>r.major===major).map(r=>r.points);
        if(!paths.length)continue;
        L.polyline(paths,{renderer,interactive:false,color:major?(dark?'#ffb46a':'#e7984a'):(dark?'#817970':'#c7bcb0'),weight:major?4:2}).addTo(group);
      }
      const names=new Set();
      for(const r of roads){
        if(!r.major||!r.name||names.has(r.name)||names.size>=10)continue;
        const mid=r.points[Math.floor(r.points.length/2)];
        if(m.distance(mid,[location.lat,location.lng])>3000)continue;
        const label=document.createElement('span');label.textContent=r.name;
        L.tooltip({permanent:true,direction:'center',className:'road-label',pane:'overlayPane'}).setLatLng(mid).setContent(label).addTo(group);names.add(r.name);
      }
      setRoadState('ready');
    }).catch(()=>{if(active)setRoadState('error')});
    return ()=>{active=false;group.remove();renderer.remove()};
  },[location,retry,dark,offline,baseState]);

  // Rebuild only when filtering/data changes; preserve the selected pin as data arrives.
  useEffect(()=>{
    const lg=layer.current;if(!lg)return;
    lg.clearLayers();markers.current.clear();
    if(focused.current && !list.some(b=>b.id===focused.current)){
      ++selectionVersion.current;focused.current=null;setSel(null);map.current?.stop();map.current?.closePopup();
    }
    list.forEach(b=>{
      const gr=groupOf(b),on=focused.current===b.id;
      const mk=L.marker([b.lat,b.lng],{icon:pinIcon(gr,on),title:b.name,alt:b.name,keyboard:true,zIndexOffset:on?1000:0});
      mk.on('click',()=>focusPlace(b,true));lg.addLayer(mk);markers.current.set(b.id,{mk,gr});
    });
  },[list,focusPlace]);

  useEffect(()=>{
    const m=map.current;if(!trail||!m)return;
    const layer=L.layerGroup().addTo(m);
    const pt=b=>[b.lat,b.lng];
    if(trail.points)L.polyline(trail.points,{color:'#e54d10',weight:5}).addTo(layer);
    L.circleMarker(pt(trail.origin),{radius:7,color:'#2964cd'}).bindTooltip('Start').addTo(layer)
    trail.stops.forEach((b,i)=>L.marker(pt(b),{icon:L.divIcon({className:'route-number',html:String(i+1)}),interactive:false}).addTo(layer))
    m.fitBounds(trail.points||[pt(trail.origin),...trail.stops.map(pt)],{padding:[36,36],maxZoom:17})
    return ()=>layer.remove()
  },[trail])
  return <section className="mapwrap">
    <aside className="mapside" aria-label="Places on the map">
      <div className="map-controls">
        <div className="map-heading"><h1>Map: {location.name}</h1><span className="map-count">{list.length} places</span></div>
        {trail?<div className="panel"><strong>{trail.points?(trail.distance/1000).toFixed(1)+' km · '+Math.ceil(trail.time/60)+' min driving':'Routing unavailable · stops only'}</strong><p>{trail.stops.map(b=>b.name).join(' → ')}</p><Link to="/bucket">Edit stops</Link> · <a target="_blank" rel="noreferrer" href={'https://www.google.com/maps/dir/'+[trail.origin,...trail.stops].map(b=>b.lat+','+b.lng).join('/')}>Directions ↗</a></div>:<><SearchBar label="map" value={q} onChange={setQ} placeholder="Search places by name…" />
        <div className="map-toolbar">
          <label className="sr" htmlFor="map-category">Filter map category</label>
          <select id="map-category" value={group} onChange={e=>setGroup(e.target.value)}>
            <option value="All">All categories</option>
            {mapGroups.filter(x=>!["shopping","retail"].includes(x.id)).map(x=><option key={x.id} value={x.id}>{x.icon} {x.label}</option>)}
          </select>
          <button className="map-locate" onClick={locateMe} disabled={geo.status==='loading'}>📍 My location</button>
        </div>
        </>}<div className="map-hint"><span className="map-hint-dot" aria-hidden="true"/> Tap a dot or place to explore.</div>
        <details className="map-source-status"><summary>Data sources & status</summary><DataBanner/></details>
        {geo.message && <p className="small" role="status">{geo.message}</p>}
        <div className="preview-map-status" role="status">
          {baseState==='ready'?'Street map · OpenFreeMap':localReady?(offline?'Attur local map · low data mode':baseState==='loading'?'Attur local map · loading online map…':'Attur local map · online map unavailable'):offline?'Low data mode · pins only':baseState==='loading'?'Loading street map…':roadState==='loading'?'Street map unavailable · loading local roads…':roadState==='ready'?'Local roads · 5 km area':'Street map unavailable · pins only'}
          <div className="preview-map-actions">
            {!offline&&baseState==='error' && <button className="chip" onClick={()=>setRetry(n=>n+1)}>Retry map</button>}
            <a href={'https://www.openstreetmap.org/#map=15/'+(list.find(b=>b.id===sel)?.lat??location.lat)+'/'+(list.find(b=>b.id===sel)?.lng??location.lng)} target="_blank" rel="noopener noreferrer">Open street map ↗</a>
          </div>
        </div>
      </div>
      <div className="map-results">
        {dir.status==='loading'&&!list.length?<p className="empty">Loading places…</p>:
          list.length?<ul className="map-place-list">{list.map(b=><PlaceRow key={b.id} b={b} selected={b.id===sel} onSelect={focusPlace} rowRef={node=>{if(node)rows.current.set(b.id,node);else rows.current.delete(b.id);}}/>)}</ul>:
            <Empty text={`No places match in ${location.name}.`}/>}
      </div>
    </aside>
    <div className={"preview-map-surface "+(baseState==='ready'||roadState==='ready'||localReady?'ready':'')}>
      <div className="map" ref={el} role="region" aria-label={`Map of ${location.name}`}/>
      <div className="preview-map-overlay">{location.name} · {baseState==='ready'?'Street map':localReady?'Local street map':baseState==='loading'?'Loading map…':roadState==='ready'?'Local roads':'Pin preview'}</div>
    </div>
  </section>;
}
