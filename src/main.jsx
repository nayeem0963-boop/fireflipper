import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import CityGame from './city/CityGame.jsx';
import './styles/global.css';

const isCity = ['/', '/city', '/city/'].includes(window.location.pathname);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isCity ? <CityGame /> : (
      <main className="page-not-found">
        <h1>Page not found</h1>
        <a href="/">Play Fire Flipper City</a>
      </main>
    )}
  </StrictMode>,
);
