import { createBrowserRouter, Link, RouterProvider } from 'react-router';
import { AuthProvider } from './auth/AuthContext';
import { GuestOnly, RequireAdmin, RequireAuth } from './auth/guards';
import { CityProvider } from './city/CityContext';
import { AppLayout } from './components/layout/AppLayout';
import { ToastProvider } from './components/ui/Toast';
import { AdminPage } from './features/admin/AdminPage';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { MyBookingsPage } from './features/bookings/MyBookingsPage';
import { EventDetailsPage } from './features/events/EventDetailsPage';
import { EventsPage } from './features/events/EventsPage';
import { LandingPage } from './features/landing/LandingPage';
import { usePageTitle } from './lib/usePageTitle';

function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="font-mono text-sm text-signal">404</p>
      <h1 className="display mt-2 text-[34px]">This page isn't on the programme</h1>
      <p className="mt-2 text-muted">The link may be old or mistyped.</p>
      <Link to="/" className="mt-6 inline-flex min-h-11 items-center rounded-md bg-signal px-5 font-semibold text-white shadow-button hover:bg-signal-hover">
        Back to home
      </Link>
    </div>
  );
}

const router = createBrowserRouter([
  { path: '/login', element: <GuestOnly><LoginPage /></GuestOnly> },
  { path: '/register', element: <GuestOnly><RegisterPage /></GuestOnly> },
  {
    // The landing page is public; event listings and everything else need a login (the API protects them too).
    element: <AppLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: '/events', element: <RequireAuth><EventsPage /></RequireAuth> },
      { path: '/events/:id', element: <RequireAuth><EventDetailsPage /></RequireAuth> },
      { path: '/bookings', element: <RequireAuth><MyBookingsPage /></RequireAuth> },
      { path: '/admin', element: <RequireAuth><RequireAdmin><AdminPage /></RequireAdmin></RequireAuth> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <CityProvider>
          <RouterProvider router={router} />
        </CityProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
