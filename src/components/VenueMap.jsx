import {useCallback,useEffect,useRef,useState} from 'react';
import {locations} from '../directory/locations';
import {useTheme} from '../ThemeContext';
import {usePlan} from '../Planner';
import useMapLocation from './useMapLocation';

export function LocateIcon(){return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></svg>}

export default function VenueMap({business}){
  const {dark}=useTheme(),{offline}=usePlan();
  const el=useRef(null),engine=useRef(null),camera=useRef(null),user=useRef(null),pending=useRef(false);
  const [state,setState]=useState('loading');
  const {lat,lng,locationId,id}=business;
  const location=locations.find(l=>l.id===locationId)||{id:locationId,lat,lng};
  const onLocated=useCallback(coords=>{
    user.current=coords;pending.current=!engine.current;
    engine.current?.showUser(coords,true);
  },[]);
  const geo=useMapLocation(onLocated);
  const centerShop=()=>{
    geo.clear();pending.current=false;
    camera.current={center:[lng,lat],zoom:16};
    engine.current?.centerOn({lat,lng});
  };
  useEffect(()=>{
    const container=el.current;
    let active=true,instance=null,switched=false;
    const status=value=>{if(active)setState(value)};
    const stop=()=>{
      if(instance){camera.current=instance.view();instance.destroy();instance=null}
      engine.current=null;container.replaceChildren();
    };
    const fallback=()=>{if(active&&!switched){switched=true;stop();status('fallback');open(true)}};
    async function open(local){
      try{
        const module=local?await import('../directory/fallbackMap'):await import('../directory/basemap');
        if(!active||local!==switched)return;
        instance=module.startMap({el:container,location,dark,offline,mini:true,view:camera.current||{center:[lng,lat],zoom:16},status,choose:()=>{},fail:()=>queueMicrotask(fallback)});
        engine.current=instance;instance.update([business]);
        if(user.current)instance.showUser(user.current,pending.current);
        pending.current=false;
      }catch{
        if(!active)return;
        if(local){stop();status('failed')}else fallback();
      }
    }
    status('loading');
    // Attur has a real bundled street snapshot. Use it for the compact preview
    // immediately, instead of loading a second full vector map for every shop.
    if(offline||locationId==='attur')fallback();else open(false);
    return()=>{active=false;stop()};
  },[id,lat,lng,locationId,dark,offline]);
  const label={loading:'Loading map…',fallback:'Loading local map…',ready:'Street map',local:locationId==='attur'?'Attur street snapshot':'Local roads · limited area',roads:'Loading local roads…',pins:'Street map unavailable · location marker only',failed:'Map unavailable'}[state];
  return <div className="venue-map-shell">
    <div className="venue-mini-map">
      <div ref={el} className="venue-mini-map-canvas" role="region" aria-label={'Map of '+business.name}/>
      <div className="venue-map-actions">
        <button type="button" onClick={geo.locate} disabled={geo.loading} title="Center on my location" aria-label="Center on my location"><LocateIcon/></button>
        <button type="button" onClick={centerShop} title="Center on this shop" aria-label="Center on this shop">Shop</button>
      </div>
      {['loading','fallback','roads','failed'].includes(state)&&<span className="venue-map-loading">{label}</span>}
    </div>
    <div className="venue-map-caption">{label}</div>
    {geo.message&&<p className="map-location-message" role="status">{geo.message}{geo.message.startsWith('Centered')&&state!=='ready'?' Local streets have limited coverage.':''}</p>}
  </div>;
}
