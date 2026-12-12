import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import { useCity } from '../../city/CityContext';
import { ChevronDownIcon, CloseIcon, LogoutIcon, MenuIcon, PinIcon, SearchIcon } from '../icons';
import { Brand } from './Brand';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `relative inline-flex min-h-11 items-center text-[15px] font-medium transition-colors ${
    isActive ? 'text-ink after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:rounded-full after:bg-signal' : 'text-muted hover:text-ink'
  }`;

/** Header for every page except login and register: brand, navigation, city and account. */
export function SiteHeader() {
  const { user, logout } = useAuth();
  const { city, openPicker } = useCity();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu after navigating.
  useEffect(() => setMenuOpen(false), [location.pathname]);

  const links = [
    { to: '/', label: 'Home', end: true },
    { to: '/events', label: 'Events' },
    ...(user ? [{ to: '/bookings', label: 'My bookings' }] : []),
    ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: 'Manage events' }] : []),
  ];

  const initials = user?.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-paper focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Brand />

        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={openPicker}
            className="hidden min-h-10 items-center gap-1.5 rounded-full border border-line-strong px-3.5 text-sm font-medium transition-colors hover:border-signal sm:inline-flex"
            aria-label={`City: ${city ?? 'All cities'}. Change city`}
          >
            <PinIcon size={15} className="text-signal" />
            {city ?? 'All cities'}
            <ChevronDownIcon size={15} className="text-muted" />
          </button>

          <Link
            to="/events"
            aria-label="Search events"
            className="inline-flex size-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            <SearchIcon size={19} />
          </Link>

          {user ? (
            <div className="hidden items-center gap-2 md:flex">
              <span
                title={`${user.name} (${user.email})`}
                className="inline-flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-signal to-violet text-sm font-bold text-white"
              >
                {initials}
              </span>
              <button
                type="button"
                onClick={logout}
                aria-label="Log out"
                title="Log out"
                className="inline-flex size-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink"
              >
                <LogoutIcon size={19} />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="inline-flex min-h-10 items-center rounded-full px-4 text-[15px] font-medium hover:bg-raised">
                Log in
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-10 items-center rounded-full bg-signal px-4 text-[15px] font-semibold text-white shadow-glow transition hover:bg-signal-hover"
              >
                Sign up
              </Link>
            </div>
          )}

          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-full hover:bg-raised md:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          >
            {menuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="animate-fade border-t border-line bg-canvas px-4 pb-5 pt-2 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `flex min-h-12 items-center border-b border-line text-base ${isActive ? 'text-signal' : ''}`}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <button type="button" onClick={openPicker} className="mt-3 flex min-h-11 w-full items-center gap-2 rounded-md border border-line-strong px-3 text-[15px]">
            <PinIcon size={16} className="text-signal" />
            {city ?? 'All cities'}
            <span className="ml-auto text-sm text-muted">Change</span>
          </button>
          {user ? (
            <div className="mt-3 flex items-center justify-between rounded-md bg-paper px-3 py-2.5">
              <span className="text-sm">
                <span className="block font-semibold">{user.name}</span>
                <span className="block text-muted">{user.email}</span>
              </span>
              <button type="button" onClick={logout} className="inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm hover:bg-raised">
                <LogoutIcon size={16} />
                Log out
              </button>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link to="/login" className="inline-flex min-h-11 items-center justify-center rounded-md border border-line-strong font-medium">
                Log in
              </Link>
              <Link to="/register" className="inline-flex min-h-11 items-center justify-center rounded-md bg-signal font-semibold text-white">
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
