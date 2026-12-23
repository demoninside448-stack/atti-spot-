export const norm=s=>String(s??'').toLowerCase().replace(/பிரியாணி|பிரியானி|biriyani|briyani|biriani/g,'biryani').replace(/பரோட்டா|parott?a|paratha|parotha/g,'parotta').replace(/தோசை|dosai/g,'dosa').replace(/சிக்கன்/g,'chicken').replace(/கொத்து/g,'kothu').replace(/காபி/g,'coffee').replace(/மட்டன்/g,'mutton').replace(/[-_ ]+/g,' ').trim()
export function km(a,b){
 if(![a?.lat,a?.lng,b?.lat,b?.lng].every(Number.isFinite))return Infinity
 const r=Math.PI/180
 return 12742*Math.asin(Math.sqrt(Math.sin((a.lat-b.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((a.lng-b.lng)*r/2)**2))
}
export function timing(s,date=new Date()){
 if(s==='24/7')return 'Open'
 const m=/^(\d\d?):([0-5]\d)\s*[-–]\s*(\d\d?):([0-5]\d)$/.exec(s?.trim()||'')
 if(!m||+m[1]>23||+m[3]>24||(+m[3]===24&&+m[4]))return 'Timing not verified'
 const t=(date.getUTCHours()*60+date.getUTCMinutes()+330)%1440,a=m[1]*60+Number(m[2]),b=m[3]*60+Number(m[4])
 if(a===b)return 'Timing not verified'
 if(a<b?t<a||t>=b:t<a&&t>=b)return 'Closed'
 const left=(b-t+1440)%1440
 return left<=30?'Closing soon · '+left+' min left':'Open'
}
export function totals(rows){
 let subtotal=0,unknown=0,estimates=false
 for(const r of rows){const p=r.d.price??r.estimate;if(p==null||p==='')unknown+=r.qty;else{subtotal+=Number(p)*r.qty;if(r.d.price==null||r.d.source==='Demo'||r.d.source==='Personal note')estimates=true}}
 return {subtotal:Math.round(subtotal*100)/100,unknown,estimates}
}
export function unique(rows){return [...new Map(rows.map(r=>[r.b.id,r.b])).values()]}
export function orderBy(rows,key,location,price,biz){
 const value=r=>key==='near'?km(location,biz(r)):price(r)
 return key?[...rows].sort((a,b)=>{const x=value(a),y=value(b);return !Number.isFinite(x)?Number.isFinite(y)?1:0:!Number.isFinite(y)?-1:(key==='high'?-1:1)*(x-y)}):rows
}
export function nearest(origin,stops){
 let left=stops.slice(),p=origin,result=[]
 while(left.length){left.sort((a,b)=>km(p,a)-km(p,b));p=left.shift();result.push(p)}
 return result
}

export function bucketGroups(rows){
 const groups=new Map()
 rows.forEach((row,index)=>{
  const id=row.b.id
  if(!groups.has(id))groups.set(id,{b:row.b,items:[]})
  groups.get(id).items.push({row,index})
 })
 return [...groups.values()].map(g=>({...g,...totals(g.items.map(x=>x.row))}))
}
export function savePlan(data,plan){
 const plans=data.plans||[],id=plans.some(p=>p.id===data.activePlanId)?data.activePlanId:plan.id
 return {activePlanId:id,plans:[{...plan,id},...plans.filter(p=>p.id!==id)]}
}
export function loadPlan(plan){return {rows:plan.rows,budget:plan.budget??'',activePlanId:plan.id}}
export function clearBucket(){return {rows:[],budget:'',activePlanId:null}}


// Favourites are bookmarks, not ratings. Keep the original storage key
// so previously saved places/dishes remain available after the UI change.
export function toggleFavourite(items,b,d){
  const id=d?.id||b.id;
  return items.some(x=>x.id===id)
    ?items.filter(x=>x.id!==id)
    :[{id,b,d},...items];
}
