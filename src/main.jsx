import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import CityGame from './city/CityGame.jsx';
import './styles/global.css';

const Arena = lazy(() => import('./arena/Arena.jsx'));
const isArena = ['/arena', '/arena/'].includes(window.location.pathname);
const isCity = ['/', '/city', '/city/'].includes(window.location.pathname);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isArena ? <Suspense fallback={<p>Loading Lantern Market Arena…</p>}><Arena /></Suspense> : isCity ? <CityGame /> : (
      <main className="page-not-found">
        <h1>Page not found</h1>
        <a href="/">Play Fire Flipper City</a>
      </main>
    )}
  </StrictMode>,
);
