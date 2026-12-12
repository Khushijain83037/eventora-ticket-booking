import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import { useCity } from '../../city/CityContext';
import { useSaved } from '../../lib/saved';
import { ChevronDownIcon, CloseIcon, EditIcon, HeartIcon, LogoutIcon, MenuIcon, PinIcon, SearchIcon, TicketIcon } from '../icons';
import { Brand } from './Brand';

/** Top navigation: everything, then the categories people browse most. */
const NAV = [
  { label: 'Events', category: '' },
  { label: 'Music', category: 'CONCERT' },
  { label: 'Comedy', category: 'COMEDY' },
  { label: 'Festivals', category: 'FESTIVAL' },
  { label: 'Workshops', category: 'WORKSHOP' },
  { label: 'Sports', category: 'SPORTS' },
];

const iconButton =
  'relative inline-flex size-10 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-raised hover:text-ink';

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
    <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/85 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-paper focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:h-[72px]">
        <Brand />

        <nav aria-label="Main" className="mx-auto hidden items-center gap-7 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.label}
              to={to(n.category)}
              aria-current={isActive(n.category) ? 'page' : undefined}
              className={`relative inline-flex min-h-11 items-center text-[15px] font-medium transition-colors ${
                isActive(n.category)
                  ? 'text-ink after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-signal'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <button
            type="button"
            onClick={openPicker}
            className="mr-1 hidden min-h-10 items-center gap-1.5 rounded-full border border-line-strong bg-paper/60 px-3.5 text-sm font-medium transition-colors hover:border-signal sm:inline-flex"
            aria-label={`City: ${city ?? 'All cities'}. Change city`}
          >
            <PinIcon size={16} className="text-ink-soft" />
            {city ?? 'All cities'}
            <ChevronDownIcon size={15} className="text-muted" />
          </button>

          <Link to="/events" aria-label="Search events" className={iconButton}>
            <SearchIcon size={20} />
          </Link>

          {user && (
            <Link to="/events?saved=1" aria-label={`Saved events (${saved.ids.length})`} className={iconButton}>
              <HeartIcon size={20} />
              {saved.ids.length > 0 && (
                <span className="tabular absolute right-1 top-1 inline-flex min-w-4 items-center justify-center rounded-full bg-signal px-1 text-[10px] font-bold leading-4 text-white">
                  {saved.ids.length}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <AccountMenu name={user.name} email={user.email} admin={user.role === 'ADMIN'} onLogout={logout} />
          ) : (
            <div className="ml-1 hidden items-center gap-1.5 sm:flex">
              <Link to="/login" className="inline-flex min-h-10 items-center rounded-full px-4 text-[15px] font-semibold hover:bg-raised">
                Log in
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-10 items-center rounded-full bg-signal px-4 text-[15px] font-semibold text-white transition hover:bg-signal-hover"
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
        <div id="mobile-menu" className="animate-fade border-t border-line bg-canvas px-4 pb-5 pt-2 lg:hidden">
          <nav aria-label="Mobile" className="grid grid-cols-2 gap-x-4">
            {NAV.map((n) => (
              <Link
                key={n.label}
                to={to(n.category)}
                className={`flex min-h-12 items-center border-b border-line text-base ${isActive(n.category) ? 'text-signal' : ''}`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={openPicker}
            className="mt-3 flex min-h-11 w-full items-center gap-2 rounded-md border border-line-strong px-3 text-[15px] sm:hidden"
          >
            <PinIcon size={16} className="text-signal" />
            {city ?? 'All cities'}
            <span className="ml-auto text-sm text-muted">Change</span>
          </button>
          {!user && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:hidden">
              <Link to="/login" className="inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong font-semibold">
                Log in
              </Link>
              <Link to="/register" className="inline-flex min-h-11 items-center justify-center rounded-full bg-signal font-semibold text-white">
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

/** Avatar button with the account links: bookings, saved, admin and log out. */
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

  const item = 'flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-[15px] text-ink-soft hover:bg-raised hover:text-ink';

  return (
    <div ref={ref} className="relative ml-1">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu for ${name}`}
        className="inline-flex size-10 items-center justify-center rounded-full border-2 border-line-strong bg-raised text-sm font-bold text-ink transition hover:border-signal"
      >
        {initials}
      </button>
      {open && (
        <div role="menu" className="animate-fade absolute right-0 top-12 w-64 rounded-lg border border-line-strong bg-paper p-1.5 shadow-pop">
          <div className="border-b border-line px-3 pb-2.5 pt-1.5">
            <p className="font-semibold">{name}</p>
            <p className="truncate text-sm text-muted">{email}</p>
          </div>
          <div className="pt-1.5">
            <Link role="menuitem" to="/bookings" className={item}>
              <TicketIcon size={17} />
              My bookings
            </Link>
            <Link role="menuitem" to="/events?saved=1" className={item}>
              <HeartIcon size={17} />
              Saved events
            </Link>
            {admin && (
              <Link role="menuitem" to="/admin" className={item}>
                <EditIcon size={17} />
                Manage events
              </Link>
            )}
            <button role="menuitem" type="button" onClick={onLogout} className={item}>
              <LogoutIcon size={17} />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
