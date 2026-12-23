// Only explicitly supplied park information is displayed. Unknown does not mean free.
const clean = v => typeof v === 'string' ? v.trim() : '';
const fee = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
export const PARK_FACILITIES = {walkingPath:'Walking path',playArea:'Play area',seating:'Seating',parking:'Parking',restrooms:'Restrooms',accessibility:'Accessibility'};
export function normalizePark(record) {
  const activities=(Array.isArray(record.parkActivities)?record.parkActivities:[])
    .map(a=>typeof a==='string'?{name:a}:a).filter(a=>a&&clean(a.name))
    .map(a=>({name:clean(a.name),description:clean(a.description),price:fee(a.price)}));
  return {
    entryFee: fee(record.entryFee),
    entryPolicy: ['free','paid'].includes(record.entryPolicy)?record.entryPolicy:null,
    parkActivities:[...new Map(activities.map(a=>[a.name.toLowerCase(),a])).values()],
    parkFacilities:Object.fromEntries(Object.keys(PARK_FACILITIES).map(k=>[k,clean(record.parkFacilities?.[k])||null]))
  };
}
export function parkEntry(b){
  const p=normalizePark(b);
  if(p.entryFee!==null)return p.entryFee===0?'Free entry':'₹'+p.entryFee.toLocaleString('en-IN')+' entry';
  return p.entryPolicy==='free'?'Free entry':p.entryPolicy==='paid'?'Paid entry · price on enquiry':'Entry fee not confirmed';
}
