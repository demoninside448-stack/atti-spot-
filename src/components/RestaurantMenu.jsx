import {useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {useAppLocation} from '../LocationContext';
import {usePlan, money} from '../Planner';
import {totals} from '../logic';
import {dishIllustration} from '../directory/dishImages';

const dietLabels = {veg:'Veg', 'non-veg':'Non-Veg', both:'Veg & Non-Veg'};

function MenuPhoto({dish}) {
  const [failed, setFailed] = useState([]);
  const actual = dish.image || dish.images?.[0];
  const reference = dishIllustration(dish);
  const src = actual && !failed.includes(actual) ? actual : reference && !failed.includes(reference) ? reference : null;
  const illustrative = src && src !== actual;
  return <div className="restaurant-menu-photo">
    {src ? <><img src={src} alt={(illustrative ? 'Illustration of ' : '') + dish.name} loading="lazy" decoding="async" onError={()=>setFailed(prev=>[...prev,src])}/>{illustrative && <span className="restaurant-menu-photo-label">Illustration</span>}</> : <span className="restaurant-menu-photo-empty">No photo</span>}
  </div>;
}

export default function RestaurantMenu({business, menu, previewOnly=false}) {
  const {location} = useAppLocation();
  const {rows, add} = usePlan();
  const [category, setCategory] = useState(null);
  const root = useRef(null);
  const sections = new Map();
  for (const dish of menu) {
    const key = dish.section || dish.foodCategory || 'Menu';
    if (!sections.has(key)) sections.set(key, []);
    sections.get(key).push(dish);
  }
  const active = sections.has(category)?category:null;
  const visible = active ? [[active,sections.get(active)]] : Array.from(sections);
  const sameLocation = business.locationId===location.id;
  const {subtotal,unknown,estimates} = totals(rows);
  const count = previewOnly?0:rows.reduce((sum,r)=>sum+r.qty,0);
  const changeCategory = key => {
    setCategory(key);
    if (root.current && root.current.getBoundingClientRect().top < 0) root.current.scrollIntoView({block:'start'});
  };
  return <div className={'restaurant-menu'+(count?' restaurant-menu-has-bucket':'')} ref={root}>
    <div className="restaurant-menu-top"><h2>Menu</h2><span className="muted small">{menu.length} dishes</span></div>
    <div className="restaurant-menu-filters" role="group" aria-label="Menu categories">
      {[null,...sections.keys()].map(key=><button type="button" key={key??'all'} aria-pressed={active===key} className={'restaurant-menu-chip'+(active===key?' on':'')} onClick={()=>changeCategory(key)}>{key??'All'}</button>)}
    </div>
    <p className="restaurant-menu-note muted small">Illustrations are not actual restaurant photos.{menu.some(d=>d.price==null)&&' Contact the restaurant for current prices.'}</p>
    {!sameLocation&&!previewOnly&&<p className="notice">Switch to this restaurant’s location to add dishes to your bucket.</p>}
    {visible.map(([title,items])=><section className="restaurant-menu-section" key={title} aria-label={title}>
      <div className="restaurant-menu-section-title"><h3>{title}</h3><span className="muted small">{items.length} {items.length===1?'dish':'dishes'}</span></div>
      <div className="restaurant-menu-grid">
        {items.map(d=>{
          const qty=previewOnly?0:rows.find(r=>r.d.id===d.id&&r.b.id===business.id)?.qty||0;
          return <article className={'restaurant-menu-item'+(qty?' selected':'')} key={d.id}>
            {(d.image||d.images?.length||dishIllustration(d))&&<MenuPhoto dish={d}/>}
            <div className="restaurant-menu-info">
              {previewOnly?<strong className="restaurant-menu-name">{d.name}</strong>:<Link className="restaurant-menu-name" to={'/compare?name='+encodeURIComponent(d.name)}>{d.name}</Link>}
              <span className={'restaurant-menu-diet '+(d.diet||'unknown')}><i aria-hidden="true"/>{dietLabels[d.diet]||'Diet not verified'}</span>
              <div className="restaurant-menu-bottom">
                {d.price!=null&&<span className={'restaurant-menu-price'+(d.price==null?' muted':'')}>{d.price==null?'Price not verified':<>{money(d.price)}{(d.source==='Personal note'||d.source==='Demo')&&<small>Estimate</small>}</>}</span>}
                {sameLocation&&!previewOnly&&<button type="button" className="restaurant-menu-add" aria-label={qty?`Add another ${d.name} (${qty} in bucket)`:`Add ${d.name} to bucket`} onClick={()=>add(d,business)}>{qty?<>+ Add <span>{qty}</span></>:'+ Bucket'}</button>}
              </div>
            </div>
          </article>;
        })}
      </div>
    </section>)}
    {count>0&&<aside className="restaurant-menu-bucket" aria-label="Bucket summary">
      <div className="restaurant-menu-bucket-inner"><div className="restaurant-menu-bucket-copy" role="status"><strong>{count} {count===1?'item':'items'} in bucket</strong><small>{unknown?(subtotal?`${money(subtotal)} known · ${unknown} unpriced`:`${unknown} unpriced · Total unknown`):`${estimates?'Estimated total':'Total'} ${money(subtotal)}`}</small></div><Link className="btn" to="/bucket">View bucket →</Link></div>
    </aside>}
  </div>;
}
