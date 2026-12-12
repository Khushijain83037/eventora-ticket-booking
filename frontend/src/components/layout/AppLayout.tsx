import { useEffect } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { useCity } from '../../city/CityContext';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/** Shell for the landing page and every signed-in page. */
export function AppLayout() {
  const { asked, openPicker } = useCity();
  // Ask for a city on the first visit to the site itself; login and sign-up stay uncluttered.
  useEffect(() => {
    if (!asked) openPicker();
  }, [asked, openPicker]);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
      {/* New pages open at the top; Back returns to where you were. */}
      <ScrollRestoration />
    </div>
  );
}
