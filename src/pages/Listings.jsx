import {Sort,usePlan} from '../Planner'; import {orderBy,timing,norm} from '../logic';import {dishIllustration} from '../directory/dishImages';
import { useLayoutEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppLocation } from '../LocationContext.jsx';
import { useDirectory } from '../DirectoryContext.jsx';
import { byCategories, matches, dietOk, categoryLabels, restaurantFilters, restaurantPageCategories, hangoutTabs, hangoutPageCategories,
  shoppingFilters, shoppingPageCategories, foodChips, foodPageCategories, groupDishes, sectionOf } from '../directory/index.js';
import { SearchBar, Chips, Empty, BusinessCard, DishCard, DishFolder } from '../components/Cards.jsx';
import PageHero, { ExploreTiles } from '../components/PageHero.jsx';
import DataBanner from '../components/DataBanner.jsx';
import { GamingListing } from '../components/Gaming.jsx';
import { ActivityListing } from '../components/Activity.jsx';

const textOf = (b) => [b.name, categoryLabels(b).join(' '), b.address, b.locality, b.cuisine].join(' ');
function Results({list,loading,emptyText}){
 const {location}=useAppLocation(),[sort,set]=useState(''),[only,filter]=useState(false),{now}=usePlan()
 const unit=({gaming:'hour',theatre:'ticket',park:'entry'})[list[0]?.primaryCategory]
 const comparable=unit&&list.every(b=>b.primaryCategory===list[0].primaryCategory)
 const sorted=orderBy(list.filter(b=>!only||/^(Open|Closing)/.test(timing(b.openingHours,now))),sort==='near'||comparable?sort:'',location,b=>b.rate,b=>b)
 return <><div className="tools"><Sort value={comparable||sort==='near'?sort:''} set={set} prices={!!comparable}/><label><input type="checkbox" checked={only} onChange={e=>filter(e.target.checked)}/> Open now · known hours</label></div>{loading && !list.length ? <p className="empty">Loading...</p>
  : sorted.length ? <div className="grid">{sorted.map((b) => <BusinessCard key={b.id} b={b} />)}</div> : <Empty text={emptyText} />}</>}

export function Restaurants() {
  const [params] = useSearchParams(); const { location } = useAppLocation(); const dir = useDirectory();
  const [q, setQ] = useState(params.get('q') || ''); const [cat, setCat] = useState('All'); const [diet, setDiet] = useState('All');
  const list = byCategories(dir.businesses, cat === 'All' ? restaurantPageCategories : restaurantFilters[cat]).filter((b) => matches(q, textOf(b)) && dietOk(b, diet));
  return (
    <section className="container page">
      <PageHero kind="restaurants" title={`Restaurants in ${location.name}`} description="Find local hotels, restaurants and dining spots."/>
      <DataBanner />
      <SearchBar label="restaurants" value={q} onChange={setQ} placeholder="Search restaurants..." />
      <Chips options={Object.keys(restaurantFilters)} value={cat} onChange={setCat} />
      <Chips options={['Veg', 'Non-Veg']} value={diet} onChange={setDiet} />
      {diet !== 'All' && <p className="small muted">Only places with dietary information are shown.</p>}
      <Results list={list} loading={dir.status === 'loading'} emptyText={`No restaurants match in ${location.name}.`} />
    </section>
  );
}

export function Food() {
  const { location } = useAppLocation(); const dir = useDirectory();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || ''; const requested = params.get('type');
  const chip = Object.hasOwn(foodChips, requested) ? requested : 'All';
  const diet = ['Veg', 'Non-Veg'].includes(params.get('diet')) ? params.get('diet') : 'All';
  const folder = params.get('dish') || '';
  const update = (changes, replace = false) => {
    const next = new URLSearchParams(params);
    for (const [key,value] of Object.entries(changes)) {
      if (value && value !== 'All') next.set(key, value); else next.delete(key);
    }
    setParams(next, { replace });
  };
  const folderLink = (label) => {
    const next = new URLSearchParams(params);
    if (label) next.set('dish', label); else next.delete('dish');
    return '/food' + (next.size ? '?' + next.toString() : '');
  };
  const cats = chip === 'All' ? foodPageCategories : foodChips[chip].cats;
  const dishes = dir.dishes.filter(d => matches(q, d.name, d.foodCategory, sectionOf(d), dir.getById(d.businessId)?.name)
    && (chip === 'All' || foodChips[chip].dishes.includes(d.foodCategory))
    && dietOk(d, diet));
  const groups = groupDishes(dishes);
  const selected = groups.find(g=>g.label===folder);
  const variants=[...new Map((selected?.items||[]).map(d=>[norm(d.name),d])).values()];
  const places=byCategories(dir.businesses,cats).filter(b=>matches(q,textOf(b))&&dietOk(b,diet));
  return (
    <section className="container page">
      <PageHero kind="food" title={`Food in ${location.name}`} description="Discover your favourite dish and the restaurants serving it."/>
      <DataBanner />
      <SearchBar label="food" value={q} onChange={v => update({q:v,dish:''}, true)} placeholder="Search food places or dishes..." />
      <Chips options={Object.keys(foodChips)} value={chip} onChange={v => update({type:v,dish:''})} />
      <Chips options={['Veg', 'Non-Veg']} value={diet} onChange={v => update({diet:v})} />
      {folder ? <>
        <div className="sec-h"><h2>{folder}</h2><Link className="atti-action atti-back" to={folderLink('')}>← All dish categories</Link></div>
        {selected ? <div className="grid">{variants.map(d=><Link className="card variant" key={d.id} to={"/compare?name="+encodeURIComponent(d.name)}>{dishIllustration(d)&&<img src={dishIllustration(d)} alt="Dish illustration"/>}<strong>{d.name}</strong><span>Compare places →</span></Link>)}</div>
          : <Empty text={dir.status === 'loading' ? 'Loading dishes…' : `No ${folder} matches in ${location.name}. Try changing the filters.`} />}
      </> : <>
        <h2>Dishes by category</h2><p className="small muted">Choose a dish to compare menus. Photos are illustrative.</p>
        {groups.length ? <div className="grid">{groups.map(g => <DishFolder key={g.label} group={g} to={folderLink(g.label)} />)}</div>
          : <Empty text={dir.status === 'loading' ? 'Loading dishes…' : 'No dishes match the selected filters.'} />}
      </>}
      {!folder&&<><h2>Food places</h2><Results list={places} loading={dir.status==='loading'} emptyText="No food places match."/></>}
    </section>
  );
}

export function Shopping(){const {location}=useAppLocation();return <section className="container page"><PageHero kind="shopping" title="Shopping is on its way!" description={`Coming soon in ${location.name}.`}/><Link className="btn" to="/">Explore home</Link></section>}
const THEME_KEY = { Cafes: 'cafe', Gaming: 'gaming', Parks: 'parks', Theatres: 'theatre' };
export function Hangout() {
  const { location } = useAppLocation(); const dir = useDirectory();
  const [q, setQ] = useState('');
  const [params, setParams] = useSearchParams();
  const tab = Object.hasOwn(hangoutTabs, params.get('category')) ? params.get('category') : 'All';
  const setTab = value => setParams(value === 'All' ? {} : {category:value});
  const theme = THEME_KEY[tab];
  // Category theme lives on <html data-cat>, independent of light/dark data-theme. Cleanup removes it on leaving.
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (theme) root.dataset.cat = theme;
    return () => { delete root.dataset.cat; };
  }, [theme]);
  if(tab==='Gaming') return <GamingListing/>;
  if(['Cafes','Theatres','Parks'].includes(tab)) return <ActivityListing key={tab} tab={tab}/>;
  const list = byCategories(dir.businesses, tab === 'All' ? hangoutPageCategories : hangoutTabs[tab]).filter((b) => matches(q, textOf(b)));
  return (
    <section className="container page">
      <PageHero kind={theme || 'hangout'} title={`${tab==='All'?'Hangout Spots':tab==='Theatres'?'Movies':tab} in ${location.name}`} description={({
        cafe:'Coffee, snacks and conversations.', gaming:'Find gaming zones and places to play.',
        theatre:'Discover cinemas and plan your next movie.', parks:'Find nearby parks and places to unwind.'
      })[theme] || 'Find cafes, gaming zones, cinemas and outdoor spaces.'}/>
      <ExploreTiles active={tab} onChange={setTab} items={[
        {kind:'cafe',label:'Cafes',value:'Cafes'},
        {kind:'gaming',label:'Gaming',value:'Gaming'},
        {kind:'theatre',label:'Movies',value:'Theatres'},
        {kind:'parks',label:'Parks',value:'Parks'}
      ]}/>
      <DataBanner />
      <SearchBar label="hangouts" value={q} onChange={setQ} placeholder="Search hangout spots..." />
      {tab!=="All"&&<button className="chip" onClick={()=>setTab("All")}>← All activities</button>}
      <Results list={list} loading={dir.status === 'loading'} emptyText={`No hangout spots match in ${location.name}.`} />
    </section>
  );
}
