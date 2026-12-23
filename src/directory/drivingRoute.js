// Prototype: use the existing OSRM demo service only on explicit user request.
// Set VITE_ROUTING_URL to a permitted own/hosted OSRM API before commercial use.
const endpoint=(import.meta.env?.VITE_ROUTING_URL||'https://router.project-osrm.org').replace(/\/$/,'');
const valid=({lat,lng}={})=>Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lng)&&Math.abs(lng)<=180;
export async function drivingRoute(origin,shop,signal,fetcher=fetch){
  if(!valid(origin)||!valid(shop))throw new Error('Invalid route locations');
  const coords=[origin,shop].map(b=>b.lng+','+b.lat).join(';');
  const response=await fetcher(endpoint+'/route/v1/driving/'+coords+'?overview=full&geometries=geojson',{signal});
  if(!response.ok)throw new Error('Route service unavailable');
  const data=await response.json(),r=data.routes?.[0],points=r?.geometry?.coordinates;
  if(data.code!=='Ok'||!Array.isArray(points)||points.length<2||!points.every(p=>Array.isArray(p)&&valid({lat:p[1],lng:p[0]}))||
    !Number.isFinite(r.distance)||r.distance<0||!Number.isFinite(r.duration)||r.duration<0)throw new Error('No driving route available');
  return {origin,shop,points:points.map(([lng,lat])=>[lat,lng]),distance:r.distance,time:r.duration};
}
