import { createBrowserRouter, Link, Navigate, RouterProvider } from 'react-router';
import { AuthProvider } from './auth/AuthContext';
import { GuestOnly, RequireAdmin, RequireAuth } from './auth/guards';
import { AppLayout } from './components/layout/AppLayout';
import { ToastProvider } from './components/ui/Toast';
import { AdminPage } from './features/admin/AdminPage';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { MyBookingsPage } from './features/bookings/MyBookingsPage';
import { EventsPage } from './features/events/EventsPage';

function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="display mt-2 text-[34px]">This page isn't on the programme</h1>
      <p className="mt-2 text-muted">The link may be old or mistyped.</p>
      <Link to="/events" className="mt-6 inline-flex min-h-11 items-center rounded-md bg-ink px-4 font-medium text-white hover:bg-ink-soft">
        Back to events
      </Link>
    </div>
  );
}

const router = createBrowserRouter([
  { path: '/login', element: <GuestOnly><LoginPage /></GuestOnly> },
  { path: '/register', element: <GuestOnly><RegisterPage /></GuestOnly> },
  {
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/events" replace /> },
      { path: '/events', element: <EventsPage /> },
      { path: '/bookings', element: <MyBookingsPage /> },
      { path: '/admin', element: <RequireAdmin><AdminPage /></RequireAdmin> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </AuthProvider>
  );
}
