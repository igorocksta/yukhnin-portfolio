import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {preloadInitialRoute} from './utils/routeLoaders';

if (typeof window !== 'undefined') {
  preloadInitialRoute(window.location.pathname);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
