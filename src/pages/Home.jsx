import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppLocation } from '../LocationContext.jsx';
import { useDirectory } from '../DirectoryContext.jsx';
import { featured, byCategories, hangoutHomeCategories, foodPageCategories, shoppingPageCategories, groupDishes } from '../directory/index.js';
import { BusinessCard, DishFolder } from '../components/Cards.jsx';
import { ExploreTiles, Scene } from '../components/PageHero.jsx';
import DataBanner from '../components/DataBanner.jsx';

const cats = [['Biryani', '🍛'], ['South Indian', '🥞'], ['Fast Food', '🍔'], ['Cafes', '☕'], ['Bakery & Sweets', '🥐']];
const Row = ({ title, to, items, render }) => items.length ? (
  <><div className="sec-h"><h2>{title}</h2><Link to={to}>See all →</Link></div><div className="grid">{items.map(render)}</div></>) : null;

export default function Home() {
  const { location } = useAppLocation(); const dir = useDirectory(); const nav = useNavigate(); const [q, setQ] = useState('');
  const go = (e) => { e.preventDefault(); nav('/search' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : '')); };
  const list = dir.businesses; const card = (b) => <BusinessCard key={b.id} b={b} />;
  const nothing = dir.status === 'ok' && !list.length;
  return (
    <>
      <section className="hero">
        <div className="container hero-in">
          <div>
            <h1>Discover <br/><span className="or">{location.name}</span></h1>
            <p className="lead">Find food, shops and hangout spots in {location.name}.</p>
            <form className="searchbar big" onSubmit={go} role="search">
              <label className="sr" htmlFor="hs">Search</label>
              <input id="hs" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search places in ${location.name}...`} />
              <button className="btn" type="submit">Search</button>
            </form>
            <Link className="map-link" to="/map">Explore on map →</Link>
          </div>
          <Link className="hero-image" to="/food?dish=Biryani" aria-label="Browse biryani"><Scene kind="home" className="home-art"/></Link>
        </div>
      </section>
      <section className="container">
        
        <h2 className="home-section-title">Explore by category</h2>
        <ExploreTiles items={[
          {kind:'restaurants',label:'Restaurants',to:'/restaurants'},
          {kind:'food',label:'Food & dishes',to:'/food'},
          {kind:'shopping',label:'Shopping',to:'/shopping'},
          {kind:'hangout',label:'Hangout',to:'/hangout'},
        ]}/>
        <DataBanner />
        {nothing && <p className="empty">Nothing is listed for {location.name} yet.</p>}
        <Row title={`Featured Restaurants in ${location.name}`} to="/restaurants" items={featured(list, ['restaurant', 'south-indian', 'biryani', 'meals-mess', 'chinese', 'fast-food'], 4)} render={card} />
        <Row title="Browse Dishes" to="/food" items={groupDishes(dir.dishes).slice(0, 4)} render={(g) => <DishFolder key={g.label} group={g} to={"/food?dish=" + encodeURIComponent(g.label)} />} />
        <div className="promo">
          <div><h2>Explore {location.name} on the map</h2><p>Select a place to see its location and details.</p></div>
          <Link to="/map" className="btn">Explore Map</Link>
        </div>
      </section>
    </>
  );
}
