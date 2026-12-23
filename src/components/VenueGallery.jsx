import {useEffect,useRef,useState} from 'react';
import {dishIllustration} from '../directory/dishImages';
import {businessIllustration} from '../directory/businessImages';

export function galleryPhotos(b,menu) {
  const unique=(items)=>[...new Map(items.filter(x=>typeof x.src==='string'&&x.src.trim()).map(x=>[x.src,x])).values()];
  const venue=unique([b.image,...(b.images||[])].map(src=>({src,name:b.name})));
  const actualDishes=unique(menu.flatMap(d=>[d.image,...(d.images||[])].map(src=>({src,name:d.name}))));
  const illustrative=unique(menu.map(d=>({src:dishIllustration(d),name:d.name})));
  return [
    {label:'Place photos',items:venue},
    {label:'Category illustration',items:venue.length?[]:[{src:businessIllustration(b),name:b.name+' · Category illustration'}]},
    {label:'Dish photos',items:actualDishes},
    {label:'Menu illustrations',items:illustrative},
  ].filter(g=>g.items.length);
}

function PhotoTile({item,illustrative=false,onClick}) {
  const [failed,setFailed]=useState(false);
  if(failed)return null;
  return <figure className="venue-gallery-tile">
    {onClick?<button type="button" onClick={onClick} aria-label={'View '+item.name}><img src={item.src} loading="lazy" decoding="async" alt={item.name+(illustrative?' illustration':'')} onError={()=>setFailed(true)}/></button>:<img src={item.src} loading="lazy" decoding="async" alt={item.name+(illustrative?' illustration':'')} onError={()=>setFailed(true)}/>}
    <figcaption>{item.name}</figcaption>
  </figure>;
}

export default function VenueGallery({business,menu,open,onOpenChange}) {
  const groups=galleryPhotos(business,menu);
  const count=groups.reduce((sum,g)=>sum+g.items.length,0);
  const [selected,setSelected]=useState(null);
  const ref=useRef(null);
  useEffect(()=>{
    const dialog=ref.current;
    if(open&&!dialog.open)dialog.showModal();
    if(!open&&dialog.open)dialog.close();
  },[open]);
  function show(item=null) {
    setSelected(item);
    onOpenChange(true);
  }
  function close(){onOpenChange(false);setSelected(null);}
  const mobileOpen=()=>show();
  // The hero's Photos button opens the same dialog, including on direct launch.
  return <>
    <section className="venue-card venue-gallery-card" aria-label="Photos">
      <div className="venue-gallery-heading"><h2>Photos</h2>{count>0&&<button className="atti-action" type="button" onClick={mobileOpen}>View all</button>}</div>
      {!groups.some(g=>g.label==='Place photos')&&<p className="small muted">No place photos added yet.</p>}
      {groups.map(group=><div className="venue-gallery-group" key={group.label}>
        <h3>{group.label}</h3>
        {group.label.includes('illustration')&&<p className="small muted">{group.label==='Category illustration'?'Illustration, not an actual photo of this place.':'Illustrations, not actual restaurant photos.'}</p>}
        <div className="venue-gallery-grid">{group.items.slice(0,6).map(item=><PhotoTile key={item.src} item={item} illustrative={group.label.toLowerCase().includes('illustration')} onClick={()=>show({...item,illustrative:group.label.toLowerCase().includes('illustration')})}/>)}</div>
      </div>)}
    </section>
    <dialog ref={ref} className="venue-photo-dialog" aria-labelledby="venue-photo-title" onClose={()=>{onOpenChange(false);setSelected(null)}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}}>
      <div className="venue-gallery-heading"><h2 id="venue-photo-title">Photos · {business.name}</h2><button type="button" className="atti-action" autoFocus onClick={close}>✕ Close</button></div>
      {open&&<>
        {selected&&<div className="venue-gallery-selected"><img src={selected.src} alt={selected.name+(selected.illustrative?' illustration':'')}/><p>{selected.name}{selected.illustrative?' · Illustration':''}</p><button className="atti-action" type="button" onClick={()=>setSelected(null)}>← All photos</button></div>}
        {!selected&&(!count?<p className="muted">No place photos added yet.</p>:groups.map(group=><section className="venue-gallery-group" key={group.label}><h3>{group.label}</h3>{group.label.includes('illustration')&&<p className="small muted">{group.label==='Category illustration'?'Illustration, not an actual photo of this place.':'Illustrations, not actual restaurant photos.'}</p>}<div className="venue-gallery-grid">{group.items.map(item=><PhotoTile key={item.src} item={item} illustrative={group.label.toLowerCase().includes('illustration')} onClick={()=>setSelected({...item,illustrative:group.label.toLowerCase().includes('illustration')})}/>)}</div></section>))}
      </>}
    </dialog>
  </>;
}
