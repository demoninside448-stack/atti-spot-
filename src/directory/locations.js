// Supported areas. Add a city here (id, name, region, centre) and give businesses that locationId.
export const locations = [
  { id: 'attur', name: 'Attur', region: 'Salem district, Tamil Nadu', lat: 11.5946, lng: 78.5990 },
  { id: 'salem', name: 'Salem', region: 'Salem district, Tamil Nadu', lat: 11.6643, lng: 78.1460 },
  { id: 'coimbatore', name: 'Coimbatore', region: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 },
];

// Use the closest supported area only within the existing 50 km radius.
// Returning null outside our coverage prevents mislabelling the local directory.
export function nearestSupportedLocation(coords) {
  if(!Number.isFinite(coords?.lat)||!Number.isFinite(coords?.lng))return null;
  const t=x=>x*Math.PI/180;
  const ranked=locations.map(l=>{
    const h=Math.sin(t(l.lat-coords.lat)/2)**2+Math.cos(t(coords.lat))*Math.cos(t(l.lat))*Math.sin(t(l.lng-coords.lng)/2)**2;
    return {l,d:12742*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))};
  }).sort((a,b)=>a.d-b.d);
  return ranked[0]?.d<=50?ranked[0].l:null;
}
