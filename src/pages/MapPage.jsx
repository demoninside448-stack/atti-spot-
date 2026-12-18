import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { byCategories, mapGroups, allMapCategories, groupOf, categoryLabels, matches } from '../directory/index.js';
import { hasCoords } from '../directory/normalize.js';
import { TILE } from '../config.js';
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
  const { location, locateMe, geo } = useAppLocation(); const dir = useDirectory();
  const [q,setQ]=useState(''), [group,setGroup]=useState('All'), [sel,setSel]=useState(null), [tileErr,setTileErr]=useState(false);
  const el=useRef(null), map=useRef(null), layer=useRef(null), markers=useRef(new Map()), rows=useRef(new Map());
  const focused=useRef(null), selectionVersion=useRef(0);
  const g=mapGroups.find(x=>x.id===group);
  const list=useMemo(()=>byCategories(dir.businesses,g?g.categories:allMapCategories)
    .filter(b=>hasCoords(b)&&matches(q,b.name,categoryLabels(b).join(' '),b.address,b.locality)),[dir.businesses,g,q]);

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
    const t=L.tileLayer(TILE.url,{attribution:TILE.attribution,maxZoom:19}).addTo(m);
    t.on('tileerror',()=>setTileErr(true));t.on('tileload',()=>setTileErr(false));
    layer.current=L.layerGroup().addTo(m); map.current=m;
    const ro=new ResizeObserver(()=>m.invalidateSize());ro.observe(el.current);
    return ()=>{++selectionVersion.current;ro.disconnect();m.remove();map.current=null;layer.current=null;markers.current.clear();};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(()=>{
    ++selectionVersion.current;focused.current=null;setSel(null);
    map.current?.stop();map.current?.closePopup();map.current?.setView([location.lat,location.lng],14);
  },[location.id]); // eslint-disable-line react-hooks/exhaustive-deps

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

  return <section className="mapwrap">
    <aside className="mapside" aria-label="Places on the map">
      <div className="map-controls">
        <div className="map-heading"><h1>Map: {location.name}</h1><span className="map-count">{list.length} places</span></div>
        <SearchBar label="map" value={q} onChange={setQ} placeholder="Search places by name…" />
        <div className="map-toolbar">
          <label className="sr" htmlFor="map-category">Filter map category</label>
          <select id="map-category" value={group} onChange={e=>setGroup(e.target.value)}>
            <option value="All">All categories</option>
            {mapGroups.map(x=><option key={x.id} value={x.id}>{x.icon} {x.label}</option>)}
          </select>
          <button className="map-locate" onClick={locateMe} disabled={geo.status==='loading'}>📍 My location</button>
        </div>
        <div className="map-hint"><span className="map-hint-dot" aria-hidden="true"/> Tap a dot or place to explore.</div>
        <details className="map-source-status"><summary>Data sources & status</summary><DataBanner/></details>
        {geo.message && <p className="small" role="status">{geo.message}</p>}
        {tileErr && <p className="small errtxt" role="alert">Map tiles could not be loaded. Check your internet connection.</p>}
      </div>
      <div className="map-results">
        {dir.status==='loading'&&!list.length?<p className="empty">Loading places…</p>:
          list.length?<ul className="map-place-list">{list.map(b=><PlaceRow key={b.id} b={b} selected={b.id===sel} onSelect={focusPlace} rowRef={node=>{if(node)rows.current.set(b.id,node);else rows.current.delete(b.id);}}/>)}</ul>:
            <Empty text={`No places match in ${location.name}.`}/>}
      </div>
    </aside>
    <div className="map" ref={el} role="region" aria-label={`Map of ${location.name}`}/>
  </section>;
}
