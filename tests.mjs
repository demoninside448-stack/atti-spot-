import assert from 'node:assert/strict'
import {timing,totals,unique,norm,nearest,orderBy} from './src/logic.js'
import {manualDishes} from './src/directory/manualData.js'
import {groupDishes} from './src/directory/dishGroups.js'
const t=new Date('2026-12-20T15:00:00Z')
assert.equal(timing('09:00-21:00',t),'Closing soon · 30 min left')
assert.equal(timing('09:00-22:00',t),'Open')
assert.equal(timing('09:00-20:30',t),'Closed')
assert.equal(timing('19:00-02:00',t),'Open')
assert.equal(timing('24/7',t),'Open')
assert.equal(timing(null,t),'Timing not verified')
assert.equal(norm('சிக்கன் பிரியாணி'),norm('Chicken Biriyani'))
assert.equal(norm('Parota'),norm('பரோட்டா'))
const a={id:1,lat:11,lng:78},b={id:2,lat:11.05,lng:78}
const rows=[{b:a,d:{price:125},qty:2},{b:a,d:{price:null},qty:1,estimate:70},{b,d:{price:null},qty:1}]
assert.deepEqual(totals(rows),{subtotal:320,unknown:1,estimates:true})
assert.deepEqual(unique(rows),[a,b])
assert.deepEqual(nearest(a,[b,a]),[a,b])
assert.deepEqual(orderBy([null,40,60],'high',a,x=>x),[60,40,null])
assert.deepEqual(orderBy([null,40,60],'low',a,x=>x),[40,60,null])
assert.equal(manualDishes.length,27);assert.equal(groupDishes(manualDishes).length,9)
console.log('15 logic checks passed')
import {bucketGroups,savePlan,loadPlan,clearBucket} from './src/logic.js'
const byShop=bucketGroups(rows)
assert.equal(byShop.length,2)
assert.equal(byShop[0].subtotal,320)
assert.equal(byShop[1].unknown,1)
const savedPlan={id:123,rows,budget:1000,text:'test'}
let data={rows,budget:1000,...savePlan({},savedPlan)}
assert.equal(data.activePlanId,123)
data={...data,...savePlan(data,{...savedPlan,id:456,budget:900})}
assert.equal(data.plans.length,1);assert.equal(data.plans[0].id,123);assert.equal(data.plans[0].budget,900)
const cleared={...data,...clearBucket()};assert.equal(cleared.rows.length,0);assert.equal(cleared.plans.length,1)
const restored={...cleared,...loadPlan(data.plans[0])};assert.equal(restored.rows.length,3);assert.equal(restored.budget,900)
assert.deepEqual(JSON.parse(JSON.stringify(restored)).rows,rows)
console.log('11 bucket group, save, clear, reload checks passed')

import {manualBusinesses} from './src/directory/manualData.js';
import {normalizeBusiness} from './src/directory/normalize.js';
import {consolesFor} from './src/directory/gaming.js';
import {normalizeTheatre,todayMovies,upcomingMovies,dateInIndia,screenLabel,showTime} from './src/directory/theatre.js';
const aj=manualBusinesses.find(b=>b.id==='aj-gaming-world-attur');
assert.deepEqual(consolesFor(aj).map(c=>c.id),['PS2','PS4','PS5']);
assert.deepEqual(aj.facilities,['AC','Multiplayer']);
assert(consolesFor(aj).every(c=>c.games.length===0&&c.hourlyPrice===null));
const cinemas=manualBusinesses.filter(b=>b.primaryCategory==='theatre');
assert.equal(cinemas.length,5);
assert(cinemas.every(b=>b.screenCount===1&&b.movieSchedule.length===0));
assert.equal(screenLabel(1),'Single screen');
assert.equal(screenLabel(null),null);
assert.equal(normalizeBusiness({id:'other-town',categories:['theatre']}).screenCount,null);
assert.equal(normalizeBusiness({id:'food',categories:['restaurant']}).screenCount,undefined);
const clock=new Date('2026-12-22T19:15:00Z');
assert.equal(dateInIndia(clock),'2026-12-23');
const example=normalizeTheatre({screenCount:1,movieSchedule:[{title:'Morning Movie',date:'2026-12-23',shows:[{time:'10:00',price:100},{time:'09:00',price:null},{time:'28:00',price:120}]},{title:'Evening Movie',date:'2026-12-23',shows:[{time:'18:00',price:150}]},{title:'Yesterday',date:'2026-12-22',shows:[{time:'10:00',price:100}]},{title:'Invalid',date:'2026-02-31'}],upcomingMovies:[{title:'Next Movie',releaseDate:'2026-12-24'},{title:'Past',releaseDate:'2026-12-22'}]});
assert.deepEqual(todayMovies(example,clock).map(m=>m.title),['Morning Movie','Evening Movie']);
assert.deepEqual(todayMovies(example,clock)[0].shows,[{time:'09:00',price:null},{time:'10:00',price:100}]);
assert.deepEqual(upcomingMovies(example,clock).map(m=>m.title),['Next Movie']);
assert.equal(showTime('18:05'),'6:05 PM');
assert.equal(showTime('00:00'),'12:00 AM');
assert.equal(showTime('12:00'),'12:00 PM');
console.log('16 gaming and single-screen programme checks passed');

import {normalizePark,parkEntry} from './src/directory/park.js';
import {activityInfo,activityMatches} from './src/directory/activity.js';
import {toBusiness} from './src/directory/osm.js';
const park=normalizeBusiness({id:'test-park',name:'Test park',categories:['park'],parkActivities:['Walking',{name:'Children’s play',price:0},{name:'Walking',price:-1},{}],parkFacilities:{walkingPath:'Available',parking:'Available'}});
assert.equal(parkEntry(park),'Entry fee not confirmed');
assert.deepEqual(park.parkActivities.map(a=>a.name),['Walking','Children’s play']);
assert.equal(park.parkActivities[0].price,null);
assert.equal(park.parkActivities[1].price,0);
assert.equal(park.parkFacilities.restrooms,null);
assert.equal(parkEntry({entryFee:0}),'Free entry');
assert.equal(parkEntry({entryPolicy:'paid'}),'Paid entry · price on enquiry');
assert.equal(parkEntry({entryFee:30}),'₹30 entry');
assert.equal(normalizeBusiness({categories:['restaurant']}).parkActivities,undefined);
const osmPark=toBusiness({type:'node',id:123,lat:11.6,lon:78.6,tags:{name:'Test',leisure:'park',fee:'no',toilets:'yes'}},{id:'attur'},'2026-12-23');
assert.equal(osmPark.entryFee,0);
assert.equal(osmPark.parkFacilities.restrooms,'Available');
assert.equal(osmPark.parkActivities.length,0);
const pInfo=activityInfo('Parks',park);
assert(activityMatches(park,pInfo,{q:'walking',filter:'Activities listed'}));
assert(!activityMatches(park,pInfo,{filter:'Free entry'}));
assert(!activityMatches(park,pInfo,{openOnly:true}));
const cInfo=activityInfo('Cafes',{name:'Test cafe'},[{name:'Coffee',foodCategory:'Drinks'}]);
assert(activityMatches({name:'Test cafe'},cInfo,{q:'coffee',filter:'Menu listed'}));
assert(!activityMatches({},activityInfo('Cafes',{}),{filter:'Menu listed'}));
assert.deepEqual(activityInfo('Theatres',example,[],clock).filters,['Single screen','Now showing']);
assert.equal(activityInfo('Theatres',example,[],clock).rate,100);
assert.equal(activityInfo('Theatres',example,[],new Date('2026-12-25')).rate,null);
console.log('20 cafe, theatre and park listing checks passed');

import {examplesFor,collectionFor,displayCover,coverFrame} from './src/directory/gameCatalog.js';
import {readFileSync as readCoverFile,readdirSync as listCoverFiles} from 'node:fs';
assert.deepEqual(['PS2','PS4','PS5'].map(id=>examplesFor(id).length),[11,9,4]);
assert(examplesFor('PS2').some(g=>g.name==='God of War II'));
assert(examplesFor('PS4').some(g=>g.name==='WWE 2K25'));
assert(examplesFor('PS5').some(g=>g.name==='WWE 2K24'));
assert(examplesFor('PS5').some(g=>g.name==='Cricket 26'));
assert(examplesFor('PS5').some(g=>g.name==='Grand Theft Auto VI'));
assert(examplesFor('PS5').find(g=>g.name==='God of War (2018)').note.includes('PS4'));
for(const id of ['PS2','PS4','PS5']){
  assert.equal(new Set(examplesFor(id).map(g=>g.name)).size,examplesFor(id).length);
  assert(examplesFor(id).every(g=>displayCover(g)===g.cover));
  for(const game of examplesFor(id).filter(g=>g.cover)){
    const bytes=readCoverFile('public'+game.cover);
    assert.equal(bytes.toString('ascii',0,4),'RIFF');
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
  }
}
const allCovers=['PS2','PS4','PS5'].flatMap(examplesFor).map(displayCover).filter(Boolean);
assert.equal(allCovers.length,23);
assert.equal(new Set(allCovers).size,22);
assert.deepEqual([...new Set(allCovers.map(s=>s.split('/').pop()))].sort(),listCoverFiles('public/game-covers').sort());
assert.equal(examplesFor('PS4').find(g=>g.name==='Grand Theft Auto V').cover,null);
assert(examplesFor('PS5').find(g=>g.name==='WWE 2K24').frontOnly);
assert.equal(displayCover({cover:'https://images.igdb.com/igdb/image/upload/t_cover_big/example.webp'}),null);
assert(collectionFor({id:'PS2',games:[]}).example);
assert(!collectionFor({id:'PS2',games:['Grand Theft Auto: San Andreas']}).example);
assert.equal(collectionFor({id:'PS2',games:['Custom game']}).items[0].cover,null);
assert.equal(displayCover({cover:'javascript:alert(1)'}),null);
assert(aj.consoles.every(c=>c.games.length===0)); // no fabricated venue inventory
const nehru=manualBusinesses.find(b=>b.id==='nehru-childrens-park-attur');
assert(nehru&&nehru.primaryCategory==='park'&&nehru.source==='Manual');
assert(nehru.lat>11.59&&nehru.lat<11.60&&nehru.lng>78.59&&nehru.lng<78.60);
assert(nehru.entryFee===null&&nehru.openingHours===null&&nehru.verificationStatus==='unverified');
console.log('Owner-selected catalogue, all 22 local cover files and park checks passed');

// Verify the exact cover windows for padded files/wraparound cover.
const framed=['PS2','PS4','PS5'].flatMap(examplesFor).filter(g=>g.coverCrop);
assert.equal(framed.length,4); // three unique images, one shared PS4/PS5 cover
for(const game of framed){
  const {sourceWidth,sourceHeight,x,y,width,height}=game.coverCrop;
  const style=coverFrame(game);
  const frameW=sourceWidth/(parseFloat(style.width)/100);
  const frameH=sourceHeight/(parseFloat(style.height)/100);
  const frameX=-parseFloat(style.left)/100*frameW;
  const frameY=-parseFloat(style.top)/100*frameH;
  assert(Math.abs(frameW/frameH-3/4)<.000001);
  assert(frameX>=x-.001&&frameX+frameW<=x+width+.001);
  assert(frameY>=y-.001&&frameY+frameH<=y+height+.001);
  assert(x+width<=sourceWidth&&y+height<=sourceHeight);
}
assert.equal(coverFrame(examplesFor('PS2')[0]),undefined);
console.log('Cover crop geometry verified; source artwork preserved.');

const {toggleFavourite}=await import('./src/logic.js');
const fb={id:'favourite-place',locationId:'attur',name:'Example place'},fd={id:'favourite-dish',name:'Example dish'};
let favourites=toggleFavourite([],fb);
assert.equal(favourites.length,1);
favourites=toggleFavourite(favourites,fb,fd);
assert.equal(favourites.length,2);
favourites=toggleFavourite(JSON.parse(JSON.stringify(favourites)),fb);
assert.equal(favourites.length,1);
assert.equal(favourites[0].id,fd.id);
assert.equal(toggleFavourite(favourites,fb,fd).length,0);
console.log('PASS favourite star toggle, legacy saved data and storage roundtrip');
