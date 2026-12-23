import {Planner} from './Planner';import {useAppLocation} from './LocationContext';
function Root(){const {location}=useAppLocation();return <Planner key={location.id}><DirectoryProvider><App /></DirectoryProvider></Planner>}
import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { LocationProvider } from './LocationContext.jsx';
import { DirectoryProvider } from './DirectoryContext.jsx';
import { ThemeProvider } from './ThemeContext.jsx';
import './styles.css';
createRoot(document.getElementById('root')).render(
  <React.StrictMode><HashRouter><ThemeProvider><LocationProvider><Root/></LocationProvider></ThemeProvider></HashRouter></React.StrictMode>);

import './visual.css';
import './model-one.css';

import './trail.css';
// Standalone install support on production/preview builds. Keeping registration
// out of development avoids interfering with Vite's live reload.
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.top === window.self) {
  const registerApp = () => navigator.serviceWorker.register('/sw.js', {scope:'/',updateViaCache:'none'})
    .catch(error => console.warn('Atti Spot app registration failed:', error));
  if (document.readyState === 'complete') registerApp();
  else window.addEventListener('load', registerApp, {once:true});
}

import "./action-controls.css";
