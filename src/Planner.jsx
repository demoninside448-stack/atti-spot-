import {useContext,createContext,useState,useEffect,useRef} from 'react'
import {Link,useNavigate,useLocation,useSearchParams} from 'react-router-dom'
import {useAppLocation} from './LocationContext'
import {useDirectory} from './DirectoryContext'
import {km,timing,totals,unique,nearest,orderBy,norm,bucketGroups,savePlan,loadPlan,clearBucket,toggleFavourite} from './logic'
import {dishIllustration} from './directory/dishImages'
import BackButton from './components/BackButton'
const C=createContext(null)
export const usePlan=()=>useContext(C)
export const money=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2})
export function Planner({children}){
 const {location:l}=useAppLocation(),key='atti-trail-2-'+l.id
 const [data,set]=useState(()=>{try{const v=JSON.parse(localStorage.getItem(key));return v&&typeof v==='object'&&['rows','plans','saved','custom','recent','reports'].every(k=>!v[k]||Array.isArray(v[k]))?v:{}}catch{return {}}})
 const [warning,warn]=useState(''),[now,tick]=useState(new Date()),[route,routeTo]=useState(null)
 const patch=obj=>set(old=>({...old,...(typeof obj==='function'?obj(old):obj)}))
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(data))}catch{warn('Device storage unavailable. Changes last for this session only.')}},[data])
 useEffect(()=>{const id=setInterval(()=>tick(new Date()),30000);return()=>clearInterval(id)},[])
 const {rows=[],budget='',saved=[],recent=[],custom=[],plans=[],reports=[],offline=false,activePlanId=null}=data
 const update=rows=>{patch({rows});routeTo(null)}
 function add(d,b){if(!b||b.locationId!==l.id)return
 patch(old=>{const list=old.rows||[],r=list.find(x=>x.d.id===d.id&&x.b.id===b.id); return {rows:(r?list.map(x=>x===r?{...x,qty:x.qty+1}:x):[...list,{d,b,qty:1}]).filter(x=>!x.d.visit||x.b.id!==b.id)}});routeTo(null)}
 const alerts=unique(rows).filter(b=>timing(b.openingHours,now).startsWith('Closing'))
 const [dismissed,dismiss]=useState('')
 const keyAlert=alerts.map(b=>b.id).join('|')
 useEffect(()=>{if(!keyAlert)dismiss('')},[keyAlert])
 return <C.Provider value={{rows,update,add,patch,budget,saved,recent,custom,plans,reports,now,route,routeTo,offline,activePlanId}}>{warning&&<p role="alert">{warning}</p>}{children}{keyAlert&&keyAlert!==dismissed&&<aside role="alert" className="closing"><strong>{alerts.map(b=>b.name).join(', ')} closes soon</strong><p>Consider visiting first. Your stop order is unchanged.</p><Link to="/bucket" onClick={()=>dismiss(keyAlert)}>Review bucket</Link> <button className="chip" onClick={()=>dismiss(keyAlert)}>Continue anyway</button></aside>}</C.Provider>
}
export function Counter(){const {rows}=usePlan();return <Link className="basket" to="/bucket">Bucket · {rows.reduce((s,r)=>s+r.qty,0)}</Link>}
export function FavouriteStar({b,d}){
 const {saved,patch}=usePlan(),{location}=useAppLocation()
 if(!b||b.locationId!==location.id)return null
 const id=d?.id||b.id,on=saved.some(x=>x.id===id),name=d?.name||b.name
 const label=on?'Remove '+name+' from favourites':'Add '+name+' to favourites'
 return <button type="button" className="chip favourite-star" aria-pressed={on} aria-label={label} title={label} onClick={()=>patch(old=>({saved:toggleFavourite(old.saved||[],b,d)}))}><span aria-hidden="true">{on?'★':'☆'}</span></button>
}
export function Add({d,b}){
 const {add,rows}=usePlan(),{location}=useAppLocation()
 if(b?.locationId!==location.id)return null
 const n=rows.find(r=>r.d.id===d.id&&r.b.id===b.id)?.qty
 return <button className="btn" onClick={()=>add(d,b)}>{n?'Add another · '+n:'+ Bucket'}</button>
}
export function Status({b}){
 const {now}=usePlan()
 const s=timing(b?.openingHours,now)
 return <span className={s.startsWith('Clos')?'notice-time':'muted small'}>{s}{b?.openingHours&&s!=='Open'?' · '+b.openingHours:''}</span>
}
export function Sort({value,set,prices=true}){
 return <select aria-label="Sort results" className="sort" value={value} onChange={e=>set(e.target.value)}><option value="">Default order</option>{prices&&<><option value="low">Price · Low to high</option><option value="high">Price · High to low</option></>}<option value="near">Nearest to town centre</option></select>
}
export function Compare(){
 const [p]=useSearchParams(),name=p.get('name')||'',dir=useDirectory(),{location:l}=useAppLocation()
 const [sort,set]=useState(''),{rows}=usePlan()
 const list=orderBy(dir.dishes.filter(d=>norm(d.name)===norm(name)),sort,l,d=>d.price,d=>dir.getById(d.businessId))
 const entries=[...new Map(list.map(d=>[d.businessId,d])).values()]
 const photo=entries.map(dishIllustration).find(Boolean)
 return <section className="container page"><BackButton to="/food"/>
 <div className="trail-head">{photo&&<img src={photo} alt="Dish illustration"/>}<div><h1>{name}</h1><p>{entries.length} listed places in {l.name} · Straight-line distance from town centre</p>{photo&&<small>Illustrative image</small>}</div></div>
 <div className="tools"><Sort value={sort} set={set}/><Link className="atti-action" to="/bucket">Review bucket ({rows.length})</Link></div>
 {!entries.length&&<p>No matching menus here.</p>}
 {entries.map(d=>{const b=dir.getById(d.businessId);if(!b)return null
 return <article className="panel" key={b.id}><div className="tools"><h3>{b.name}</h3><strong>{d.price==null?'Price not verified':(d.source==='Personal note'?'My estimate · ':'')+money(d.price)}</strong></div>
 <p>{d.diet||'Diet not verified'} · {Number.isFinite(km(l,b))?km(l,b).toFixed(1)+' km':'Distance unknown'} · {b.source==='Demo'?'Demo listing':b.source==='IndiaRestros'?(b.sourceUrl?<a href={b.sourceUrl} target="_blank" rel="noopener noreferrer" title="Restaurant data source: IndiaRestros">Source</a>:'Directory listing'):b.source}</p><Status b={b}/>
 <div className="tools compare-actions"><Add d={d} b={b}/><FavouriteStar d={d} b={b}/><Link className="atti-action" to={'/business/'+b.id} state={{openMenu:true}}>More from this restaurant</Link>
 {b.phone&&<a className="atti-action" href={'tel:'+b.phone}>Call</a>}{b.source!=='Demo'&&Number.isFinite(km(l,b))&&<a className="atti-action" href={b.mapsUrl||'https://www.google.com/maps/dir/?api=1&destination='+b.lat+','+b.lng} target="_blank" rel="noreferrer">Directions ↗</a>}</div></article>})}</section>
}
function Share({text}){
 const [fallback,set]=useState(false),[msg,show]=useState('')
 return <><button className="chip" onClick={async()=>{try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);show('Copied for sharing')}}catch(e){if(e.name!=='AbortError')set(true)}}}>Share / copy</button>{msg}{fallback&&<textarea readOnly value={text} onFocus={e=>e.target.select()}/>}</>
}
const input=v=>v===''?'':Math.max(0,Math.min(999999,Number(v)||0))
export function Bucket(){
 const {location:l}=useAppLocation(),{rows,update,budget,plans,recent,patch,routeTo,now,activePlanId}=usePlan(),nav=useNavigate()
 const [msg,show]=useState(''),[open,toggle]=useState(false),[origin,start]=useState(l),[order,reorder]=useState(null),[busy,wait]=useState(false)
 const alive=useRef(false);useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);const stops=unique(rows),selected=order?.map(id=>stops.find(b=>b.id===id)).filter(Boolean)||stops
 const {subtotal,unknown,estimates}=totals(rows),remaining=Math.round((Number(budget)-subtotal)*100)/100,groups=bucketGroups(rows)
 const wallet=useRef(null),hasBudget=budget!==''&&budget!=null,percent=hasBudget&&Number(budget)>0?Math.round(subtotal/Number(budget)*100):0
 const totalLabel=unknown?'Known subtotal':estimates?'Estimated total':'Total expenses'
 const balanceLabel=unknown?(remaining<0?'At least over budget by':'Final balance unknown'):remaining<0?'Over budget by':'Remaining balance'
 const balanceColor=remaining<0?'over':unknown?'pending':remaining<=Number(budget)*.1?'pending':'good'
 const balanceText=!hasBudget?'Set cash amount':unknown&&remaining>=0?'—':money(Math.abs(remaining))
 const active=plans.some(p=>p.id===activePlanId)
 const text=['Atti Spot · '+l.name,...rows.map(r=>r.b.name+' — '+r.d.name+' × '+r.qty+' · '+(r.d.price!=null?money(r.d.price)+(r.d.source==='Personal note'?' estimate':''):r.estimate!==''&&r.estimate!=null?money(r.estimate)+' estimate':'price unknown')+' each'),totalLabel+' '+money(subtotal),...(hasBudget?['Cash in hand '+money(budget),balanceLabel+' '+balanceText]:[])].join('\n')
 function change(i,obj){update(rows.map((r,j)=>i===j?{...r,...obj}:r).filter(r=>r.qty>0));reorder(null);show('')}
 const alerts=stops.filter(b=>timing(b.openingHours,now).startsWith('Clos'))
 function move(i,n){const ids=selected.map(b=>b.id);[ids[i],ids[n]]=[ids[n],ids[i]];reorder(ids)}
 return <section className="container page bucket-page"><BackButton to="/food"/><div className="bucket-heading"><div><h1>My food bucket</h1><p className="muted small">Your plan in {l.name} · Saved automatically on this device</p></div><Link className="chip" to="/food">Continue exploring →</Link></div>
 {alerts.map(b=><p key={b.id} role="alert" className="notice-time">{b.name} · {timing(b.openingHours,now)}. Check before visiting. Your order is unchanged.</p>)}
 {rows.length===0?<div className="panel"><p>Pick a dish to start a plan in {l.name}.</p><Link className="btn" to="/food">Explore food</Link></div>:<>
 <div className="bucket-grid">
 <div className="bucket-list">
 <div className="bucket-columns bucket-thead"><span>Dish</span><span>Qty</span><span>Price / item</span><span>Total</span><span/></div>
 {groups.map(g=><article className="bucket-shop" key={g.b.id}>
 <div className="bucket-shop-head"><div><Link to={'/business/'+g.b.id} state={{openMenu:true}}>{g.b.name}</Link>{g.b.source==='Demo'&&<span className="bucket-demo">Demo</span>}<div><Status b={g.b}/></div></div><span className="small muted">{g.items.length} {g.items.length===1?'selection':'selections'}</span></div>
 {g.items.map(({row:{d,b,qty,estimate},index:i})=>{const photo=dishIllustration(d),price=d.price??estimate,known=price!=null&&price!=='',isEstimate=d.price==null||d.source==='Personal note'
 return <div className="bucket-columns bucket-item" key={d.id+'-'+b.id}>
 <div className="bucket-dish">{photo&&<img src={photo} alt="" loading="lazy"/>}<div><strong>{d.name}</strong>{d.visit?<small>Visit only</small>:photo&&<small>Illustrative image</small>}</div></div>
 <div className="bucket-qty">{!d.visit&&<><button aria-label={'Decrease '+d.name} disabled={qty===1} onClick={()=>change(i,{qty:qty-1})}>−</button><span>{qty}</span><button aria-label={'Increase '+d.name} onClick={()=>change(i,{qty:qty+1})}>+</button></>}</div>
 <div className="bucket-price">{d.visit?'—':d.price!=null?<><strong>{money(d.price)}</strong>{isEstimate&&<small>My estimate</small>}</>:<><label className="sr" htmlFor={'estimate-'+i}>Estimate for {d.name}</label><input id={'estimate-'+i} className="amount" min="0" type="number" inputMode="decimal" value={estimate??''} placeholder="₹ estimate" onChange={e=>change(i,{estimate:input(e.target.value)})}/><small>{known?'Your estimate':'Price unverified'}</small></>}</div>
 <div className="bucket-line-total">{known?(d.visit?'—':money(Number(price)*qty)):'—'}</div>
 <button className="bucket-remove" aria-label={'Remove '+d.name} title={'Remove '+d.name} onClick={()=>change(i,{qty:0})}>×</button>
 </div>})}
 <div className="bucket-shop-total"><span>{g.unknown?'Known subtotal':g.estimates?'Estimated subtotal':'Subtotal'}</span><strong>{money(g.subtotal)}</strong></div>
 </article>)}
 <div className="bucket-list-foot"><Link className="atti-action" to="/food">+ Add more dishes</Link><small className="muted">Prices and store timings may change.</small></div>
 </div>
 <aside ref={wallet} className="bucket-wallet" aria-label="My wallet">
 <h2>My Wallet</h2>
 <label htmlFor="cash-in-hand">Cash in hand (₹) <span className="muted small">Optional</span></label><input id="cash-in-hand" className="wallet-input" type="number" min="0" inputMode="decimal" value={budget} placeholder="Enter amount" onChange={e=>patch({budget:input(e.target.value)})}/>
 <div className="wallet-ledger">{groups.map(g=><div key={g.b.id}><span>{g.b.name}{g.unknown>0&&<small className="muted"> · partial</small>}</span><strong>−{money(g.subtotal)}</strong></div>)}</div>
 <div className="wallet-total"><span>{totalLabel}</span><strong>{money(subtotal)}</strong></div>
 {unknown>0&&<p className="bucket-price-note">{unknown} {unknown===1?'item has':'items have'} no price. Add personal estimates for a complete calculation.</p>}
 {hasBudget&&<><div className={'wallet-balance '+balanceColor} aria-live="polite"><small>{balanceLabel}</small><strong>{balanceText}</strong></div>{Number(budget)>0&&<><div className="wallet-progress-label"><span>{unknown?'At least used':'Budget used'}</span><strong>{percent}%</strong></div><div className="wallet-progress" role="progressbar" aria-label="Budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(percent,100)}><span className={remaining<0?'over':''} style={{width:Math.min(percent,100)+'%'}}/></div></>}</>}
 <small className="muted">{stops.length} {stops.length===1?'stop':'stops'} · {rows.filter(r=>!r.d.visit).reduce((n,r)=>n+r.qty,0)} food items</small>
 <div className="wallet-actions"><button className="btn" onClick={()=>{patch(old=>savePlan(old,{id:Date.now(),rows,budget,text}));show('Plan saved on this device.')}}>{active?'Update saved plan':'Save my plan'}</button><button className="chip" onClick={()=>toggle(!open)}>{open?'Hide route':'Plan route (optional)'}</button><Share text={text}/></div><p className="small muted" role="status">{msg}</p>
 </aside>
 </div>
 <div className="bucket-mobile-summary"><div><small>{totalLabel}</small><strong>{money(subtotal)}</strong></div><div><small>{hasBudget?balanceLabel:'Cash in hand'}</small><strong className={balanceColor}>{balanceText}</strong></div><button className="btn" onClick={()=>wallet.current?.scrollIntoView({behavior:'smooth',block:'start'})}>View wallet</button></div>
  {open&&<div className="panel"><h2>Choose your stops</h2><p>Start at {origin===l?l.name+' centre':'your GPS position'}. Route requests send coordinates to OSRM. Driving estimates exclude stops and traffic.</p>
 <button className="chip" onClick={()=>navigator.geolocation?.getCurrentPosition(p=>start({lat:p.coords.latitude,lng:p.coords.longitude}),()=>{start(l);show('Location unavailable. Town centre selected.')})}>Use GPS</button> <button className="chip" onClick={()=>start(l)}>Town centre</button>
 {selected.map((b,i)=><div key={b.id} className="tools"><span>{i+1}. {b.name}</span><div><button className="chip" disabled={!i} onClick={()=>move(i,i-1)}>↑</button><button className="chip" disabled={i===selected.length-1} onClick={()=>move(i,i+1)}>↓</button></div></div>)}
 <button className="chip" onClick={()=>reorder(nearest(origin,stops).map(b=>b.id))}>Use nearest first · straight line</button>
 {selected.some(b=>b.source==='Demo'||!Number.isFinite(km(origin,b)))?<p>Remove demo or unmapped stops before navigating.</p>:<button className="btn" disabled={busy} onClick={async()=>{
 wait(true);let result={stops:selected,origin}
 try{const res=await fetch('https://router.project-osrm.org/route/v1/driving/'+[origin,...selected].map(b=>b.lng+','+b.lat).join(';')+'?overview=full&geometries=geojson',{signal:AbortSignal.timeout(13000)})
 const route=(await res.json()).routes[0];result={...result,points:route.geometry.coordinates.map(([x,y])=>[y,x]),distance:route.distance,time:route.duration}}catch{}
 if(!alive.current)return;routeTo(result);wait(false);nav('/map?trail=1')
 }}>{busy?'Calculating…':'Show route on map'}</button>}</div>}
 </>}
 {!rows.length&&<p role="status">{msg}</p>}
 {rows.length>0&&<button className="chip" onClick={()=>{if(confirm('Clear this bucket? Saved plans stay available.')){update([]);reorder(null);toggle(false);patch(clearBucket());show('')}}}>Clear bucket</button>}<h2>Saved plans</h2>{!plans.length&&<p>No saved plans in {l.name} yet.</p>}
 {plans.map(p=><div key={p.id} className="panel"><pre>{p.text}</pre><div className="tools"><button className="chip" onClick={()=>{if(rows.length&&!confirm('Replace your current bucket with this plan?'))return;update(p.rows);patch(loadPlan(p));reorder(null);toggle(false);show('Saved snapshot loaded');window.scrollTo(0,0)}}>Open & edit</button><Share text={p.text}/><button className="chip" onClick={()=>{if(confirm('Delete this saved plan? Your current bucket will stay.'))patch({plans:plans.filter(x=>x!==p),...(activePlanId===p.id?{activePlanId:null}:{})})}}>Delete</button></div></div>)}
 <div><h2>Recently viewed</h2>{recent.map(x=><div className="tools panel" key={x.id}><Link to={'/business/'+x.b.id}>{x.b.name}</Link><FavouriteStar b={x.b}/></div>)}</div></section>
}
