import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';

// Load web fonts asynchronously without inline scripts (keeps strict CSP intact and avoids blocking FCP/LCP).
const fontHref =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap';
if (!document.querySelector(`link[href="${fontHref}"]`)) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = fontHref;
  document.head.appendChild(link);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
