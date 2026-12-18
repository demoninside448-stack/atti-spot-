import { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { dishesFor, categoryLabels, locations } from '../directory/index.js';
import { useAppLocation } from '../LocationContext.jsx';
import { useDirectory } from '../DirectoryContext.jsx';
import { manualDishes } from '../directory/manualData.js';
import { Photo, StatusBadge } from '../components/Cards.jsx';
import { NotFound } from './Static.jsx';

export default function Details() {
  const { location } = useAppLocation(); const dir = useDirectory(); const nav = useNavigate();
  const { id } = useParams(); const route = useLocation();
  const [tab, setTab] = useState(route.state?.openMenu ? 'Menu' : 'Overview');
  const b = dir.getById(id);
  if (!b) return (dir.status === 'loading' || (id?.startsWith('ir-') && dir.foodStatus === 'loading')) ? <section className="container page"><p className="empty">Loading...</p></section> : <NotFound />;
  const menu = dishesFor(b.source === 'Manual' ? manualDishes : dir.dishes, b.id);
  const sections = new Map();
  for (const dish of menu) {
    const key = dish.section || dish.foodCategory || 'Menu';
    if (!sections.has(key)) sections.set(key, []);
    sections.get(key).push(dish);
  }
  const nv = <span className="notv">Not available</span>;
  const city = locations.find((l) => l.id === b.locationId)?.name;
  const osmUrl = b.source === 'OpenStreetMap' ? `https://www.openstreetmap.org/${b.sourceId}` : null;
  const safeSite = /^https?:\/\//i.test(b.website || '') ? b.website : null;
  return (
    <section className="container page detail-page">
      <button className="chip" onClick={() => nav(-1)}>← Back</button>
      {b.locationId !== location.id && <p className="notice">This place is in {city}. Your selected location is {location.name}.</p>}
      <div className="detail-hero">
        <Photo item={b} className="cover" />
        <div className="detail-title"><h1>{b.name}</h1><StatusBadge b={b}/>
          <p>{categoryLabels(b).join(' · ')}{b.cuisine ? ` · cuisine: ${b.cuisine.replace(/;/g, ', ')}` : ''}</p>
        </div>
      </div>
      <div className="info">
        <div><b>Address</b><br />{b.address || b.locality || nv}</div>
        <div><b>Phone</b><br />{b.phone ? [b.phone, b.alternatePhone].filter(Boolean).map(number => (
          <a key={number} style={{display:'block', lineHeight:2}} href={'tel:' + (b.source === 'Manual' && /^\d{10}$/.test(number) ? '+91' : '') + number}>{number}</a>
        )) : nv}</div>
        <div><b>Opening hours</b><br />{b.openingHours || nv}</div>
        <div><b>Website</b><br />{safeSite ? <a href={safeSite} target="_blank" rel="noopener noreferrer">{safeSite}</a> : nv}</div>
      </div>
      {b.mapsUrl?.startsWith('https://maps.app.goo.gl/') && (
        <a className="btn" target="_blank" rel="noopener noreferrer" href={b.mapsUrl}>Open in Google Maps</a>
      )}
      {b.source === 'IndiaRestros' && b.sourceUrl && <p><a href={b.sourceUrl} target="_blank" rel="noopener noreferrer">Restaurant data: IndiaRestros</a> · <a href="https://indiarestros.com/sources" target="_blank" rel="noopener noreferrer">Data sources and licences</a></p>}
      <p><a target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/?mlat=${b.lat}&mlon=${b.lng}#map=18/${b.lat}/${b.lng}`}>View location on OpenStreetMap</a></p>
      <div className="tabs" role="tablist">
        {['Overview', 'Menu', 'Photos'].map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      {tab === 'Overview' && <div><h2>About</h2><p>{b.description || 'No description available.'}</p>
        <p className="small muted">Source: {b.source}{osmUrl && <> (<a href={osmUrl} target="_blank" rel="noopener noreferrer">{b.sourceId}</a>)</>}. Status: {b.verificationStatus}.
          {b.updatedAt ? ` Last fetched or updated: ${new Date(b.updatedAt).toLocaleString()}.` : ''} Information may be incomplete or out of date.</p></div>}
      {tab === 'Menu' && (menu.length ? <>
        {menu.every(d => d.price == null) && <p className="muted">Contact the restaurant for current prices.</p>}
        <div className="grid">
          {Array.from(sections, ([title, items]) => (
            <section key={title} className="card card-b">
              <h3>{title}</h3>
              <ul style={{paddingLeft:'1.1rem', lineHeight:1.8}}>
                {items.map(d => <li key={d.id}>{d.name}{d.price != null && ' · ₹' + d.price}</li>)}
              </ul>
            </section>
          ))}
        </div>
      </> : <p className="empty">No menu or price data is available from the source.</p>)}
      {tab === 'Photos' && <p className="empty">No photos available.</p>}
    </section>
  );
}
