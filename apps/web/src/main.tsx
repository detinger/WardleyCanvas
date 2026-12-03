import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app/App';
import { registerStaleChunkReload } from '@/app/staleChunk';
import { initTheme } from '@/hooks/use-theme';

import '@/styles/fonts.css';
import '@/styles/globals.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element #root is missing from index.html');
}

// Recover from stale page chunks after a redeploy by reloading to the current build.
registerStaleChunkReload();

// Apply the saved light/dark preference before the first paint.
initTheme();

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
