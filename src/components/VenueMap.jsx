import {useCallback,useEffect,useRef,useState} from 'react';
import {locations} from '../directory/locations';
import {useTheme} from '../ThemeContext';
import {usePlan} from '../Planner';
import useMapLocation from './useMapLocation';
import {drivingRoute} from '../directory/drivingRoute';

export function LocateIcon(){return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></svg>}

export default function VenueMap({business}){
  const {dark}=useTheme(),{offline}=usePlan();
  const el=useRef(null),engine=useRef(null),camera=useRef(null),user=useRef(null),pending=useRef(false);
  const route=useRef(null),routeRequest=useRef(null);
  const [state,setState]=useState('loading'),[retry,setRetry]=useState(0),[routeState,setRouteState]=useState({status:'idle'});
  const {lat,lng,locationId,id}=business;
  const location=locations.find(l=>l.id===locationId)||{id:locationId,lat,lng};
  const resetRoute=useCallback(()=>{
    routeRequest.current?.abort();routeRequest.current=null;
    route.current=null;engine.current?.setRoute(null);setRouteState({status:'idle'});
  },[]);
  useEffect(()=>()=>{routeRequest.current?.abort();routeRequest.current=null},[]);
  const onLocated=useCallback(coords=>{
    resetRoute();user.current=coords;pending.current=!engine.current;
    engine.current?.showUser(coords,true);
  },[resetRoute]);
  const geo=useMapLocation(onLocated);
  const centerShop=()=>{
    geo.clear();if(routeRequest.current)resetRoute();pending.current=false;
    camera.current={center:[lng,lat],zoom:16};
    engine.current?.centerOn({lat,lng});
  };
  const requestRoute=()=>{
    if(route.current){resetRoute();return}
    if(offline)return;
    // Explicit request only: share GPS and this shop's coordinates with OSRM.
    geo.locate(async origin=>{
      const controller=new AbortController();
      routeRequest.current=controller;setRouteState({status:'loading'});
      const timer=setTimeout(()=>controller.abort(),13000);
      try{
        const result=await drivingRoute(origin,{lat,lng},controller.signal);
        if(routeRequest.current!==controller)return;
        route.current=result;
        engine.current?.setRoute(result,true);setRouteState({status:'ready',result});
      }catch{
        if(routeRequest.current===controller)setRouteState({status:'error'});
      }finally{
        clearTimeout(timer);
        if(routeRequest.current===controller)routeRequest.current=null;
      }
    });
  };
  useEffect(()=>{
    const container=el.current;
    let active=true,instance=null,switched=false;
    const status=value=>{if(active)setState(value)};
    const stop=()=>{
      if(instance){camera.current=instance.view();instance.destroy();instance=null}
      engine.current=null;container.replaceChildren();container.classList.remove('maplibregl-map');
    };
    const fallback=()=>{if(active&&!switched){switched=true;stop();status('fallback');open(true)}};
    async function open(local){
      try{
        const module=local?await import('../directory/fallbackMap'):await import('../directory/basemap');
        if(!active||local!==switched)return;
        instance=module.startMap({el:container,location,dark,offline,mini:true,view:camera.current||{center:[lng,lat],zoom:16},status,choose:()=>{},fail:()=>queueMicrotask(fallback)});
        engine.current=instance;instance.update([business]);
        if(user.current)instance.showUser(user.current,pending.current);
        if(route.current)instance.setRoute(route.current,true);
        pending.current=false;
      }catch{
        if(!active)return;
        if(local){stop();status('failed')}else fallback();
      }
    }
    status('loading');
    // Live, worldwide streets are the default, regardless of the selected town.
    // Keep the original Attur snapshot only as an actual offline fallback.
    if(offline)fallback();else open(false);
    return()=>{active=false;stop()};
  },[id,lat,lng,locationId,dark,offline,retry]);
  const label={loading:'Loading map…',fallback:'Opening street map…',ready:'Street map',raster:'Street map · OpenStreetMap','raster-loading':'Loading street map…',local:locationId==='attur'?'Attur offline snapshot':'Local roads · limited area',roads:'Loading local roads…',pins:'Street map unavailable here · try again',failed:'Map unavailable'}[state];
  const busy=geo.loading||routeState.status==='loading';
  const summary=routeState.result;
  return <div className="venue-map-shell">
    <div className="venue-mini-map">
      <div ref={el} className="venue-mini-map-canvas" role="region" aria-label={'Map of '+business.name}/>
      <div className="venue-map-actions">
        <button type="button" onClick={geo.locate} disabled={geo.loading} title="Center on my location" aria-label="Center on my location"><LocateIcon/></button>
        <button type="button" onClick={centerShop} title="Center on this shop" aria-label="Center on this shop">Shop</button>
        <button type="button" onClick={requestRoute} disabled={busy||offline} title={summary?'Hide driving route':'Driving route using GPS and OSRM'} aria-label={summary?'Hide driving route':'Show driving route to shop'}>{summary?'Hide':busy?'…':'Route'}</button>
      </div>
      {['loading','fallback','raster-loading','roads','pins','failed'].includes(state)&&<span className="venue-map-loading">{label}</span>}
    </div>
    <div className="venue-map-caption">{label}{!offline&&['local','pins','failed'].includes(state)&&<> · <button type="button" className="venue-map-retry" onClick={()=>setRetry(n=>n+1)}>Retry map</button></>}</div>
    {routeState.status==='loading'?<p className="map-location-message" role="status">Calculating driving route…</p>:summary?<p className="map-location-message" role="status"><strong>{(summary.distance/1000).toFixed(1)} km · {Math.max(1,Math.ceil(summary.time/60))} min</strong> estimated driving, no live traffic · OSRM</p>:routeState.status==='error'?<p className="map-location-message" role="status">Driving route unavailable. <a href={'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(lat+','+lng)+'&travelmode=driving'} target="_blank" rel="noreferrer">Open directions ↗</a></p>:geo.message&&<p className="map-location-message" role="status">{geo.message}{geo.message.startsWith('Centered')&&['local','pins','failed'].includes(state)?' Offline streets have limited coverage.':''}</p>}
  </div>;
}
