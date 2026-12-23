import {Status,FavouriteStar} from '../Planner';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryLabels, categoryById } from '../directory/index.js';
import { useDirectory } from '../DirectoryContext.jsx';
import {screenLabel} from '../directory/theatre.js';
import { dishIllustration } from '../directory/dishImages.js';
import { businessIllustration } from '../directory/businessImages.js';

// Label comes from source + verification (text, not colour alone).
const badgeFor = (b) => b.source==='Personal note'?['unverified','My estimate']:b.verificationStatus === 'verified' ? ['verified', 'Verified'] : b.source === 'Demo' ? ['demo', 'Demo']
  : b.source === 'OpenStreetMap' ? ['osm', 'OpenStreetMap'] : b.source === 'IndiaRestros' ? ['osm', 'Directory listing'] : ['unverified', 'Manually added'];
export const StatusBadge = ({ b }) => { const [cls, text] = badgeFor(b); return <span className={'badge ' + cls}>{text}</span>; };

export function Photo({ item, className = '', icon, illustrativeSrc = null }) {
  const [failed, setFailed] = useState([]);
  const actual = item.image || item.images?.[0];
  const src = actual && !failed.includes(actual) ? actual : !failed.includes(illustrativeSrc) ? illustrativeSrc : null;
  const illustrative = Boolean(src && src === illustrativeSrc && src !== actual);
  const fallback = icon || categoryById[item.primaryCategory]?.icon || '🍽️';
  return (
    <div className={'photo ' + className}>
      {src ? <img src={src} alt={(illustrative ? 'Illustrative photo of ' : '') + item.name} loading="lazy" decoding="async" onError={() => setFailed(list => [...list, src])} />
        : <div className="ph" role="img" aria-label={item.name + ' (no photo yet)'}><span>{fallback}</span><small>No photo yet</small></div>}
      <StatusBadge b={item} />
      {illustrative && <span className="illustrative-label">{item.primaryCategory?'Illustration · Not actual place':'AI illustration · Not actual dish photo'}</span>}
    </div>
  );
}

export function SearchBar({ value, onChange, placeholder, label }) {
  return (
    <div className="searchbar">
      <label className="sr" htmlFor={'s-' + label}>{label}</label>
      <input id={'s-' + label} type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {value && <button type="button" className="clear" aria-label="Clear search" onClick={() => onChange('')}>✕</button>}
      <span className="sbtn" aria-hidden="true">🔍</span>
    </div>
  );
}

// options: strings or {id,label,icon}
export function Chips({ options, value, onChange, all = true }) {
  const items = [...(all ? [{ id: 'All', label: 'All' }] : []), ...options.filter(o => (typeof o === 'string' ? o : o.id) !== 'All' || !all).map((o) => (typeof o === 'string' ? { id: o, label: o } : o))];
  return (
    <div className="chips" role="group" aria-label="Filters">
      {items.map((o) => (
        <button key={o.id} className={'chip' + (value === o.id ? ' on' : '')} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {o.icon ? o.icon + ' ' : ''}{o.label}</button>))}
    </div>
  );
}

export const Empty = ({ text = 'No results found. Try a different search or filter.' }) => <p className="empty">{text}</p>;

const dietText = { veg: 'Veg', 'non-veg': 'Non-Veg', both: 'Veg & Non-Veg' };
export function BusinessCard({ b, selected, onShowOnMap }) {
  const label = categoryLabels(b).join(' · ');
  const verified = b.verificationStatus === 'verified';
  return (
    <article className={'card business-card' + (selected ? ' sel' : '')} data-category={b.primaryCategory}>
      <Photo item={b} illustrativeSrc={businessIllustration(b)} />
      <div className="card-b">
        <h3><Link to={'/business/' + b.id}>{b.name}</Link></h3>
        <p className="muted">{label}{b.primaryCategory==='theatre'&&screenLabel(b.screenCount)?' · '+screenLabel(b.screenCount):''}{b.diet ? ' · ' + dietText[b.diet] : ''}</p>
        <Status b={b}/><p className="muted small">{b.locality || b.address || ''}</p>
        {!verified && <p className="small notv">Details not verified</p>}
        {b.source === 'IndiaRestros' && b.description && <p className="muted small">{b.description}</p>}
        {b.source === 'IndiaRestros' && b.sourceUrl && <a className="small source-link muted" href={b.sourceUrl} target="_blank" rel="noopener noreferrer" title="Restaurant data source: IndiaRestros">Source</a>}
        <FavouriteStar b={b}/>{b.rate!=null&&<span> ₹{b.rate} / {b.rateUnit}</span>}{onShowOnMap && <button className="chip" onClick={onShowOnMap}>📍 Show on map</button>}
      </div>
    </article>
  );
}

export function DishCard({ d, compact = false }) {
  const biz = useDirectory().getById(d.businessId);
  const illustrativeSrc = dishIllustration(d);
  const showPhoto = Boolean(d.image || d.images?.length || illustrativeSrc || (!compact && d.source !== 'Manual'));
  return (
    <article className="card dish-card">
      {showPhoto && <Photo item={d} icon="🍽️" illustrativeSrc={illustrativeSrc} />}
      <div className="card-b">
        {!showPhoto && <span className={'dish-source badge ' + (d.source === 'Demo' ? 'demo' : 'unverified')}>{d.source === 'Demo' ? 'Demo' : 'Manually added'}</span>}
        <h3><Link to={'/compare?name='+encodeURIComponent(d.name)}>{d.name}</Link></h3>
        <p className="small">{d.price!=null ? '₹' + d.price : <span className="notv">Price not verified</span>}</p>
        <p className="muted small">{d.foodCategory}{d.diet ? ' · ' + dietText[d.diet] : ''}</p>
        {biz && <p className="muted small">at {biz.name}</p>}
      </div>
    </article>
  );
}

// One card per dish section, regardless of how many restaurants offer it.
export function DishFolder({ group, to }) {
  const cover = {Biryani:'Mutton Biryani',Dosa:'Roast Dosa','Fried Rice':'Chicken Fried Rice','Side Dishes':'Chilli Chicken'}[group.label];
  const preview = dishIllustration(group.items?.find(d=>d.name===cover)) || group.items?.map(dishIllustration).find(Boolean);
  return <Link to={to} className={'dish-folder card' + (preview ? ' has-dish-preview' : '')}>
    {preview ? <div className="dish-folder-preview">
      <img src={preview} alt="" loading="lazy" decoding="async" />
      <span className="folder-image-label">AI illustration</span>
    </div> : <span className="dish-folder-icon" aria-hidden="true">{group.icon}</span>}
    <span className="dish-folder-copy">
      <strong>{group.label}</strong>
      <span className="muted small">{group.realCount ? `${group.realCount} menu items · ${group.realPlaces} ${group.realPlaces === 1 ? 'place' : 'places'}` : 'No real menu items yet'}</span>
      {group.demoCount > 0 && <span className="small notv">{group.demoCount} demo {group.demoCount === 1 ? 'item' : 'items'}</span>}
    </span>
    <span aria-hidden="true">›</span>
  </Link>;
}
