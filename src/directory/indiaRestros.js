// Live restaurant discovery in Attur using the provider's documented public API.
// https://indiarestros.com/api/docs and https://indiarestros.com/sources
// No copied Google Maps results, photos, prices, menus, or contacts are stored.
import { normalizeBusiness, hasCoords } from './normalize.js';
const API = 'https://indiarestros.com/api/v1/restaurants';
const LIMIT = 50, MAX = 150, TTL = 5 * 60 * 1000;
const FOOD_KIND = {
  restaurant:'restaurant', 'fast-food':'fast-food', 'food-court':'fast-food',
  cafe:'cafe', bakery:'bakery', sweets:'sweets', 'ice-cream':'ice-cream',
  'cloud-kitchen':'restaurant', dhaba:'restaurant', 'street-stall':'fast-food'
};
const cache = new Map(), pending = new Map();
const nameKey = s => String(s || '').toLowerCase().normalize('NFKD')
  .replace(/biriyani|briyani|biriani/g, 'biryani').replace(/[^\p{L}\p{N}]+/gu,' ')
  .replace(/\b(attur|hotel|restaurant|shop|centre|center)\b/g,'').replace(/\s+/g,'').trim();
const distance = (a,b) => Math.hypot((a.lat-b.lat)*111195,(a.lng-b.lng)*108900);
// Known matching theatre names from live OSM, including the shared cinema complex.
const theatreAliases = {
  'vishwanath-cineplex-attur': /\b(?:viswanath|vishwanath)\b/i,
  'padmalaya-theatre-attur': /\bpadmalaya\b/i,
  'priyalaya-theatre-attur': /\bpriyalaya\b/i,
  'ns-theatre-attur': /\bn\s*\.?\s*s\b/i,
  'sri-kesavan-theatre-attur': /\bkesavan\b/i,
};
const theatreDuplicate = (a,b) => a.source === 'Manual' && b.source === 'OpenStreetMap' &&
  a.primaryCategory === 'theatre' && b.primaryCategory === 'theatre' && theatreAliases[a.id]?.test(b.name);
export function mergePlaces(...lists) {
  const out = [], ids = new Set();
  for (const b of lists.flat()) {
    if (ids.has(b.id)) continue;
    const key = nameKey(b.name);
    const duplicates = out.some(a => a.locationId === b.locationId && hasCoords(a) && hasCoords(b) &&
      ((key.length >= 5 && nameKey(a.name) === key) || theatreDuplicate(a,b)) && distance(a,b) <= 125);
    if (duplicates) continue;
    ids.add(b.id); out.push(b);
  }
  return out;
}
export function restaurantRecord(r, loc, fetchedAt) {
  const primary = FOOD_KIND[r?.kind];
  if (!primary || !r.name || !/^IRR-[A-Z0-9]+$/.test(r.id || '') ||
      r.city?.toLowerCase() !== loc.name.toLowerCase() || r.state?.toLowerCase() !== 'tamil nadu' ||
      !Number.isFinite(r.lat) || !Number.isFinite(r.lon) ||
      !/^https:\/\/indiarestros\.com\/r\/[a-z0-9-]+$/i.test(r.url || '')) return null;
  if (distance({lat:r.lat,lng:r.lon},loc) > 5000) return null;
  const cuisines = Array.isArray(r.cuisines) ? r.cuisines.filter(v=>typeof v === 'string') : [];
  const tags = new Set([primary]);
  // Add restaurant category to the food outlets that explicitly serve meals.
  if (primary === 'restaurant' || cuisines.includes('south-indian') || cuisines.includes('biryani')) tags.add('restaurant');
  if (cuisines.includes('biryani') || /\b(?:biryani|briyani|biriyani)\b/i.test(r.name)) tags.add('biryani');
  if (cuisines.includes('south-indian')) tags.add('south-indian');
  if (cuisines.includes('chinese')) tags.add('chinese');
  if (primary === 'restaurant' && /\bmess\b/i.test(r.name)) tags.add('meals-mess');
  return normalizeBusiness({
    id:'ir-'+r.id, source:'IndiaRestros', sourceId:r.id, sourceUrl:r.url,
    name:r.name, categories:[...tags], locationId:loc.id, locality:loc.name,
    address:typeof r.address === 'string' ? r.address : null,
    lat:r.lat, lng:r.lon, cuisine:cuisines.join('; ') || null,
    diet:r.diet === 'pure-veg' || r.diet === 'veg' ? 'veg' : null,
    description:r.kind === 'cloud-kitchen' ? 'Listed as a delivery kitchen. Confirm dine-in availability with the business.' : '',
    verificationStatus:'unverified', updatedAt:fetchedAt
  });
}
export async function loadRestaurants(loc,{force=false}={}) {
  if (loc.id !== 'attur') return {items:[],fetchedAt:null,capped:false};
  const stored=cache.get(loc.id);
  if (!force && stored && Date.now()-stored.savedAt<TTL) return stored;
  if (pending.has(loc.id)) return pending.get(loc.id);
  const p=(async()=>{
    const fetchedAt=new Date().toISOString(), items=[];
    const ctrl=new AbortController(); const timeout=setTimeout(()=>ctrl.abort(), 18000);
    let offset=0, capped=false;
    try {
      while (offset!==null && offset<MAX) {
        const query=new URLSearchParams({city:'attur',state:'tamil-nadu',lat:String(loc.lat),lon:String(loc.lng),radius_m:'5000',limit:String(LIMIT),offset:String(offset)});
        const resp=await fetch(API+'?'+query,{signal:ctrl.signal,headers:{Accept:'application/json'}});
        if (!resp.ok) throw new Error('Restaurant directory returned '+resp.status);
        const data=await resp.json();
        if (!Array.isArray(data.results)) throw new Error('Unexpected restaurant directory response');
        for(const r of data.results) { const b=restaurantRecord(r,loc,fetchedAt); if(b) items.push(b); }
        const next=data.next_offset;
        offset=Number.isInteger(next) && next>offset ? next : null;
        if(offset!==null && offset>=MAX) capped=true;
      }
    } catch(e) {
      if(!items.length) throw e;
      capped=true;
    } finally {clearTimeout(timeout);}
    const result={items:mergePlaces(items),fetchedAt,capped,savedAt:Date.now()};
    cache.set(loc.id,result); return result;
  })().finally(()=>pending.delete(loc.id));
  pending.set(loc.id,p); return p;
}
