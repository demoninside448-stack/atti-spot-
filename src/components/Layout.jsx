import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { BRAND } from '../config.js';
import LocationPicker from './LocationPicker.jsx';
import { useTheme } from '../ThemeContext.jsx';
const links = [['/', 'Home'], ['/map', 'Map'], ['/restaurants', 'Restaurants'], ['/food', 'Food'], ['/shopping', 'Shopping'], ['/hangout', 'Hangout'], ['/search', 'Search']];

export default function Layout({ children }) {
  const [open, setOpen] = useState(false);
  const { mode, setMode } = useTheme();
  return (
    <>
      <header className="header">
        <div className="container header-in">
          <Link to="/" className="logo" onClick={() => setOpen(false)}>
            <span className="logo-pin">📍</span>
            <span><b>{BRAND.name}</b><small>{BRAND.tagline}</small></span>
          </Link>
          <LocationPicker />
          <div className="theme-toggle" role="group" aria-label="Colour theme">
            {[['light','☀','Light'],['system','◐','System'],['dark','☾','Dark']].map(([value,icon,label]) =>
              <button type="button" key={value} aria-label={label+' theme'} title={label+' theme'} aria-pressed={mode===value} className={mode===value?'on':''} onClick={()=>setMode(value)}>{icon}</button>
            )}
          </div>
          <button className="burger" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '✕' : '☰'}</button>
          <nav className={'nav' + (open ? ' open' : '')} aria-label="Main">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>{label}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="footer">
        <div className="container foot-in">
          <div><b>{BRAND.name}</b><p>{BRAND.tagline}</p><p className="muted">Sample listings are marked Demo. Check each listing for its source.</p><p className="small muted">Map data © OpenStreetMap contributors. Restaurant data from <a href="https://indiarestros.com/sources" target="_blank" rel="noopener noreferrer">IndiaRestros</a> where labelled.</p></div>
          <div className="foot-links">
            <Link to="/about">About Us</Link><Link to="/contact">Contact Us</Link>
            <Link to="/map">Map</Link><Link to="/restaurants">Restaurants</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
