import {normalizePark,parkEntry} from './park.js';
import {screenLabel,todayMovies} from './theatre.js';
import {norm,timing} from '../logic.js';
export const ACTIVITY = {
  Cafes:{category:'cafe',kind:'cafe',title:'Cafes',search:'cafes or menu items',filters:['Menu listed']},
  Theatres:{category:'theatre',kind:'theatre',title:'Movies',search:'theatres or movies',filters:['Single screen','Now showing']},
  Parks:{category:'park',kind:'parks',title:'Parks',search:'parks or activities',filters:['Activities listed','Free entry']}
};
export function activityInfo(tab,b,menu=[],now=new Date()){
  if(tab==='Cafes'){
    const groups=[...new Set(menu.map(d=>d.section||d.foodCategory||'Menu'))];
    return {tags:groups.slice(0,4),summary:menu.length?menu.length+' menu '+(menu.length===1?'item':'items'):'Menu not confirmed',search:menu.flatMap(d=>[d.name,d.section,d.foodCategory]),filters:menu.length?['Menu listed']:[],rate:null};
  }
  if(tab==='Theatres'){
    const movies=todayMovies(b,now),screen=screenLabel(b.screenCount);
    const prices=movies.flatMap(m=>m.shows.map(s=>s.price)).filter(p=>p!==null);
    const rate=prices.length?Math.min(...prices):null;
    return {tags:screen?[screen]:[],summary:movies.length?movies.map(m=>m.title).join(' · ')+(rate===null?'':' · From ₹'+rate.toLocaleString('en-IN')):'Showtimes not confirmed',search:movies.map(m=>m.title),filters:[...(b.screenCount===1?['Single screen']:[]),...(movies.length?['Now showing']:[])],rate};
  }
  const p=normalizePark(b);
  return {tags:p.parkActivities.slice(0,3).map(a=>a.name),summary:parkEntry(p),search:[...p.parkActivities.flatMap(a=>[a.name,a.description]),...Object.values(p.parkFacilities)],filters:[...(p.parkActivities.length?['Activities listed']:[]),...(p.entryFee===0||(p.entryFee===null&&p.entryPolicy==='free')?['Free entry']:[])],rate:p.entryFee??(p.entryPolicy==='free'?0:null)};
}
export function activityMatches(b,info,{q='',filter='All',openOnly=false,now=new Date()}={}){
  return norm([b.name,b.address,b.locality,b.cuisine,...info.search].join(' ')).includes(norm(q)) &&
    (filter==='All'||info.filters.includes(filter)) &&
    (!openOnly||/^(Open|Closing)/.test(timing(b.openingHours,now)));
}
