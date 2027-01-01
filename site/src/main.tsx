import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '@crewlethq/tokens/css/fonts';
import './theme/theme.css';
import './theme/motion.css';
import './theme/kit.css';
import './theme/site.css';
import './theme/kit-styles';
import { App } from './App';

const root = document.getElementById('root') as HTMLElement, app = <StrictMode><App /></StrictMode>;
// A page built ahead is taken over as it is. The one page for every address that isn't there has to be drawn anew, for it names the address.
if (root.firstElementChild && !root.querySelector('[data-lost]')) hydrateRoot(root, app);
else createRoot(root).render(app);
