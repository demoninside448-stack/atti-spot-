import {Bucket,Compare} from './Planner';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, useLayoutEffect, lazy, Suspense } from 'react';
import { useDirectory } from './DirectoryContext.jsx';
import { categoryById } from './directory/categories.js';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';




import {isGamingPreview} from './directory/gaming.js';




// Route styles stay eager in the original cascade order, so navigation
// cannot reorder approved visuals as route chunks arrive.
import './components/gaming.css';
import './components/activity.css';
import './pages/venue.css';
import './components/theatre.css';

const named=(load,name)=>lazy(()=>load().then(module=>({default:module[name]})));
const listings=()=>import('./pages/Listings.jsx');
const statics=()=>import('./pages/Static.jsx');
const lazyPages={
 MapPage:lazy(()=>import('./pages/MapPage.jsx')),
 Restaurants:named(listings,'Restaurants'),Food:named(listings,'Food'),
 Hangout:named(listings,'Hangout'),Shopping:named(listings,'Shopping'),
 Search:lazy(()=>import('./pages/Search.jsx')),
 GamingConsolePage:named(()=>import('./components/Gaming.jsx'),'GamingConsolePage'),
 Details:lazy(()=>import('./pages/Details.jsx')),
 Favourites:lazy(()=>import('./pages/Favourites.jsx')),
 Review:named(()=>import('./Review.jsx'),'Review'),
 About:named(statics,'About'),Contact:named(statics,'Contact'),NotFound:named(statics,'NotFound'),
};

export default function App({routePages=lazyPages}) {
  const {MapPage,Restaurants,Food,Hangout,Shopping,Search,GamingConsolePage,Details,Favourites,Review,About,Contact,NotFound}=routePages;
  const { pathname, search } = useLocation();
  const { getById } = useDirectory();
  const [segment, id] = pathname.split('/').filter(Boolean);
  const detail = id && ['business','restaurants'].includes(segment) ? getById(id) : null;
  const category = new URLSearchParams(search).get('view')==='cafe'&&detail?.categories?.includes('cafe')?'cafe':detail?.primaryCategory || (segment==='business'&&isGamingPreview(id)?'gaming':null);
  const categoryTheme = { cafe:'cafe', gaming:'gaming', theatre:'theatre', park:'parks', tourist:'parks', 'hangout-other':'hangout' }[category];
  const detailPage = categoryTheme || (categoryById[category]?.group === 'shopping' ? 'shopping' : 'restaurants');
  const page = id && ['business','restaurants'].includes(segment) ? detailPage
    : ['home','restaurants','food','shopping','hangout','map','search','about','contact','bucket','favourites'].includes(segment) ? segment : 'home';
  useLayoutEffect(() => {
    document.documentElement.dataset.page = page;
  }, [page]);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <Layout>
      <ErrorBoundary key={pathname}>
      <Suspense fallback={<section className="container page" role="status"><p className="muted">Loading…</p></section>}>
      <Routes><Route path="/bucket" element={<Bucket/>}/><Route path="/favourites" element={<Favourites/>}/><Route path="/compare" element={<Compare/>}/><Route path="/review" element={<Review/>}/>
        <Route path="/" element={<Home />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/restaurants" element={<Restaurants />} />
        <Route path="/restaurants/:id" element={<Details />} />
        <Route path="/business/:id" element={<Details />} />
        <Route path="/business/:id/console/:console" element={<GamingConsolePage/>} />
        <Route path="/search" element={<Search />} />
        <Route path="/food" element={<Food />} />
        <Route path="/shopping" element={<Shopping />} />
        <Route path="/hangout" element={<Hangout />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}
