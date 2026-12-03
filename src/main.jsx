import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { gameRoute } from './routes.js';
import './styles/global.css';

const { pathname, search, hash } = window.location;
const route = gameRoute(pathname, search);

if (route === 'legacy-journey') {
  window.history.replaceState(window.history.state, '', `/journey${search}${hash}`);
}

const Page = route === 'city'
  ? lazy(() => import('./city/CityGame.jsx'))
  : route === 'platform'
    ? lazy(() => import('./platform/PlatformHome.jsx'))
    : lazy(() => import('./App.jsx'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Suspense fallback={<p role="status">Loading Fire Flipper…</p>}>
      <Page />
    </Suspense>
  </StrictMode>,
);
