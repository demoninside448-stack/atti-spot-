import {usePlan} from '../Planner';import {useSearchParams} from 'react-router-dom';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';


import {useTheme} from '../ThemeContext.jsx';

import { byCategories, mapGroups, allMapCategories, groupOf, categoryLabels, matches } from '../directory/index.js';
import { hasCoords } from '../directory/normalize.js';
import { useAppLocation } from '../LocationContext.jsx';
import { useDirectory } from '../DirectoryContext.jsx';
import { SearchBar, Empty } from '../components/Cards.jsx';
import DataBanner from '../components/DataBanner.jsx';
import useMapLocation from '../components/useMapLocation';
import {LocateIcon} from '../components/VenueMap';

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
    source.className='popup-source';source.textContent='Data source';source.title='Restaurant data source: IndiaRestros';d.append(source);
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
      {b.source==='IndiaRestros' && b.sourceUrl ? <a href={b.sourceUrl} target="_blank" rel="noopener noreferrer" title="Restaurant data source: IndiaRestros">Data source</a>
        : <span>{b.source==='Demo'?'Demo':b.source==='Manual'?'Manually added':'OpenStreetMap'}</span>}
      {selected && <Link className="map-place-details" to={'/business/'+b.id}>View details →</Link>}
    </div>
  </li>;
}

export default function MapPage() {
  const {route,offline}=usePlan(),[params]=useSearchParams(),trail=params.get('trail')&&route;
  const { location } = useAppLocation(); const dir = useDirectory();
  const [q,setQ]=useState(''), [group,setGroup]=useState('All'), [sel,setSel]=useState(null);
  const el=useRef(null),engine=useRef(null),rows=useRef(new Map());
  const latest=useRef([]),selected=useRef(null),camera=useRef(null),pending=useRef(false);
  const {dark}=useTheme();
  const gps=useRef(null),pendingGps=useRef(false);
  const onLocated=useCallback(coords=>{
    gps.current=coords;selected.current=null;pending.current=false;setSel(null);
    pendingGps.current=!engine.current;engine.current?.showUser(coords,true);
  },[]);
  const geo=useMapLocation(onLocated);
  const [state,setState]=useState('loading'),[retry,setRetry]=useState(0);
  const g=mapGroups.find(x=>x.id===group);
  const list=useMemo(()=>trail?trail.stops:byCategories(dir.businesses,g?g.categories:allMapCategories)
    .filter(b=>hasCoords(b)&&matches(q,b.name,categoryLabels(b).join(' '),b.address,b.locality)),[dir.businesses,g,q,trail]);

  const focusPlace=useCallback((b,fromMap=false)=>{
    selected.current=b.id;setSel(b.id);pendingGps.current=false;geo.clear();
    if(fromMap)rows.current.get(b.id)?.scrollIntoView({block:'nearest',behavior:'auto'});
    pending.current=!engine.current;
    engine.current?.select(b);
  },[geo.clear]);

  useEffect(()=>{
    latest.current=list;
    if(selected.current!=null&&!list.some(b=>b.id===selected.current)){
      selected.current=null;pending.current=false;setSel(null);engine.current?.clearSelection();
    }
    engine.current?.update(list);
  },[list]);

  useEffect(()=>{
    const container=el.current;
    let active=true,instance=null,switched=false;
    // Keep the camera on theme/fallback changes, but reset for a new town or route.
    if(camera.current?.locationId!==location.id||camera.current?.trail!==trail)camera.current=null;
    const status=value=>{if(active)setState(value)};
    const stop=()=>{
      if(instance){camera.current={view:instance.view(),locationId:location.id,trail};instance.destroy();instance=null;}
      engine.current=null;container.replaceChildren();container.classList.remove('maplibregl-map');
    };
    const fallback=()=>{
      if(!active||switched)return;
      switched=true;stop();status('fallback');open(true);
    };
    async function open(useFallback){
      try{
        const module=useFallback?await import('../directory/fallbackMap'):await import('../directory/basemap');
        if(!active||switched!==useFallback)return;
        instance=module.startMap({el:container,location,dark,offline,trail,choose:focusPlace,popupEl,
          view:camera.current?.view,status,fail:()=>queueMicrotask(fallback)});
        engine.current=instance;
        instance.update(latest.current);
        const b=latest.current.find(x=>x.id===selected.current);
        if(b)instance.select(b,pending.current);
        if(gps.current)instance.showUser(gps.current,pendingGps.current);
        pendingGps.current=false;pending.current=false;
      }catch(err){
        if(!active)return;
        if(useFallback){stop();status('failed')}else fallback();
      }
    }
    status('loading');
    if(offline)fallback();else open(false);
    return ()=>{active=false;stop()};
  },[location.id,dark,offline,retry,trail,focusPlace]);

  const descriptions={
    ready:'Street map · OpenFreeMap',loading:'Loading street map…',fallback:'Opening street map…',raster:'Street map · OpenStreetMap','raster-loading':'Loading street map…',
    local:location.id==='attur'?'Attur local map'+(offline?' · low data mode':' · online map unavailable'):'Local roads · 5 km area',
    roads:'Loading local roads…',pins:offline?'Low data mode · pins only':'Street map unavailable here · try again',
    failed:'Map unavailable · try again'
  };
  return <section className="mapwrap">
    <aside className="mapside" aria-label="Places on the map">
      <div className="map-controls">
        <div className="map-heading"><h1>Map: {location.name}</h1><span className="map-count">{list.length} {list.length===1?'place':'places'}</span></div>
        {trail?<div className="panel"><strong>{trail.points?(trail.distance/1000).toFixed(1)+' km · '+Math.ceil(trail.time/60)+' min driving':'Routing unavailable · stops only'}</strong><p>{trail.stops.map(b=>b.name).join(' → ')}</p><Link to="/bucket">Edit stops</Link> · <a target="_blank" rel="noreferrer" href={'https://www.google.com/maps/dir/'+[trail.origin,...trail.stops].map(b=>b.lat+','+b.lng).join('/')}>Directions ↗</a></div>:<><SearchBar label="map" value={q} onChange={setQ} placeholder="Search places by name…" />
        <div className="map-toolbar">
          <label className="sr" htmlFor="map-category">Filter map category</label>
          <select id="map-category" value={group} onChange={e=>setGroup(e.target.value)}>
            <option value="All">All categories</option>
            {mapGroups.filter(x=>!["shopping","retail"].includes(x.id)).map(x=><option key={x.id} value={x.id}>{x.icon} {x.label}</option>)}
          </select>
          <button className="map-locate" onClick={geo.locate} disabled={geo.loading}><LocateIcon/> My location</button>
        </div>
        </>}<div className="map-hint"><span className="map-hint-dot" aria-hidden="true"/> Tap a dot or place to explore.</div>
        <details className="map-source-status"><summary>Data sources & status</summary><DataBanner showDetails/></details>
        {geo.message && <p className="small" role="status">{geo.message}{geo.message.startsWith("Centered")&&['local','pins','failed'].includes(state)?' Local streets have limited coverage.':''}</p>}
        <div className="preview-map-status" role="status">
          {descriptions[state]}
          <div className="preview-map-actions">
            {!offline&&['local','pins','failed','roads'].includes(state) && <button className="chip" onClick={()=>setRetry(n=>n+1)}>Retry map</button>}
            <a href={'https://www.openstreetmap.org/#map=15/'+(list.find(b=>b.id===sel)?.lat??gps.current?.lat??location.lat)+'/'+(list.find(b=>b.id===sel)?.lng??gps.current?.lng??location.lng)} target="_blank" rel="noopener noreferrer">Open street map ↗</a>
          </div>
        </div>
      </div>
      <div className="map-results">
        {dir.status==='loading'&&!list.length?<p className="empty">Loading places…</p>:
          list.length?<ul className="map-place-list">{list.map(b=><PlaceRow key={b.id} b={b} selected={b.id===sel} onSelect={focusPlace} rowRef={node=>{if(node)rows.current.set(b.id,node);else rows.current.delete(b.id);}}/>)}</ul>:
            <Empty text={`No places match in ${location.name}.`}/>}
      </div>
    </aside>
    <div className={"preview-map-surface "+(['ready','raster','local'].includes(state)?'ready':'')}>
      <div className="map" ref={el} role="region" aria-label={`Map of ${location.name}`}/>
      <button className="map-center-button" type="button" onClick={geo.locate} disabled={geo.loading} aria-label="Center on my location" title="Center on my location"><LocateIcon/></button>
      <div className="preview-map-overlay">{location.name} · {['ready','raster'].includes(state)?'Street map':state==='local'?'Local street map':state==='pins'?'Street map unavailable':state==='failed'?'Map unavailable':'Loading map…'}</div>
    </div>
  </section>;
}
