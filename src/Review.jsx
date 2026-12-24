import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import BackButton from './components/BackButton'
import {usePlan} from './Planner'
import {useAppLocation} from './LocationContext'
import {useDirectory} from './DirectoryContext'
export function useRecent(b){
 const {patch}=usePlan(),{location}=useAppLocation()
 useEffect(()=>{if(b&&b.locationId===location.id)patch(s=>({recent:[{id:b.id,b},...(s.recent||[]).filter(x=>x.id!==b.id)].slice(0,12)}))},[b?.id,location.id])
}
export function PlaceInfo({b}){
 const {patch,rows,update}=usePlan(),{location}=useAppLocation(),[msg,set]=useState('')
 const dates=Object.entries(b.dates||{}).filter(([,value])=>value)
 return <div className="venue-tools venue-card">
 {b.locationId===location.id&&b.source!=='Demo'&&Number.isFinite(b.lat)&&Number.isFinite(b.lng)&&<div>{rows.some(r=>r.b.id===b.id)?<Link className="atti-action" to="/bucket">View bucket</Link>:<button className="chip" onClick={()=>update([...rows,{b,d:{id:'stop-'+b.id,name:'Visit only',price:0,visit:true},qty:1}])}>+ Add place to bucket</button>}</div>}
 {dates.length>0&&<details><summary>Last updated</summary>{dates.map(([k,v])=><p key={k}>{k} · {v}</p>)}</details>}
 <details><summary>Report incorrect information</summary><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.target);const r={name:b.name,id:Date.now(),reason:f.get('reason'),note:f.get('note')};patch(s=>({reports:[r,...(s.reports||[])]}));set('Saved to Local review on this device only.');e.target.reset()}}>
 <select className="sort" aria-label="Issue" name="reason">{['Price','Hours','Location','Permanently closed','Dish unavailable','Other'].map(x=><option key={x}>{x}</option>)}</select>
 <textarea name="note" maxLength="500" placeholder="What needs correcting?"/><button className="btn">Save local report</button><p role="status">{msg}</p></form></details></div>
}
export function Review(){
 const {reports,patch,plans,saved}=usePlan(),dir=useDirectory()
 const manual=dir.businesses.filter(b=>b.source==='Manual')
 return <section className="container page narrow"><BackButton/><h1>Local review</h1><p>Only this browser and selected town. Reports are not sent to a server.</p>
 <div className="panel">{plans.length} saved plans · {saved.length} favourites · {reports.filter(r=>!r.done).length} pending reports</div>
 <h2>Corrections</h2>{!reports.length&&<p>No local reports yet.</p>}
 {reports.map(r=><article key={r.id} className="panel"><strong>{r.name} · {r.reason}</strong><p>{r.note}</p><button className="chip" onClick={()=>patch({reports:reports.map(x=>r===x?{...r,done:!r.done}:x)})}>{r.done?'Reopen':'Mark reviewed'}</button></article>)}
 <button className="chip" onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(reports,null,2)],{type:'application/json'}));a.download='corrections.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}}>Export reports</button>
 <h2>Listing checks</h2>{manual.map(b=><article key={b.id} className="panel"><Link to={'/business/'+b.id}>{b.name}</Link><p>{b.ownerVerified?'Owner confirmed':'Owner confirmation pending'} · {b.openingHours||'Hours missing'} · {b.images.length} photos</p>
 {dir.dishes.some(d=>d.businessId===b.id)&&<p>{dir.dishes.filter(d=>d.businessId===b.id&&d.price==null).length} prices missing</p>}</article>)}</section>
}
