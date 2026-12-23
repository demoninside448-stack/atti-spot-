import {useState} from 'react';
import {Link,useParams,useLocation,useSearchParams} from 'react-router-dom';
import {useAppLocation} from '../LocationContext.jsx';
import {useDirectory} from '../DirectoryContext.jsx';
import {matches,byCategories} from '../directory/index.js';
import {CONSOLE_IDS,consoleName,consolesFor,previewGaming,gamingPreviewRecord,isGamingPreview} from '../directory/gaming.js';
import {SearchBar,Chips,Empty,StatusBadge} from './Cards.jsx';
import {collectionFor,displayCover} from '../directory/gameCatalog.js';
import PageHero from './PageHero.jsx';
import categoryPhoto from '../assets/cards/Gaming.webp';
import ps2 from '../assets/gaming/PS2.webp';
import ps4 from '../assets/gaming/PS4.webp';
import ps5 from '../assets/gaming/PS5.webp';
import football from '../assets/gaming/football.webp';
import racing from '../assets/gaming/racing.webp';
import fighting from '../assets/gaming/fighting.webp';
import './gaming.css';

const consolePhoto={PS2:ps2,PS4:ps4,PS5:ps5};
const gameGenrePhoto={Sports:football,Racing:racing,Fighting:fighting};
const detailLink=(b,sample=false)=>'/business/'+encodeURIComponent(b.id)+(sample?'?sample=1':'');
const consoleLink=(b,id,sample=false)=>'/business/'+encodeURIComponent(b.id)+'/console/'+id+(sample?'?sample=1':'');
const gameSearch=b=>consolesFor(b).flatMap(c=>[c.id,consoleName(c.id),...c.games]).join(' ');
const money=n=>'₹'+n.toLocaleString('en-IN')+' / hour';
function Thumbnail({b}){
  const actual=b.image||b.images?.[0];
  const [broken,setBroken]=useState(null);
  const real=actual&&actual!==broken;
  const generic=b.id==='gaming-preview-b'?ps5:b.id==='gaming-preview-c'?ps2:categoryPhoto;
  return <div className="gaming-thumbnail">
    <img src={real?actual:generic} alt={real?b.name:'Gaming illustration'} loading="lazy" decoding="async" onError={()=>setBroken(actual)}/>
    {!real&&<small>Illustration</small>}
  </div>;
}
function GamingCard({b,selected,sample}){
  const consoles=consolesFor(b);
  return <Link className="gaming-list-card" to={detailLink(b,sample)} aria-label={'View '+b.name}>
    <Thumbnail b={b}/>
    <div className="gaming-list-copy">
      <h2>{b.name}</h2>
      <p className="muted small">📍 {b.locality||b.address||'Location not listed'}</p>
      {consoles.length?<div className="gaming-tags">{consoles.map(c=><span className={'gaming-tag'+(selected===c.id?' selected':'')} key={c.id}>{c.id}</span>)}</div>:<p className="muted small">Consoles not confirmed</p>}
      {!!b.facilities?.length&&<p className="small muted">{b.facilities.join(' · ')}</p>}
      <StatusBadge b={b}/>
    </div><span className="gaming-chevron" aria-hidden="true">›</span>
  </Link>;
}
export function GamingListing(){
  const dir=useDirectory(),{location}=useAppLocation();
  const [params,setParams]=useSearchParams();
  const selected=CONSOLE_IDS.includes(params.get('console'))?params.get('console'):'All';
  const q=params.get('q')||'',sample=params.get('sample')==='1';
  const update=(key,value,replace=false)=>{
    const next=new URLSearchParams(params);if(value&&value!=='All')next.set(key,value);else next.delete(key);
    setParams(next,{replace});
  };
  const real=byCategories(dir.businesses,['gaming']);
  const all=sample?previewGaming(location):real;
  const list=all.filter(b=>matches(q,b.name,b.locality,b.address,gameSearch(b))&&(selected==='All'||consolesFor(b).some(c=>c.id===selected)));
  return <section className="container page gaming-listing">
    <PageHero kind="gaming" title={'Gaming in '+location.name}/>
    <Link className="gaming-back small" to="/hangout">← All activities</Link>
    {sample&&<p className="gaming-sample-note small" role="status">Design preview · Sample centres and games, not real listings.</p>}
    <SearchBar label="gaming centres or games" placeholder="Search centres or games..." value={q} onChange={v=>update('q',v,true)}/>
    <Chips options={CONSOLE_IDS} value={selected} onChange={v=>update('console',v)}/>
    <div className="gaming-list" aria-label="Gaming centres">
      {list.map(b=><GamingCard key={b.id} b={b} selected={selected} sample={sample}/>)}
    </div>
    {!list.length&&<Empty text={dir.status==='loading'&&!sample?'Loading additional centres…':selected!=='All'?'No centres with confirmed '+selected+' information match. Try All to view other centres.':'No gaming centres match your search.'}/>}
    {!sample&&dir.osmStatus==='error'&&<div className="gaming-source-note small muted">Live map listings unavailable. Local listings remain visible. <button className="chip" onClick={dir.retry}>Retry</button></div>}
    <div className="gaming-preview-link small"><Link to={sample?'/hangout?category=Gaming':'/hangout?category=Gaming&sample=1'}>{sample?'← View real listings':'View sample layout'}</Link></div>
  </section>
}
export function GamingConsoleList({business,sample=false}){
  const consoles=consolesFor(business);
  return <section className="gaming-console-panel" aria-label="Available consoles">
    <h2>Available consoles</h2>
    {!!business.facilities?.length&&<div className="gaming-tags">{business.facilities.map(f=><span className="gaming-tag" key={f}>{f}</span>)}</div>}
    {consoles.length?<div className="gaming-list">{consoles.map(c=><Link key={c.id} to={consoleLink(business,c.id,sample)} className="gaming-list-card gaming-console-card" aria-label={'View '+consoleName(c.id)}>
      <div className="gaming-thumbnail"><img src={consolePhoto[c.id]} alt={consoleName(c.id)+' illustration'} loading="lazy"/><small>Illustration</small></div>
      <div className="gaming-list-copy"><h3>{consoleName(c.id)}</h3><p className="small muted">{c.hourlyPrice===null?'Hourly price on enquiry':money(c.hourlyPrice)}</p><span className="gaming-cta">View games →</span></div>
    </Link>)}</div>:<div className="venue-card"><p>Console availability and game details have not been confirmed yet.</p><p className="small muted">Contact the centre to check PS2, PS4 or PS5 availability.</p></div>}
  </section>
}
function GameCoverCard({game}){
  const [broken,setBroken]=useState(false);
  const cover=displayCover(game,import.meta.env.DEV);
  const fallback=gameGenrePhoto[game.genre];
  const image=cover&&!broken?cover:fallback;
  return <article className="gaming-cover-card">
    {image?<div className="gaming-cover-art"><img src={image} alt={cover&&!broken?game.name+' cover artwork':game.genre+' illustration'} loading="lazy" decoding="async" onError={()=>{if(cover&&!broken)setBroken(true)}}/>{(!cover||broken)&&<small>Illustration</small>}</div>:<div className="gaming-cover-art gaming-cover-placeholder"><span aria-hidden="true">🎮</span></div>}
    <div className="gaming-cover-copy"><strong>{game.name}</strong><span className="small muted">{game.genre}</span>{game.source&&<a className="small" href={game.source} target="_blank" rel="noopener noreferrer">View cover & details ↗</a>}</div>
  </article>;
}
export function GamingConsolePage(){
  const {id,console:consoleId}=useParams(),{location}=useAppLocation(),route=useLocation(),dir=useDirectory();
  const sample=new URLSearchParams(route.search).get('sample')==='1'&&isGamingPreview(id);
  const b=gamingPreviewRecord(id,location,route.search)||dir.getById(id);
  const c=b?.primaryCategory==='gaming'&&consolesFor(b).find(v=>v.id===consoleId);
  if(!b&&dir.status==='loading'&&!sample)return <section className="container page"><Empty text="Loading centre…"/></section>;
  if(!b||!c)return <section className="container page"><Empty text="This console is not listed for this centre."/><Link className="btn" to="/hangout?category=Gaming">Back to gaming</Link></section>;
  const collection=collectionFor(c,{demo:b.source==='Demo'});
  const phone=b.phone?'tel:'+(b.source==='Manual'&&/^\d{10}$/.test(b.phone)?'+91':'')+b.phone:null;
  return <section className="container page gaming-console-page gaming-console-collection">
    <header className="gaming-compact-hero">
      <div className="gaming-compact-copy">
        <Link className="gaming-back" to={detailLink(b,sample)}>← {b.name}</Link>
        <h1>{consoleName(c.id)}</h1>
        <p className="small muted">Hourly price · {c.hourlyPrice===null?'On enquiry':money(c.hourlyPrice)}</p>
        {phone&&<a className="btn" href={phone}>Call centre</a>}
      </div>
      <div className="gaming-compact-photo"><img src={consolePhoto[c.id]} alt={consoleName(c.id)+' illustration'} decoding="async"/><small>Console illustration</small></div>
    </header>
    <div className="gaming-collection-title"><h2>{collection.example?'Game collection':'Available games'}</h2></div>
    {collection.example&&<p className="gaming-collection-note small muted">{b.source==='Demo'?'Example games · not a real centre’s inventory.':'Example games for '+c.id+' · availability at this centre is not confirmed.'}</p>}
    {collection.items.length?<div className="gaming-cover-grid">{collection.items.map(game=><GameCoverCard key={game.name} game={game}/>)}</div>:<Empty text="Game list not confirmed. Contact the centre for the current selection."/>}
    {collection.items.some(game=>game.source)&&<p className="gaming-cover-credit small muted">Game references: <a href="https://www.igdb.com/" target="_blank" rel="noopener noreferrer">IGDB</a>. Artwork belongs to its respective rights holders.</p>}
    <Link className="btn gaming-back-to" to={detailLink(b,sample)}>← Back to consoles</Link>
  </section>
}
