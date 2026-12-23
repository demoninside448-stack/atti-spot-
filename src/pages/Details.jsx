import {PlaceInfo,useRecent} from '../Review';
import RestaurantMenu from '../components/RestaurantMenu.jsx';
import VenueMap from '../components/VenueMap.jsx';
import { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { dishesFor, categoryLabels, locations } from '../directory/index.js';
import { useAppLocation } from '../LocationContext.jsx';
import { useDirectory } from '../DirectoryContext.jsx';
import { manualDishes } from '../directory/manualData.js';
import { dishIllustration } from '../directory/dishImages.js';
import {Save} from '../Planner';
import {categoryById} from '../directory/categories';
import './venue.css';
import {GamingConsoleList} from '../components/Gaming.jsx';
import TheatreProgramme from '../components/Theatre.jsx';
import {screenLabel} from '../directory/theatre.js';
import {gamingPreviewRecord,isGamingPreview} from '../directory/gaming.js';
const art=import.meta.glob('../assets/heroes/*.webp',{eager:true,import:'default'});
const styles={cafe:['Cafes','Cafe'],gaming:['Gaming','Gaming'],theatre:['Theatres','Cinema'],park:['Parks','Park'],tourist:['Hangout','Attraction'],'hangout-other':['Hangout','Hangout'],bakery:['Cafes','Bakery'],juice:['Cafes','Juice shop'],sweets:['Food','Sweet shop'],'ice-cream':['Cafes','Ice cream']};
const paths={pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',phone:'M3 4q0-2 2-2h3l2 6-3 2q2 5 7 7l2-3 6 2v3q0 2-2 2A17 17 0 0 1 3 4Z',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',menu:'M4 3v6q3 4 6 0V3M7 3v18M18 21V3q-5 4-4 11h4'};
function Icon({name}){return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>}

import { NotFound } from './Static.jsx';

export default function Details() {
  const { location } = useAppLocation(); const dir = useDirectory(); const nav = useNavigate();
  const { id } = useParams(); const route = useLocation();
  const [broken,setBroken]=useState(null);
  const sample = isGamingPreview(id) && new URLSearchParams(route.search).get('sample')==='1';
  const b = gamingPreviewRecord(id,location,route.search) || dir.getById(id);
  useRecent(sample?null:b);
  if (!b) return (dir.status === 'loading' || (id?.startsWith('ir-') && dir.foodStatus === 'loading')) ? <section className="container page"><p className="empty">Loading...</p></section> : <NotFound />;
  const gaming=b.primaryCategory==='gaming',theatre=b.primaryCategory==='theatre';
  const menu = dishesFor(b.locationId===location.id?dir.dishes:manualDishes, b.id);
  const city=locations.find(l=>l.id===b.locationId)?.name;
  const food=categoryById[b.primaryCategory]?.group==='food';
  const [banner,label]=styles[b.primaryCategory]|| (food?['Restaurants','Restaurant']:['Shopping','Shop']);
  const address=b.address||b.locality||city;
  const phone=n=>'tel:'+(b.source==='Manual'&&/^\d{10}$/.test(n)?'+91':'')+n;
  const real=b.image||b.images?.[0];
  const illustration=food&&banner==='Restaurants'&&dishIllustration(menu.find(d=>d.name==='Chicken Biryani'));
  const actual=real&&real!==broken;
  const image=actual?real:illustration||art['../assets/heroes/'+banner+'.webp'];
  const map=Number.isFinite(b.lat)&&Number.isFinite(b.lng)&&'https://www.openstreetmap.org/?mlat='+b.lat+'&mlon='+b.lng+'#map=18/'+b.lat+'/'+b.lng;
  const google=b.mapsUrl?.startsWith('https://maps.app.goo.gl/')&&b.mapsUrl;
  const site=/^https?:\/\//i.test(b.website||'')&&b.website;
  const info=<>
    {b.description&&<p>{b.description}</p>}
    {['facilities','offers'].map(k=>b[k]?.length>0&&<p key={k}><strong>{k==='offers'?'Offers':'Facilities'}</strong><br/>{b[k].join(' · ')}</p>)}
    {!!b.images?.length&&<div className="grid">{b.images.map(src=><img key={src} src={src} width="100%" alt={b.name}/>)}</div>}
  </>;
  const about=b.description||b.images?.length||b.offers?.length||b.facilities?.length;
  return <section className={'venue'+(gaming?' gaming-venue':'')} key={id}>
    {b.locationId!==location.id&&<p className="notice">This place is in {city}. Your selected location is {location.name}.</p>}
    <header className="venue-hero">
      <img src={image} alt="" onError={()=>setBroken(real)}/>
      <div className="venue-copy">
        <button className="venue-back" onClick={()=>route.key==='default'?nav(food?'/restaurants':gaming?'/hangout?category=Gaming'+(sample?'&sample=1':''):'/hangout'):nav(-1)}>← Back</button>
        <h1>{b.name}</h1>
        <p>{b.source==='Demo'?'Demo · ':''}{b.cuisine?.replace(/;/g,' · ')||categoryLabels(b).join(' · ')}{theatre&&screenLabel(b.screenCount)?' · '+screenLabel(b.screenCount):''}</p>
        {address&&<div className="venue-address"><Icon name="pin"/>{address}</div>}
        <div className="venue-actions">
          {theatre?<button onClick={()=>document.getElementById('venue-menu').scrollIntoView()}><Icon name="clock"/>View showtimes</button>:menu.length>0?<button onClick={()=>document.getElementById('venue-menu').scrollIntoView()}><Icon name="menu"/>View menu</button>:map&&b.source!=='Demo'?<a href={google||map} target="_blank" rel="noreferrer"><Icon name="pin"/>View map</a>:null}
          {theatre&&map&&b.source!=='Demo'&&<a href={google||'https://www.google.com/maps/dir/?api=1&destination='+b.lat+','+b.lng} target="_blank" rel="noreferrer"><Icon name="pin"/>Directions</a>}{b.phone&&<a href={phone(b.phone)}><Icon name="phone"/>Call</a>}
          {!sample&&<Save b={b}/>} {gaming&&<button className="venue-jump" onClick={()=>document.getElementById('venue-menu').scrollIntoView()}>View consoles</button>}{(menu.length>0||theatre)&&<button className="venue-jump" onClick={()=>document.getElementById("venue-details").scrollIntoView()}>Details</button>}
        </div>
      </div>
      {!actual&&<small>{illustration?'Menu illustration':'Category illustration'}</small>}
    </header>
    <div className={'venue-body'+(!menu.length&&!about&&!gaming&&!theatre?' single':'')}>
      {theatre?<div className="venue-panel venue-menu-panel" id="venue-menu"><TheatreProgramme business={b}/>{about&&<section className="venue-panel venue-about"><h2>About this cinema</h2>{b.description&&<p>{b.description}</p>}{b.offers?.length>0&&<p><strong>Offers</strong><br/>{b.offers.join(' · ')}</p>}{!!b.images?.length&&<div className="grid">{b.images.map(src=><img key={src} src={src} width="100%" alt={b.name}/>)}</div>}</section>}</div>:(menu.length>0||!!about||gaming)&&<div className={menu.length?"venue-panel venue-menu-panel":"venue-panel"} id="venue-menu">
        {gaming&&<GamingConsoleList business={b} sample={sample}/>}
        {menu.length>0?<RestaurantMenu key={id} business={b} menu={menu}/>:<h2>About this {label.toLowerCase()}</h2>}
        {menu.length>0?(about&&<section className="venue-panel venue-about"><h2>About this {label.toLowerCase()}</h2>{info}</section>):info}
      </div>}
      <aside className="venue-sidebar" id="venue-details"><h2>{label} details</h2>
        {(address||map)&&<section className="venue-card venue-address-card">
          {address&&<div className="venue-row"><Icon name="pin"/><div><strong>Address</strong>{address}</div></div>}
          {map&&b.source!=='Demo'&&<VenueMap key={id} business={b}/>}
          {b.source!=='Demo'&&(google||map)&&<div className="venue-map-links">{google&&<a href={google} target="_blank" rel="noreferrer">Google Maps ↗</a>}{map&&<a href={map} target="_blank" rel="noreferrer">OpenStreetMap ↗</a>}</div>}
        </section>}
        {b.phone&&<div className="venue-card venue-row"><Icon name="phone"/><div><strong>Phone</strong>{[b.phone,b.alternatePhone].filter(Boolean).map(n=><div key={n}><a href={phone(n)}>{n}</a></div>)}</div></div>}
        {(b.openingHours||b.phone)&&<div className="venue-card venue-row"><Icon name="clock"/><div><strong>Opening hours</strong>{b.openingHours||'Call to confirm hours'}</div></div>}
        {site&&<div className="venue-card"><a href={site} target="_blank" rel="noreferrer">Visit website ↗</a></div>}
        {!sample&&<PlaceInfo key={id} b={b}/>}
        {b.source==='OpenStreetMap'&&<small className="venue-attribution"><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></small>}
        {b.source==='IndiaRestros'&&<small className="venue-attribution">{b.sourceUrl&&<a href={b.sourceUrl} target="_blank" rel="noopener noreferrer" title="Restaurant data source: IndiaRestros">Data source</a>} · <a href="https://indiarestros.com/sources" target="_blank" rel="noopener noreferrer">Sources and licences</a></small>}
      </aside>
    </div>
  </section>
}
