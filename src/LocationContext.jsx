import { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { locations, nearestSupportedLocation } from './directory/locations.js';

const KEY = 'atti-spot:location';
const MODE = 'atti-spot:location-mode';
const Ctx = createContext(null);
const load = () => { try { return locations.find((l) => l.id === localStorage.getItem(KEY)) || locations[0]; } catch { return locations[0]; } };
const mayAutoLocate = () => { try { const mode=localStorage.getItem(MODE); return mode==='auto'||(!mode&&!localStorage.getItem(KEY)); } catch { return false; } };

export function LocationProvider({ children }) {
  const [location, setLoc] = useState(load);
  const [geo, setGeo] = useState({ status: 'idle', message: '' });
  const requestId=useRef(0);
  const storeLocation=useCallback((l,mode)=>{
    setLoc(l);
    try { localStorage.setItem(KEY,l.id);localStorage.setItem(MODE,mode); } catch {}
  },[]);
  const setLocation = useCallback((id) => {
    const l=locations.find(x=>x.id===id);if(!l)return;
    ++requestId.current; // Ignore any pending GPS response after a manual choice.
    storeLocation(l,'manual');setGeo({status:'idle',message:''});
  },[storeLocation]);
  const locateMe=useCallback(()=>{
    const id=++requestId.current;
    if(!navigator.geolocation){setGeo({status:'error',message:'Location is not supported by this browser. Please choose a location manually.'});return;}
    setGeo({status:'loading',message:'Finding your location...'});
    navigator.geolocation.getCurrentPosition(p=>{
      if(id!==requestId.current)return;
      const near=nearestSupportedLocation({lat:p.coords.latitude,lng:p.coords.longitude});
      if(near){
        storeLocation(near,'auto');
        setGeo({status:'ok',message:`Using ${near.name}, the closest supported area.`});
      }else{
        setGeo({status:'outside',message:'You seem to be outside our supported areas. Your selected town has not changed. Please choose a location manually.'});
      }
    },e=>{
      if(id!==requestId.current)return;
      setGeo({status:'error',message:e.code===1?'Location permission was denied. Please choose a location manually.':'Could not detect your location. Please choose a location manually.'});
    },{timeout:10000,maximumAge:60000,enableHighAccuracy:false});
  },[storeLocation]);
  useEffect(()=>{
    // Never trigger an unsolicited permission prompt. Refresh location only
    // when permission is already granted and the user did not select a town manually.
    const started=requestId.current;let cancelled=false;
    if(mayAutoLocate()&&navigator.permissions?.query){
      navigator.permissions.query({name:'geolocation'}).then(p=>{
        if(!cancelled&&requestId.current===started&&p.state==='granted'&&mayAutoLocate())locateMe();
      }).catch(()=>{});
    }
    return()=>{cancelled=true;++requestId.current;};
  },[locateMe]);
  const value=useMemo(()=>({location,setLocation,locateMe,geo}),[location,setLocation,locateMe,geo]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useAppLocation = () => { const v=useContext(Ctx); if(!v)throw new Error('useAppLocation must be used inside LocationProvider'); return v; };
