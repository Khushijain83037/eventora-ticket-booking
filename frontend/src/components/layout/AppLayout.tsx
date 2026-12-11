import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import { LogoutIcon } from '../icons';
import { Brand } from './Brand';

const navLink = ({ isActive }: { isActive: boolean }) =>
  `relative inline-flex min-h-11 items-center px-1 text-[15px] font-medium whitespace-nowrap transition-colors ${
    isActive ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-signal' : 'text-muted hover:text-ink'
  }`;

/** Shell for signed-in pages: brand, primary navigation and the account menu. */
export function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-paper focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-1 px-4 pt-3 sm:px-6 sm:pt-0">
          <div className="flex flex-1 items-center justify-between gap-4 sm:flex-none sm:py-3">
            <Brand />
            <button
              type="button"
              onClick={logout}
              className="inline-flex min-h-10 items-center gap-2 rounded-md px-2 text-sm text-muted hover:bg-ink/5 hover:text-ink sm:hidden"
            >
              <LogoutIcon size={16} />
              Log out
            </button>
          </div>
          <nav aria-label="Main" className="order-last -mx-1 flex w-full gap-6 overflow-x-auto px-1 sm:order-none sm:w-auto sm:overflow-visible">
            <NavLink to="/events" className={navLink}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLink}>
              My bookings
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navLink}>
                Manage events
              </NavLink>
            )}
          </nav>
          <div className="ml-auto hidden items-center gap-3 sm:flex">
            <span className="text-right text-sm leading-tight">
              <span className="block font-medium">{user?.name}</span>
              <span className="block text-muted">{user?.role === 'ADMIN' ? 'Administrator' : user?.email}</span>
            </span>
            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
              className="inline-flex size-10 items-center justify-center rounded-md text-muted hover:bg-ink/5 hover:text-ink"
            >
              <LogoutIcon />
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>
      <footer className="border-t border-line py-5 text-center text-sm text-muted">
        Bookings can be cancelled until the event starts.
      </footer>
    </div>
  );
}
