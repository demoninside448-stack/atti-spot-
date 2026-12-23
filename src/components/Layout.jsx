import {Counter,usePlan} from '../Planner';
import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { BRAND } from '../config.js';
import LocationPicker from './LocationPicker.jsx';
import { useTheme } from '../ThemeContext.jsx';
const links = [['/', 'Home'], ['/map', 'Map'], ['/restaurants', 'Restaurants'], ['/food', 'Food'], ['/shopping', 'Shopping'], ['/hangout', 'Hangout'], ['/search', 'Search']];

export default function Layout({ children }) {
  const {offline,patch}=usePlan();const [open, setOpen] = useState(false);
  const { mode, setMode, dark } = useTheme();
  return (
    <>
      <header className="header">
        <div className="container header-in">
          <Link to="/" className="logo" onClick={() => setOpen(false)}>
            <span className="logo-pin" aria-hidden="true"/>
            <span><b>{BRAND.name}</b><small>{BRAND.tagline}</small></span>
          </Link>
          <LocationPicker />
          <button className="night-switch" role="switch" aria-checked={dark} aria-label="Dark theme" title={dark?'Switch to light':'Switch to dark'} onClick={()=>setMode(dark?'light':'dark')}><span>☀</span><span>☾</span></button>
          <Counter/><button className="burger" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '✕' : '☰'}</button>
          <nav className={'nav' + (open ? ' open' : '')} aria-label="Main">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>{label}</NavLink>
            ))}
            <NavLink to="/favourites" className="favourites-nav" onClick={()=>setOpen(false)}><span aria-hidden="true">★</span> Favourites</NavLink>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="footer">
        <div className="container foot-in">
          <div><b>{BRAND.name}</b><p>{BRAND.tagline}</p><p className="muted">Sample listings are marked Demo. Check each listing for its source.</p><p className="small muted">Map data © OpenStreetMap contributors.</p><details className="small muted"><summary>Restaurant data credits</summary><p>Restaurant data from <a href="https://indiarestros.com/sources" target="_blank" rel="noopener noreferrer">IndiaRestros</a> where labelled. Source links are attribution for original records.</p></details></div>
          <div className="foot-links">
            <label><input type="checkbox" checked={mode==='system'} onChange={e=>setMode(e.target.checked?'system':dark?'dark':'light')}/> Use device theme</label>
            <label><input type="checkbox" checked={offline} onChange={e=>patch({offline:e.target.checked})}/> Low data mode</label><Link to="/review">Local review</Link><Link to="/about">About Us</Link><Link to="/contact">Contact Us</Link>
            <Link to="/map">Map</Link><Link to="/restaurants">Restaurants</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
