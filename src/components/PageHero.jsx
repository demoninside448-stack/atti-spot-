import { Link } from 'react-router-dom';

export const sceneInfo = {
  home: {icon:'📍', title:'Explore local'},
  restaurants: {icon:'🍽️', title:'Restaurants'},
  food: {icon:'🍛', title:'Food & dishes'},
  shopping: {icon:'🛍️', title:'Shopping'},
  hangout: {icon:'✨', title:'Hangout'},
  cafe: {icon:'☕', title:'Cafes'},
  gaming: {icon:'🎮', title:'Gaming'},
  theatre: {icon:'🎬', title:'Theatres'},
  parks: {icon:'🌳', title:'Parks'},
  map: {icon:'📍', title:'Explore the map'},
  search: {icon:'🔎', title:'Search'},
  about: {icon:'📍', title:'About'},
  contact: {icon:'✉️', title:'Contact'}
};

// Artwork is decorative, never presented as a photo of a listed business.
export function Scene({kind, className = ''}) {
  const icon = sceneInfo[kind]?.icon || '📍';
  return <div className={'scene scene-'+kind+' '+className} aria-hidden="true">
    <div className="scene-rings"><i/><i/><i/></div>
    <span className="scene-icon">{icon}</span>
  </div>;
}

export default function PageHero({kind, title, description, children}) {
  return <div className={'page-hero scene-theme-'+kind}>
    <div className="page-hero-copy">
      <h1>{title}</h1>
      {description && <p>{description}</p>}
      {children}
    </div>
    <Scene kind={kind}/>
  </div>;
}

export function ExploreTiles({items, active, onChange}) {
  return <div className="explore-tiles" aria-label="Explore categories">
    {items.map(({kind,label,to,value,description}) => {
      const contents = <><Scene kind={kind}/><div className="explore-tile-copy"><strong>{label}</strong>{description && <small>{description}</small>}<span aria-hidden="true">→</span></div></>;
      return to
        ? <Link key={label} to={to} className={'explore-tile scene-theme-'+kind}>{contents}</Link>
        : <button key={label} type="button" className={'explore-tile scene-theme-'+kind+(active===value?' is-active':'')} aria-pressed={active===value} onClick={()=>onChange(value)}>{contents}</button>;
    })}
  </div>;
}
