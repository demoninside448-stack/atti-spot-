import {norm} from './logic';import {usePlan} from './Planner';import {shoppingPageCategories} from './directory/categories';
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { useAppLocation } from './LocationContext.jsx';
import { demoBusinesses, demoDishes } from './directory/demoData.js';
import { manualBusinesses, manualDishes } from './directory/manualData.js';
import { readCache, loadLocation, RADIUS_M, MAX } from './directory/osm.js';
import { loadRestaurants, mergePlaces } from './directory/indiaRestros.js';
import { dedupe, byLocation, byId } from './directory/index.js';

const Ctx = createContext(null);
export function DirectoryProvider({ children }) {
  const {offline,saved,recent,custom}=usePlan(); const { location } = useAppLocation();
  const [live, setLive] = useState({}); // locationId -> { items, fetchedAt, capped }
  const [state, setState] = useState({ status: 'loading', error: '' });
  const [restaurantLive, setRestaurantLive] = useState({});
  const [restaurantState, setRestaurantState] = useState({id:null,status:'loading'});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if(offline)return; let cancelled = false;
    const cached = readCache(location.id);
    if (cached && attempt === 0) { setLive((p) => ({ ...p, [location.id]: cached })); setState({ status: 'ok', error: '' }); return undefined; }
    setState({ status: 'loading', error: '' });
    loadLocation(location, { force: attempt > 0 })
      .then((r) => { if (!cancelled) { setLive((p) => ({ ...p, [location.id]: r })); setState({ status: 'ok', error: '' }); } })
      .catch((e) => { if (!cancelled) setState({ status: 'error', error: e.message || 'Could not load live data.' }); });
    return () => { cancelled = true; };
  }, [location, attempt,offline]);

  useEffect(() => {
    if (offline||location.id !== 'attur') return;
    let cancelled=false;
    setRestaurantState({id:location.id,status:'loading'});
    loadRestaurants(location,{force:attempt>0})
      .then(result => {if(!cancelled){setRestaurantLive(prev=>({...prev,[location.id]:result}));setRestaurantState({id:location.id,status:'ok'});}})
      .catch(() => {if(!cancelled)setRestaurantState({id:location.id,status:'error'});});
    return ()=>{cancelled=true;};
  },[location,attempt,offline]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  const value = useMemo(() => {
    const here = live[location.id] || readCache(location.id);
    const restaurants = restaurantLive[location.id];
    const osmStatus = offline?'disabled':here ? 'ok' : state.status === 'error' ? 'error' : 'loading';
    const foodStatus = offline?'disabled':location.id !== 'attur' ? 'disabled' : restaurants ? 'ok' : restaurantState.id === location.id ? restaurantState.status : 'loading';
    const manual = byLocation(manualBusinesses, location.id);
    const real = mergePlaces(manual, here?.items || [], restaurants?.items || []);
    const hasLive = Boolean(here?.items?.length || restaurants?.items?.length);
    const waiting = osmStatus === 'loading' || foodStatus === 'loading';
    const status = offline?'ok':(here||restaurants) ? 'ok' : waiting ? 'loading' : 'error';
    const usingDemo = !hasLive || (!waiting && !real.length); // private prototype only: immediate labelled sample pins
    const businesses = dedupe([...real, ...(usingDemo ? byLocation(demoBusinesses, location.id) : [])]).filter(b=>!shoppingPageCategories.includes(b.primaryCategory));
    const ids = new Set(businesses.map((b) => b.id));
    const dishes = [...manualDishes,...demoDishes].filter(d=>ids.has(d.businessId)).map(d=>{
      const note=custom.find(x=>x.businessId===d.businessId&&norm(d.name)===norm(x.name))
      return note&&d.price==null?{...d,price:note.price,source:'Personal note'}:d
    })
    for(const note of custom)if(ids.has(note.businessId)&&!dishes.some(d=>d.businessId===note.businessId&&norm(d.name)===norm(note.name)))dishes.push(note)
    const everything = dedupe([...businesses,...manualBusinesses, ...Object.values(live).flatMap(l=>l.items),
      ...Object.values(restaurantLive).flatMap(l=>l.items), ...demoBusinesses]);
    return { status, error: state.error, retry, usingDemo, businesses, dishes, getById: (id) => byId(everything, id)||[...saved,...recent].find(x=>x.b.id===id)?.b,
      osmStatus, foodStatus, foodCount:restaurants?.items.length || 0, foodCapped:restaurants?.capped || false,
      fetchedAt: here?.fetchedAt || restaurants?.fetchedAt || null, capped: !!here?.capped, radiusKm: RADIUS_M / 1000, max: MAX };
  }, [live, state, restaurantLive, restaurantState, location.id, retry,offline,saved,recent,custom]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useDirectory = () => { const v = useContext(Ctx); if (!v) throw new Error('useDirectory must be used inside DirectoryProvider'); return v; };
