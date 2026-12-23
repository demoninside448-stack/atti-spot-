import {Bucket,Compare} from './Planner';import {Review} from './Review';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, useLayoutEffect } from 'react';
import { useDirectory } from './DirectoryContext.jsx';
import { categoryById } from './directory/categories.js';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import MapPage from './pages/MapPage.jsx';
import { Restaurants, Food, Hangout, Shopping } from './pages/Listings.jsx';
import Search from './pages/Search.jsx';
import {GamingConsolePage} from './components/Gaming.jsx';
import {isGamingPreview} from './directory/gaming.js';
import Details from './pages/Details.jsx';
import { About, Contact, NotFound } from './pages/Static.jsx';

export default function App() {
  const { pathname, search } = useLocation();
  const { getById } = useDirectory();
  const [segment, id] = pathname.split('/').filter(Boolean);
  const detail = id && ['business','restaurants'].includes(segment) ? getById(id) : null;
  const category = new URLSearchParams(search).get('view')==='cafe'&&detail?.categories?.includes('cafe')?'cafe':detail?.primaryCategory || (segment==='business'&&isGamingPreview(id)?'gaming':null);
  const categoryTheme = { cafe:'cafe', gaming:'gaming', theatre:'theatre', park:'parks', tourist:'parks', 'hangout-other':'hangout' }[category];
  const detailPage = categoryTheme || (categoryById[category]?.group === 'shopping' ? 'shopping' : 'restaurants');
  const page = id && ['business','restaurants'].includes(segment) ? detailPage
    : ['home','restaurants','food','shopping','hangout','map','search','about','contact','bucket'].includes(segment) ? segment : 'home';
  useLayoutEffect(() => {
    document.documentElement.dataset.page = page;
  }, [page]);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <Layout>
      <ErrorBoundary key={pathname}>
      <Routes><Route path="/bucket" element={<Bucket/>}/><Route path="/compare" element={<Compare/>}/><Route path="/review" element={<Review/>}/>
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
      </ErrorBoundary>
    </Layout>
  );
}
