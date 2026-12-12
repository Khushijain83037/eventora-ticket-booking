import { Link } from 'react-router';
import { useCity } from '../../city/CityContext';
import { CITIES } from '../../lib/cities';
import { CATEGORIES } from '../../lib/labels';
import { Brand } from './Brand';

/** Site footer. Every link opens a real page or filter in the app. */
export function SiteFooter() {
  const { setCity } = useCity();
  const linkClass = 'block py-1 text-sm text-muted transition-colors hover:text-ink';
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Brand />
          <p className="mt-3 max-w-xs text-sm text-muted">
            Concerts, comedy, festivals, workshops and more across India. Find it, book it, show up.
          </p>
        </div>

        <FooterCol title="Explore">
          {CATEGORIES.slice(0, 6).map((c) => (
            <Link key={c.value} to={`/events?category=${c.value}`} className={linkClass}>
              {c.label}
            </Link>
          ))}
        </FooterCol>

        <FooterCol title="Quick links">
          <Link to="/events" className={linkClass}>All events</Link>
          <Link to="/bookings" className={linkClass}>My bookings</Link>
          <Link to="/events?saved=1" className={linkClass}>Saved events</Link>
          <Link to="/register" className={linkClass}>Create an account</Link>
        </FooterCol>

        <FooterCol title="Top cities">
          {CITIES.slice(0, 6).map((c) => (
            <Link key={c.name} to="/events" onClick={() => setCity(c.name)} className={linkClass}>
              {c.name}
            </Link>
          ))}
        </FooterCol>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 text-sm text-subtle sm:flex-row sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Eventora. All rights reserved.</p>
          <p>Photos from Unsplash</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 text-[15px] font-bold text-ink">{title}</h2>
      {children}
    </div>
  );
}
