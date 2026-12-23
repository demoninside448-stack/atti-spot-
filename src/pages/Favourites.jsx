import {Link} from 'react-router-dom';
import {usePlan,FavouriteStar} from '../Planner';
import {useAppLocation} from '../LocationContext';
import {dishIllustration} from '../directory/dishImages';
import {businessIllustration} from '../directory/businessImages';
import BackButton from '../components/BackButton';

export default function Favourites(){
  const {saved}=usePlan();
  const {location}=useAppLocation();
  const items=saved.filter(x=>x.b?.locationId===location.id);
  const groups=[['Places',items.filter(x=>!x.d)],['Dishes',items.filter(x=>x.d)]];
  return <section className="container page favourites-page">
    <BackButton/>
    <h1>Favourites</h1>
    <p className="muted">Starred places and dishes in {location.name}, on this device.</p>
    {!items.length?<div className="panel favourite-empty"><span aria-hidden="true">☆</span><h2>No favourites yet</h2><p>Tap the star on a place or dish to find it here later.</p><Link className="btn" to="/restaurants">Explore places</Link></div>:groups.filter(([,list])=>list.length).map(([label,list])=><section key={label}><h2>{label}</h2><div className="favourite-list">
      {list.map(x=>{
        const actual=x.b.image||x.b.images?.[0];
        const photo=x.d?dishIllustration(x.d):actual||businessIllustration(x.b);
        const target=x.d?'/compare?name='+encodeURIComponent(x.d.name):'/business/'+encodeURIComponent(x.b.id);
        return <article className="panel favourite-row" key={x.id}>
          {photo&&<div className="favourite-photo"><img src={photo} alt={x.d?'Dish illustration':x.b.name} loading="lazy" decoding="async" onError={e=>e.currentTarget.parentElement.hidden=true}/>{(x.d||!actual)&&<small>Illustration</small>}</div>}
          <div className="favourite-copy"><Link to={target}>{x.d?.name||x.b.name}</Link>{x.d?<p className="small muted">{x.b.name}</p>:<p className="small muted">{x.b.locality||x.b.address||location.name}</p>}<Link className="atti-action" to={'/business/'+encodeURIComponent(x.b.id)}>View place</Link></div>
          <FavouriteStar b={x.b} d={x.d}/>
        </article>;
      })}
    </div></section>)}
  </section>;
}
