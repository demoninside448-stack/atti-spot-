import { useLayoutEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppLocation } from '../LocationContext.jsx';
import { useDirectory } from '../DirectoryContext.jsx';
import { byCategories, matches, dietOk, categoryLabels, restaurantFilters, restaurantPageCategories, hangoutTabs, hangoutPageCategories,
  shoppingFilters, shoppingPageCategories, foodChips, foodPageCategories, groupDishes, sectionOf } from '../directory/index.js';
import { SearchBar, Chips, Empty, BusinessCard, DishCard, DishFolder } from '../components/Cards.jsx';
import PageHero, { ExploreTiles } from '../components/PageHero.jsx';
import DataBanner from '../components/DataBanner.jsx';

const textOf = (b) => [b.name, categoryLabels(b).join(' '), b.address, b.locality, b.cuisine].join(' ');
const Results = ({ list, loading, emptyText }) => loading && !list.length ? <p className="empty">Loading...</p>
  : list.length ? <div className="grid">{list.map((b) => <BusinessCard key={b.id} b={b} />)}</div> : <Empty text={emptyText} />;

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
      {diet !== 'All' && <p className="small muted">The Veg / Non-Veg filter only shows places whose source says so.</p>}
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
  const selected = groups.find(g => g.label === folder);
  const ids = new Set((selected?.items || []).map(d => d.businessId));
  const places = folder ? dir.businesses.filter(b => ids.has(b.id))
    : byCategories(dir.businesses, cats).filter(b => matches(q, textOf(b)) && dietOk(b, diet));
  return (
    <section className="container page">
      <PageHero kind="food" title={`Food in ${location.name}`} description="Discover your favourite dish and the restaurants serving it."/>
      <DataBanner />
      <SearchBar label="food" value={q} onChange={v => update({q:v}, true)} placeholder="Search food places or dishes..." />
      <Chips options={Object.keys(foodChips)} value={chip} onChange={v => update({type:v,dish:''})} />
      <Chips options={['Veg', 'Non-Veg']} value={diet} onChange={v => update({diet:v})} />
      {folder ? <>
        <div className="sec-h"><h2>{folder}</h2><Link to={folderLink('')}>← All dish categories</Link></div>
        {selected ? <div className="grid">{selected.items.map(d => <DishCard key={d.id} d={d} compact />)}</div>
          : <Empty text={dir.status === 'loading' ? 'Loading dishes…' : `No ${folder} matches in ${location.name}. Try changing the filters.`} />}
      </> : <>
        <h2>Dishes by category</h2>
        {groups.length ? <div className="grid">{groups.map(g => <DishFolder key={g.label} group={g} to={folderLink(g.label)} />)}</div>
          : <Empty text={dir.status === 'loading' ? 'Loading dishes…' : 'No dishes match the selected filters.'} />}
      </>}
      <h2>{folder ? `Places serving ${folder}` : 'Food places'}</h2>
      <Results list={places} loading={dir.status === 'loading'} emptyText={`No food places match in ${location.name}.`} />
    </section>
  );
}

export function Shopping() {
  const { location } = useAppLocation(); const dir = useDirectory();
  const [q, setQ] = useState(''); const [cat, setCat] = useState('All');
  const list = byCategories(dir.businesses, cat === 'All' ? shoppingPageCategories : shoppingFilters[cat]).filter((b) => matches(q, textOf(b)));
  return (
    <section className="container page">
      <PageHero kind="shopping" title={`Shopping in ${location.name}`} description="Find local shops, markets and everyday essentials."/>
      <DataBanner />
      <SearchBar label="shopping" value={q} onChange={setQ} placeholder="Search shops..." />
      <Chips options={Object.keys(shoppingFilters)} value={cat} onChange={setCat} />
      <Results list={list} loading={dir.status === 'loading'} emptyText={`No shops match in ${location.name}.`} />
    </section>
  );
}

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
  const list = byCategories(dir.businesses, tab === 'All' ? hangoutPageCategories : hangoutTabs[tab]).filter((b) => matches(q, textOf(b)));
  return (
    <section className="container page">
      <PageHero kind={theme || 'hangout'} title={`${tab==='All'?'Hangout Spots':tab} in ${location.name}`} description={({
        cafe:'Coffee, snacks and conversations.', gaming:'Find gaming zones and places to play.',
        theatre:'Discover cinemas and plan your next movie.', parks:'Find nearby parks and places to unwind.'
      })[theme] || 'Find cafes, gaming zones, cinemas and outdoor spaces.'}/>
      <ExploreTiles active={tab} onChange={setTab} items={[
        {kind:'cafe',label:'Cafes',value:'Cafes'},
        {kind:'gaming',label:'Gaming',value:'Gaming'},
        {kind:'theatre',label:'Theatres',value:'Theatres'},
        {kind:'parks',label:'Parks',value:'Parks'}
      ]}/>
      <DataBanner />
      <SearchBar label="hangouts" value={q} onChange={setQ} placeholder="Search hangout spots..." />
      <Chips options={Object.keys(hangoutTabs)} value={tab} onChange={setTab} />
      <Results list={list} loading={dir.status === 'loading'} emptyText={`No hangout spots match in ${location.name}.`} />
    </section>
  );
}
