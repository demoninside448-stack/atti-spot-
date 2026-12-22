import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {usePlan,Save,Status} from './Planner'
import {useAppLocation} from './LocationContext'
import {useDirectory} from './DirectoryContext'
export function useRecent(b){
 const {patch}=usePlan(),{location}=useAppLocation()
 useEffect(()=>{if(b&&b.locationId===location.id)patch(s=>({recent:[{id:b.id,b},...(s.recent||[]).filter(x=>x.id!==b.id)].slice(0,12)}))},[b?.id,location.id])
}
export function PlaceInfo({b}){
 const {patch,rows,update}=usePlan(),{location}=useAppLocation(),[msg,set]=useState('')
 return <div className="panel"><div className="tools"><Save b={b}/><Status b={b}/><span>{b.ownerVerified?'Confirmed by owner':'Owner confirmation pending'}</span></div>
 <p>Facilities · {b.facilities.join(', ')||'Not verified'}</p><p>Offers · {b.offers.join(', ')||'No confirmed offers'}</p>
 {b.locationId===location.id&&b.source!=='Demo'&&Number.isFinite(b.lat)&&Number.isFinite(b.lng)&&<div className="tools">{rows.some(r=>r.b.id===b.id)?<Link to="/bucket">In bucket · Review stops</Link>:<button className="chip" onClick={()=>update([...rows,{b,d:{id:'stop-'+b.id,name:'Visit only',price:0,visit:true},qty:1}])}>+ Add stop</button>}</div>}
 <LocalMenu b={b}/><details><summary>Last updated</summary>{['Menu','Prices','Hours','Photos','Offers'].map(k=><p key={k}>{k} · {b.dates[k]||'Date not recorded'}</p>)}</details>
 <details><summary>Report incorrect information</summary><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.target);const r={name:b.name,id:Date.now(),reason:f.get('reason'),note:f.get('note')};patch(s=>({reports:[r,...(s.reports||[])]}));set('Saved to Local review on this device only.');e.target.reset()}}>
 <select className="sort" aria-label="Issue" name="reason">{['Price','Hours','Location','Permanently closed','Dish unavailable','Other'].map(x=><option key={x}>{x}</option>)}</select>
 <textarea name="note" maxLength="500" placeholder="What needs correcting?"/><button className="btn">Save local report</button><p role="status">{msg}</p></form></details></div>
}
export function Review(){
 const {reports,patch,plans,saved}=usePlan(),dir=useDirectory()
 const manual=dir.businesses.filter(b=>b.source==='Manual')
 return <section className="container page narrow"><h1>Local review</h1><p>Only this browser and selected town. Reports are not sent to a server.</p>
 <div className="panel">{plans.length} saved plans · {saved.length} favourites · {reports.filter(r=>!r.done).length} pending reports</div>
 <h2>Corrections</h2>{!reports.length&&<p>No local reports yet.</p>}
 {reports.map(r=><article key={r.id} className="panel"><strong>{r.name} · {r.reason}</strong><p>{r.note}</p><button className="chip" onClick={()=>patch({reports:reports.map(x=>r===x?{...r,done:!r.done}:x)})}>{r.done?'Reopen':'Mark reviewed'}</button></article>)}
 <button className="chip" onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(reports,null,2)],{type:'application/json'}));a.download='corrections.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}}>Export reports</button>
 <h2>Listing checks</h2>{manual.map(b=><article key={b.id} className="panel"><Link to={'/business/'+b.id}>{b.name}</Link><p>{b.ownerVerified?'Owner confirmed':'Owner confirmation pending'} · {b.openingHours||'Hours missing'} · {b.images.length} photos</p>
 {dir.dishes.some(d=>d.businessId===b.id)&&<p>{dir.dishes.filter(d=>d.businessId===b.id&&d.price==null).length} prices missing</p>}</article>)}</section>
}

function LocalMenu({b}){
 const {patch,custom}=usePlan(),{location}=useAppLocation(),[msg,set]=useState('')
 if(b.source==='Demo'||b.locationId!==location.id)return null
 function submit(e){
  e.preventDefault()
  const f=new FormData(e.target),name=f.get('dish').trim()
  if(!name)return
  const id='local-'+b.id+'-'+name.toLowerCase()
  const item={businessId:b.id,id,locationId:b.locationId,source:'Personal note',name,price:Number(f.get('cost')),section:f.get('section').trim()||'Other dishes',foodCategory:f.get('section').trim()||'Other dishes',diet:f.get('diet')||null}
  patch({custom:[item,...custom.filter(x=>x.id!==id)]});set('Saved on this device. Existing plans keep their saved prices.');e.target.reset()
 }
 return <details><summary>My menu notes</summary><p>Personal estimates for comparison. They are not published or verified.</p>
 <form className="notes" onSubmit={submit}><input required maxLength="70" name="dish" placeholder="Dish, e.g. Chicken Biryani"/><input name="section" placeholder="Category, e.g. Biryani" maxLength="45"/><input type="number" name="cost" min="0" max="999999" step=".01" required placeholder="Price ₹ per item"/>
 <select name="diet"><option value="">Diet unknown</option><option value="veg">Veg</option><option value="non-veg">Non-Veg</option></select><button className="btn">Save price note</button></form><p role="status">{msg}</p>
 {custom.filter(d=>d.businessId===b.id).map(d=><div className="tools" key={d.id}>{d.name} · ₹{d.price}<button className="chip" onClick={()=>patch({custom:custom.filter(x=>x.id!==d.id)})}>Remove note</button></div>)}</details>
}
