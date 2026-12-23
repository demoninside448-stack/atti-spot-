import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {useAppLocation} from '../LocationContext.jsx';
import {useDirectory} from '../DirectoryContext.jsx';
import {Sort,usePlan,money} from '../Planner.jsx';
import {orderBy} from '../logic.js';
import {byCategories,dishesFor} from '../directory/index.js';
import {demoBusinesses,demoDishes} from '../directory/demoData.js';
import {ACTIVITY,activityInfo,activityMatches} from '../directory/activity.js';
import {normalizePark,parkEntry,PARK_FACILITIES} from '../directory/park.js';
import {SearchBar,Chips,Empty,StatusBadge} from './Cards.jsx';
import PageHero from './PageHero.jsx';
import cafePhoto from '../assets/cards/Cafes.webp';
import cinemaPhoto from '../assets/cards/Theatres.webp';
import parkPhoto from '../assets/cards/Parks.webp';
import './activity.css';

const photos={Cafes:cafePhoto,Theatres:cinemaPhoto,Parks:parkPhoto};
function ActivityCard({b,tab,info,sample}){
  const actual=b.image||b.images?.[0];
  const [broken,setBroken]=useState(null);
  const real=actual&&actual!==broken;
  const textOnly=tab==='Cafes'&&!real;
  const query=new URLSearchParams();
  if(tab==='Cafes')query.set('view','cafe');
  if(sample||b.source==='Demo')query.set('sample','1');
  const to='/business/'+encodeURIComponent(b.id)+(query.size?'?'+query:'');
  return <Link className={'gaming-list-card'+(textOnly?' cafe-list-compact':'')} to={to} aria-label={'View '+b.name}>
    <div className="gaming-thumbnail">{textOnly?<span className="cafe-list-mark" aria-hidden="true">☕</span>:<><img src={real?actual:photos[tab]} alt={real?b.name:ACTIVITY[tab].title+' illustration'} loading="lazy" decoding="async" onError={()=>setBroken(actual)}/>{!real&&<small>Illustration</small>}</>}</div>
    <div className="gaming-list-copy">
      <h2>{b.name}</h2>
      <p className="muted small">📍 {b.locality||b.address||'Location not listed'}</p>
      {info.tags.length>0&&<div className="gaming-tags">{info.tags.map(t=><span key={t} className="gaming-tag">{t}</span>)}</div>}
      <p className="small muted">{info.summary}</p>
      <StatusBadge b={b}/>
    </div>
    <span className="gaming-chevron" aria-hidden="true">›</span>
  </Link>;
}

export function ActivityListing({tab}){
  const dir=useDirectory(),{location}=useAppLocation(),{now}=usePlan();
  const [params,setParams]=useSearchParams();
  const cfg=ACTIVITY[tab],q=params.get('q')||'',sample=params.get('sample')==='1';
  const filter=cfg.filters.includes(params.get('filter'))?params.get('filter'):'All';
  const [sort,setSort]=useState(''),[openOnly,setOpenOnly]=useState(false);
  const update=(key,value,replace=false)=>{
    const next=new URLSearchParams(params);
    if(value&&value!=='All')next.set(key,value);else next.delete(key);
    setParams(next,{replace});
  };
  const all=sample?demoBusinesses.filter(b=>b.locationId===location.id&&b.primaryCategory===cfg.category):byCategories(dir.businesses,[cfg.category]).filter(b=>b.source!=='Demo');
  const entries=all.map(b=>({b,info:activityInfo(tab,b,dishesFor(sample?demoDishes:dir.dishes,b.id),now)}));
  const filtered=entries.filter(({b,info})=>activityMatches(b,info,{q,filter,openOnly,now}));
  const list=orderBy(filtered,sort,location,x=>x.info.rate,x=>x.b);
  return <section className="container page gaming-listing activity-listing">
    <PageHero kind={cfg.kind} title={cfg.title+' in '+location.name}/>
    <Link className="gaming-back small" to="/hangout">← All activities</Link>
    {sample&&<p className="gaming-sample-note small" role="status">Design preview · Sample listings only, not real places.</p>}
    <SearchBar label={cfg.search} placeholder={'Search '+cfg.search+'...'} value={q} onChange={v=>update('q',v,true)}/>
    <Chips options={cfg.filters} value={filter} onChange={v=>update('filter',v)}/>
    {!sample&&<div className="tools"><Sort value={sort} set={setSort} prices={tab!=='Cafes'}/><label><input type="checkbox" checked={openOnly} onChange={e=>setOpenOnly(e.target.checked)}/> Open now · known hours</label></div>}
    <div className="gaming-list" aria-label={cfg.title+' listings'}>{list.map(({b,info})=><ActivityCard key={b.id} b={b} tab={tab} info={info} sample={sample}/>)}</div>
    {!list.length&&<Empty text={dir.osmStatus==='loading'&&!sample&&!all.length?'Loading additional places…':!all.length&&!sample?'No '+cfg.title.toLowerCase()+' have been listed in '+location.name+' yet.':'No '+cfg.title.toLowerCase()+' match your search in '+location.name+'.'}/>}
    {!sample&&dir.osmStatus==='error'&&<div className="gaming-source-note small muted">Live map listings unavailable. Any local listings remain visible. <button className="chip" onClick={dir.retry}>Retry</button></div>}
    <div className="gaming-preview-link small"><Link to={'/hangout?category='+tab+(sample?'':'&sample=1')}>{sample?'← View real listings':'View sample layout'}</Link></div>
  </section>;
}

export function ParkProgramme({business}){
  const park=normalizePark(business);
  const known=Object.entries(PARK_FACILITIES).filter(([key])=>park.parkFacilities[key]);
  const facilities=business.facilities||[];
  return <div className="theatre-programme park-programme">
    <section className="venue-panel theatre-section">
      <div className="theatre-section-head"><h2>Activities</h2><span className="theatre-pill">{parkEntry(park)}</span></div>
      {park.parkActivities.length?<div className="theatre-facilities">{park.parkActivities.map(a=><article className="theatre-facility" key={a.name}><strong>{a.name}</strong>{a.description&&<span>{a.description}</span>}{a.price!==null&&<span>{a.price===0?'Free':money(a.price)}</span>}</article>)}</div>:<p className="muted small">Activities have not been confirmed yet.</p>}
    </section>
    <section className="venue-panel theatre-section">
      <h2>Facilities</h2>
      {known.length>0||facilities.length>0?<div className="theatre-facilities">{known.map(([key,label])=><div className="theatre-facility" key={key}><strong>{label}</strong><span>{park.parkFacilities[key]}</span></div>)}{facilities.map(f=><div className="theatre-facility" key={f}><strong>{f}</strong></div>)}</div>:<p className="small muted">Facilities have not been confirmed yet.</p>}
    </section>
  </div>;
}
