import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

/**
 * Hide the beat loader from index.html once the app has painted. It stays for at
 * least 700 ms on the first visit of a session so it reads as an intro, and is
 * dismissed straight away on later loads in the same session.
 */
const boot = document.getElementById('boot');
if (boot) {
  let seen = false;
  try {
    seen = sessionStorage.getItem('eventora.intro') === '1';
    sessionStorage.setItem('eventora.intro', '1');
  } catch {
    // Storage disabled: just show the short intro.
  }
  // A plain timer, not requestAnimationFrame: frames don't run in background
  // tabs, which would leave the loader covering the page.
  setTimeout(
    () => {
      boot.classList.add('done');
      setTimeout(() => boot.remove(), 400);
    },
    seen ? 0 : 700,
  );
}
