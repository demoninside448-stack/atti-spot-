import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { useAppLocation } from './LocationContext.jsx';
import { demoBusinesses, demoDishes } from './directory/demoData.js';
import { manualBusinesses, manualDishes } from './directory/manualData.js';
import { readCache, loadLocation, RADIUS_M, MAX } from './directory/osm.js';
import { loadRestaurants, mergePlaces } from './directory/indiaRestros.js';
import { dedupe, byLocation, byId } from './directory/index.js';

const Ctx = createContext(null);
export function DirectoryProvider({ children }) {
  const { location } = useAppLocation();
  const [live, setLive] = useState({}); // locationId -> { items, fetchedAt, capped }
  const [state, setState] = useState({ status: 'loading', error: '' });
  const [restaurantLive, setRestaurantLive] = useState({});
  const [restaurantState, setRestaurantState] = useState({id:null,status:'loading'});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const cached = readCache(location.id);
    if (cached && attempt === 0) { setLive((p) => ({ ...p, [location.id]: cached })); setState({ status: 'ok', error: '' }); return undefined; }
    setState({ status: 'loading', error: '' });
    loadLocation(location, { force: attempt > 0 })
      .then((r) => { if (!cancelled) { setLive((p) => ({ ...p, [location.id]: r })); setState({ status: 'ok', error: '' }); } })
      .catch((e) => { if (!cancelled) setState({ status: 'error', error: e.message || 'Could not load live data.' }); });
    return () => { cancelled = true; };
  }, [location, attempt]);

  useEffect(() => {
    if (location.id !== 'attur') return;
    let cancelled=false;
    setRestaurantState({id:location.id,status:'loading'});
    loadRestaurants(location,{force:attempt>0})
      .then(result => {if(!cancelled){setRestaurantLive(prev=>({...prev,[location.id]:result}));setRestaurantState({id:location.id,status:'ok'});}})
      .catch(() => {if(!cancelled)setRestaurantState({id:location.id,status:'error'});});
    return ()=>{cancelled=true;};
  },[location,attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  const value = useMemo(() => {
    const here = live[location.id];
    const restaurants = restaurantLive[location.id];
    const osmStatus = here ? 'ok' : state.status === 'error' ? 'error' : 'loading';
    const foodStatus = location.id !== 'attur' ? 'disabled' : restaurants ? 'ok' : restaurantState.id === location.id ? restaurantState.status : 'loading';
    const manual = byLocation(manualBusinesses, location.id);
    const real = mergePlaces(manual, here?.items || [], restaurants?.items || []);
    const hasLive = Boolean(here || restaurants);
    const waiting = osmStatus === 'loading' || foodStatus === 'loading';
    const status = hasLive ? 'ok' : waiting ? 'loading' : 'error';
    const usingDemo = status === 'error' || (!waiting && !real.length);
    const businesses = dedupe([...real, ...(usingDemo ? byLocation(demoBusinesses, location.id) : [])]);
    const ids = new Set(businesses.map((b) => b.id));
    const dishes = [...manualDishes, ...demoDishes].filter((d) => ids.has(d.businessId));
    const everything = dedupe([...manualBusinesses, ...Object.values(live).flatMap(l=>l.items),
      ...Object.values(restaurantLive).flatMap(l=>l.items), ...demoBusinesses]);
    return { status, error: state.error, retry, usingDemo, businesses, dishes, getById: (id) => byId(everything, id),
      osmStatus, foodStatus, foodCount:restaurants?.items.length || 0, foodCapped:restaurants?.capped || false,
      fetchedAt: here?.fetchedAt || restaurants?.fetchedAt || null, capped: !!here?.capped, radiusKm: RADIUS_M / 1000, max: MAX };
  }, [live, state, restaurantLive, restaurantState, location.id, retry]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useDirectory = () => { const v = useContext(Ctx); if (!v) throw new Error('useDirectory must be used inside DirectoryProvider'); return v; };
