import '@fontsource-variable/inter';
import '@/home.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App';

// Render once both faces have loaded, so the marks are measured against the final
// text, but don't keep a slow connection staring at a blank page for long.
const fonts = Promise.all([document.fonts.load('16px "Inter Variable"'), document.fonts.load('22px "Biro Script Plus"')]);
const timeout = new Promise((resolve) => setTimeout(resolve, 800));
Promise.race([fonts, timeout]).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
