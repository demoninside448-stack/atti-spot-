import {createServer} from 'vite';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const server=await createServer({ssr:{noExternal:['leaflet']},server:{middlewareMode:true,hmr:false},appType:'custom',plugins:[{name:'stub-leaflet',enforce:'pre',resolveId(id){if(id==='leaflet')return '\0stub'},load(id){if(id==='\0stub')return 'export default {}'}}]});
try{
const load=async n=>server.ssrLoadModule('/src/'+n+'.jsx');
const App=(await load('App')).default;
const {default:VenueGallery,galleryPhotos}=await load('components/VenueGallery');
const testBusiness={name:'Test shop',image:'/shop-front.webp',images:['/shop-front.webp','/interior.webp','']};
assert.deepEqual(galleryPhotos(testBusiness,[{image:'/dish.webp'}]).map(x=>x.src),['/shop-front.webp','/interior.webp']);
assert.deepEqual(galleryPhotos({name:'No photos',images:[]},[{image:'/dish.webp'}]),[]);
const realGallery=renderToStaticMarkup(React.createElement(VenueGallery,{business:testBusiness,open:true,onOpenChange:()=>{}}));
assert(realGallery.includes('/shop-front.webp')&&realGallery.includes('/interior.webp')&&!realGallery.includes('Shop photos coming soon.'));
const emptyGallery=renderToStaticMarkup(React.createElement(VenueGallery,{business:{name:'No photos',images:[]},open:true,onOpenChange:()=>{}}));
assert.equal((emptyGallery.match(/Shop photos coming soon\./g)||[]).length,2);
assert(!emptyGallery.includes('<img')&&!emptyGallery.includes('View all'));
console.log('PASS actual shop gallery and mobile empty state');
const routePages={...(await load('pages/Listings')), ...(await load('pages/Static')),
 MapPage:(await load('pages/MapPage')).default,Search:(await load('pages/Search')).default,
 Details:(await load('pages/Details')).default,Favourites:(await load('pages/Favourites')).default,
 GamingConsolePage:(await load('components/Gaming')).GamingConsolePage,Review:(await load('Review')).Review};
const {ThemeProvider}=await load('ThemeContext'),{DirectoryProvider}=await load('DirectoryContext'),{LocationProvider}=await load('LocationContext');
const {Planner}=await load('Planner');const h=React.createElement;
const fixture={id:'qa-cafe',source:'OpenStreetMap',verificationStatus:'unverified',name:'QA Cafe',categories:['cafe'],primaryCategory:'cafe',locationId:'attur',locality:'Attur',lat:11.6,lng:78.6,description:'',images:[],facilities:[],offers:[]};
const fixtureCache=JSON.stringify({fetchedAtMs:Date.now(),items:[fixture]});
const routes={
'/':'Discover','/compare?name=Chicken%20Biryani':'Review bucket','/map':'Map: Attur','/restaurants':'Al-Mohideen','/food':'Biryani','/food?dish=Biryani':'Mutton Biryani','/shopping':'Shopping is on its way!','/hangout':'AJ Gaming World','/hangout?category=Theatres':'Padmalaya Theatre','/hangout?category=Gaming':'AJ Gaming World','/hangout?category=Cafes':'QA Cafe','/hangout?category=Parks':"Nehru Children","/business/qa-cafe":"Menu items and prices have not been confirmed yet.",'/business/aj-gaming-world-attur':'Available consoles','/business/aj-gaming-world-attur/console/PS2':'Downhill Domination','/business/aj-gaming-world-attur/console/PS4':'WWE 2K25','/business/aj-gaming-world-attur/console/PS5':'Grand Theft Auto VI','/business/vishwanath-cineplex-attur':'Single screen','/business/nehru-childrens-park-attur':'Activities','/business/al-mohideen-biryani-attur':'9787276158','/favourites':'No favourites yet','/bucket':'My food bucket','/search':'Search Attur','/about':'About','/contact':'Contact'};
for(const mode of ['light','dark']){
  global.document={documentElement:{dataset:{theme:mode}}};
  global.localStorage={getItem:k=>k==='atti-spot:theme'?mode:k==='atti-spot:osm:v1:attur'?fixtureCache:null};
  for(const [url,match] of Object.entries(routes)){
    const out=renderToStaticMarkup(h(MemoryRouter,{initialEntries:[url]},h(ThemeProvider,null,h(LocationProvider,null,h(Planner,null,h(DirectoryProvider,null,h(App,{routePages})))))));
    assert(out.includes(match),url+' missing '+match);
    assert(out.includes('role="switch" aria-checked="'+(mode==='dark')+'"'));
    if(url.includes('/console/')){assert.equal((out.match(/class="gaming-cover-card"/g)||[]).length,url.endsWith('PS2')?11:url.endsWith('PS4')?9:4);assert(!/View cover|View artwork|View cover &amp; details|igdb\.com/.test(out));assert.equal((out.match(/src="\/game-covers\//g)||[]).length,url.endsWith('PS2')?11:url.endsWith('PS4')?8:4);assert(out.includes('--console-photo'));}
    if(url==='/business/qa-cafe')assert(!out.includes('</section>0</div>'),'Stray zero in empty cafe');
    if(url.includes('category=Cafes'))assert(out.includes('gaming-thumbnail')&&out.includes('Illustration'));
    if(url==='/restaurants')assert(!out.includes('additional restaurant records'));
    if(url==='/business/al-mohideen-biryani-attur'){assert.equal((out.match(/Report incorrect information/g)||[]).length,1);assert.equal((out.match(/class="restaurant-menu-item/g)||[]).length,27);assert(out.includes('venue-gallery-card')&&out.includes('venue-photos-trigger')&&out.includes('Shop photos coming soon.')&&!out.includes('Menu illustrations')&&out.includes('not actual restaurant photos')&&out.includes('atti-back'));} 
    if(url.startsWith('/compare')){assert(out.includes('compare-actions')&&out.includes('atti-back')&&out.includes('class="atti-action"')&&out.includes('favourite-star')&&!out.includes('>Save</button>'));}
    if(url==='/bucket')assert(!out.includes('Saved dishes &amp; places'));
    if(url==='/favourites')assert(out.includes('Tap the star'));
    console.log('PASS',mode,url);
  }
}
const detailsSource=readFileSync('src/pages/Details.jsx','utf8');
assert(detailsSource.includes("<PlaceInfo key={'place-info-'+id}")&&detailsSource.includes("<VenueGallery key={'venue-gallery-'+id}"),'Sidebar sibling keys must be unique across rerenders');
console.log('PASS unique sidebar card keys');
const styles=readFileSync('src/components/gaming.css','utf8');
assert(styles.includes('repeat(5,minmax(0,1fr))')&&styles.includes('repeat(3,minmax(0,1fr))')&&styles.includes('repeat(2,minmax(0,1fr))'));
console.log('Responsive grid breakpoints present (browser QA separately).');
}finally{await server.close()}
