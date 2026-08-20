import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Ensure window.fetch has both getter and setter in all browser contexts
if (typeof window !== 'undefined') {
  try {
    const origFetch = window.fetch;
    let activeFetch = origFetch ? origFetch.bind(window) : undefined;
    Object.defineProperty(window, 'fetch', {
      get() {
        return activeFetch;
      },
      set(val) {
        activeFetch = val;
      },
      configurable: true,
      enumerable: true,
    });
  } catch {
    // Ignore if not configurable
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
