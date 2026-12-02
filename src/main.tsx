import './lib/zod-runtime';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { applyInitialEntry } from './app/initial-entry';
// Self-hosted OFL fonts: bundled with the app, no remote font requests.
import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import './styles/index.css';
import './styles/workspaces.css';
import './styles/today.css';
import './styles/appointments.css';
import './styles/accounts.css';
import './styles/pwa.css';
import './styles/planner.css';
import './styles/semantics.css';
import './styles/compact.css';
import './features/pwa/register';

// Fetch the bundled Latin font files once at start-up, so screens opened later
// still render in the intended typefaces if the device goes offline.
if ('fonts' in document)
  void Promise.allSettled([
    document.fonts.load('1rem "Geist Variable"'),
    document.fonts.load('620 1rem "Bricolage Grotesque Variable"'),
  ]);

const root = document.getElementById('root');
if (!root) throw new Error('Orbit root element is missing');
applyInitialEntry();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
