import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';

const Game = /^\/city\/?$/.test(window.location.pathname)
  ? lazy(() => import('./city/CityGame.jsx'))
  : lazy(() => import('./App.jsx'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Suspense fallback={<p role="status">Loading Fire Flipper…</p>}>
      <Game />
    </Suspense>
  </StrictMode>,
);
