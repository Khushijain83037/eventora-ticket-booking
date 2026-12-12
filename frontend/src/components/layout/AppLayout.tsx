import { Outlet, ScrollRestoration } from 'react-router';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/** Shell for the landing page and every signed-in page. */
export function AppLayout() {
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

/** Standard page width and padding for inner pages. */
export function PageContainer({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-7xl animate-rise px-4 py-8 sm:px-6 sm:py-10">{children}</div>;
}
