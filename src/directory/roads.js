// Fetch road geometry only for the selected town. Cache successful reads for a week.
const pending=new Map(), memory=new Map();
export function parseRoads(data){
 return (data.elements||[]).filter(e=>e.geometry?.length>1).map(e=>({
   points:e.geometry.map(p=>[p.lat,p.lon]),name:e.tags?.name||'',
   major:/^(motorway|trunk|primary|secondary|tertiary)/.test(e.tags?.highway||'')
 })).filter(r=>r.points.every(p=>p.every(Number.isFinite)));
}
export function roadsFor(loc){
 const key='atti-roads-1-'+loc.id;
 if(pending.has(key))return pending.get(key);
 const task=(async()=>{
  try{const saved=memory.get(key)||JSON.parse(localStorage.getItem(key));if(saved?.roads?.length&&Date.now()-saved.time<604800000)return saved.roads;}catch{}
  const query='[out:json][timeout:20];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|road)(_link)?$"](around:5000,'+loc.lat+','+loc.lng+');out geom 3500;';
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),24000);
  try{
   const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),signal:ctrl.signal});
   if(!response.ok)throw Error('Road data unavailable');
   const roads=parseRoads(await response.json());if(!roads.length)throw Error('No roads');
   const record={roads,time:Date.now()};memory.set(key,record);
   try{localStorage.setItem(key,JSON.stringify(record))}catch{}
   return roads;
  }finally{clearTimeout(timer)}
 })().finally(()=>pending.delete(key));
 pending.set(key,task);return task;
}
