import {useEffect,useRef,useState} from 'react';

// This gallery is reserved exclusively for actual photos of the premises.
// Keep menu and category illustrations in their own existing UI sections.
export function galleryPhotos(b) {
  return [...new Set([b.image,...(b.images||[])].filter(src=>typeof src==='string'&&src.trim()))]
    .map(src=>({src,name:b.name}));
}

function PhotoTile({item,onClick,onError}) {
  return <figure className="venue-gallery-tile">
    <button type="button" onClick={onClick} aria-label={'View '+item.name}><img src={item.src} loading="lazy" decoding="async" alt={item.name} onError={onError}/></button>
    <figcaption>{item.name}</figcaption>
  </figure>;
}

function EmptyPhotos() {
  return <p className="small muted venue-gallery-empty">Shop photos coming soon.</p>;
}

export default function VenueGallery({business,open,onOpenChange}) {
  const [failed,setFailed]=useState([]);
  const photos=galleryPhotos(business).filter(item=>!failed.includes(item.src));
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
  function markFailed(src){
    setFailed(list=>list.includes(src)?list:[...list,src]);
    setSelected(item=>item?.src===src?null:item);
  }
  const gallery=(items)=><div className="venue-gallery-group"><div className="venue-gallery-grid">{items.map(item=><PhotoTile key={item.src} item={item} onClick={()=>show(item)} onError={()=>markFailed(item.src)}/>)}</div></div>;
  return <>
    <section className="venue-card venue-gallery-card" aria-label="Photos">
      <div className="venue-gallery-heading"><h2>Photos</h2>{photos.length>0&&<button className="atti-action" type="button" onClick={()=>show()}>View all</button>}</div>
      {photos.length?gallery(photos.slice(0,6)):<EmptyPhotos/>}
    </section>
    <dialog ref={ref} className="venue-photo-dialog" aria-labelledby="venue-photo-title" onClose={()=>{onOpenChange(false);setSelected(null)}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}}>
      <div className="venue-gallery-heading"><h2 id="venue-photo-title">Photos · {business.name}</h2><button type="button" className="atti-action" autoFocus onClick={close}>✕ Close</button></div>
      {open&&<>
        {selected&&<div className="venue-gallery-selected"><img src={selected.src} alt={selected.name} onError={()=>markFailed(selected.src)}/><p>{selected.name}</p><button className="atti-action" type="button" onClick={()=>setSelected(null)}>← All photos</button></div>}
        {!selected&&(photos.length?gallery(photos):<EmptyPhotos/>)}
      </>}
    </dialog>
  </>;
}
