import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import { useCity } from '../../city/CityContext';
import { useSaved } from '../../lib/saved';
import { ChevronDownIcon, CloseIcon, EditIcon, HeartIcon, LogoutIcon, MenuIcon, PinIcon, SearchIcon, TicketIcon } from '../icons';
import { Brand } from './Brand';

const NAV = [
  { label: 'Explore Events', category: '' },
  { label: 'Music', category: 'CONCERT' },
  { label: 'Comedy', category: 'COMEDY' },
  { label: 'Festivals', category: 'FESTIVAL' },
];

const iconButton =
  'relative inline-flex size-10 items-center justify-center rounded-md text-ink-soft transition-colors duration-150 hover:bg-raised hover:text-ink';

/**
 * Site navigation. It sits in the page flow and sticks to the top on scroll,
 * with a solid background so nothing shows through it.
 */
export function SiteHeader() {
  const { user, logout } = useAuth();
  const { city, openPicker } = useCity();
  const saved = useSaved(user?.id ?? null);
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [location.pathname, location.search]);

  const params = new URLSearchParams(location.search);
  const onEvents = location.pathname === '/events' && !params.has('saved');
  const isActive = (category: string) => onEvents && (params.get('category') ?? '') === category;
  const to = (category: string) => (category ? `/events?category=${category}` : '/events');

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-paper focus:px-3 focus:py-2 focus:shadow-pop"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-8 px-4 sm:px-6 lg:px-12">
        <Brand />

        <nav aria-label="Main" className="hidden h-full items-stretch gap-6 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.label}
              to={to(n.category)}
              aria-current={isActive(n.category) ? 'page' : undefined}
              className={`relative inline-flex items-center text-sm font-medium transition-colors duration-150 ${
                isActive(n.category)
                  ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-ink'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={openPicker}
            className="mr-1 hidden min-h-10 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-ink transition-colors duration-150 hover:bg-raised sm:inline-flex"
            aria-label={`Location: ${city ?? 'All cities'}. Change location`}
          >
            <PinIcon size={16} className="text-signal" />
            {city ?? 'All cities'}
            <ChevronDownIcon size={14} className="text-muted" />
          </button>

          <Link to="/events" aria-label="Search events" className={iconButton}>
            <SearchIcon size={19} />
          </Link>

          {user && (
            <Link to="/events?saved=1" aria-label={`Saved events (${saved.ids.length})`} className={iconButton}>
              <HeartIcon size={19} />
              {saved.ids.length > 0 && (
                <span className="tabular absolute right-0.5 top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-sun px-1 text-[10px] font-bold leading-4 text-ink">
                  {saved.ids.length}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <AccountMenu name={user.name} email={user.email} admin={user.role === 'ADMIN'} onLogout={logout} />
          ) : (
            <div className="ml-2 hidden items-center gap-2 sm:flex">
              <Link to="/login" className="inline-flex min-h-10 items-center rounded-md px-3 text-sm font-semibold text-ink hover:bg-raised">
                Log in
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-10 items-center rounded-md bg-signal px-4 text-sm font-semibold text-white shadow-button transition duration-150 hover:bg-signal-hover active:translate-y-px"
              >
                Sign up
              </Link>
            </div>
          )}

          <button
            type="button"
            className={`${iconButton} lg:hidden`}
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
        <div id="mobile-menu" className="animate-fade border-t border-line bg-canvas px-4 pb-5 pt-1 shadow-lift sm:px-6 lg:hidden">
          <nav aria-label="Mobile">
            {NAV.map((n) => (
              <Link
                key={n.label}
                to={to(n.category)}
                className={`flex min-h-12 items-center border-b border-line text-[15px] font-medium ${isActive(n.category) ? 'text-signal' : ''}`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={openPicker}
            className="flex min-h-12 w-full items-center gap-2 border-b border-line text-[15px] font-medium sm:hidden"
          >
            <PinIcon size={16} className="text-signal" />
            {city ?? 'All cities'}
            <span className="ml-auto text-sm text-muted">Change</span>
          </button>
          {!user && (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:hidden">
              <Link to="/login" className="inline-flex min-h-11 items-center justify-center rounded-md border border-line-strong bg-paper font-semibold">
                Log in
              </Link>
              <Link to="/register" className="inline-flex min-h-11 items-center justify-center rounded-md bg-signal font-semibold text-white shadow-button">
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

/** Initials button with the account links: bookings, saved, admin and log out. */
function AccountMenu({ name, email, admin, onLogout }: { name: string; email: string; admin: boolean; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname, location.search]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const item = 'flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-sm text-ink-soft transition-colors duration-150 hover:bg-raised hover:text-ink';

  return (
    <div ref={ref} className="relative ml-1.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu for ${name}`}
        className="inline-flex size-9 items-center justify-center rounded-full bg-sun text-[13px] font-bold text-ink ring-offset-2 ring-offset-canvas transition hover:ring-2 hover:ring-line-strong"
      >
        {initials}
      </button>
      {open && (
        <div role="menu" className="animate-pop absolute right-0 top-12 w-60 rounded-lg border border-line bg-paper p-1.5 shadow-pop">
          <div className="px-3 pb-2 pt-1.5">
            <p className="text-sm font-semibold">{name}</p>
            <p className="truncate text-[13px] text-muted">{email}</p>
          </div>
          <div className="border-t border-line pt-1.5">
            <Link role="menuitem" to="/bookings" className={item}>
              <TicketIcon size={16} />
              My bookings
            </Link>
            <Link role="menuitem" to="/events?saved=1" className={item}>
              <HeartIcon size={16} />
              Saved events
            </Link>
            {admin && (
              <Link role="menuitem" to="/admin" className={item}>
                <EditIcon size={16} />
                Manage events
              </Link>
            )}
            <button role="menuitem" type="button" onClick={onLogout} className={item}>
              <LogoutIcon size={16} />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
