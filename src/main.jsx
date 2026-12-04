import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router';
import CityGame from './city/CityGame.jsx';
import './styles/global.css';

const Arena = lazy(() => import('./arena/Arena.jsx'));
const Teaser = lazy(() => import('./teaser/Teaser.jsx'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<CityGame />} />
        <Route path="/city" element={<CityGame />} />
        <Route path="/arena" element={
          <Suspense fallback={<p>Loading Lantern Market Arena…</p>}><Arena /></Suspense>
        } />
        <Route path="/teaser" element={
          <Suspense fallback={<p>Loading teaser…</p>}><Teaser /></Suspense>
        } />
        <Route path="*" element={
          <main className="page-not-found">
            <h1>Page not found</h1>
            <Link to="/">Play Fire Flipper City</Link>
          </main>
        } />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
