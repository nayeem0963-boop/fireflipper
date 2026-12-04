import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import CityGame from './city/CityGame.jsx';
import './styles/global.css';

const Arena = lazy(() => import('./arena/Arena.jsx'));
const Teaser = lazy(() => import('./teaser/Teaser.jsx'));
const isTeaser = ['/teaser', '/teaser/'].includes(window.location.pathname);
const isArena = ['/arena', '/arena/'].includes(window.location.pathname);
const isCity = ['/', '/city', '/city/'].includes(window.location.pathname);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isTeaser ? <Suspense fallback={<p>Loading teaser…</p>}><Teaser /></Suspense> : isArena ? <Suspense fallback={<p>Loading Lantern Market Arena…</p>}><Arena /></Suspense> : isCity ? <CityGame /> : (
      <main className="page-not-found">
        <h1>Page not found</h1>
        <a href="/">Play Fire Flipper City</a>
      </main>
    )}
  </StrictMode>,
);

