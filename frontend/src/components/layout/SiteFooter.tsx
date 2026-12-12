import { Link } from 'react-router';
import { useCity } from '../../city/CityContext';
import { CITIES } from '../../lib/cities';
import { CATEGORIES } from '../../lib/labels';
import { Brand } from './Brand';

/** Compact footer. Every link opens a real page or filter in the app. */
export function SiteFooter() {
  const { setCity } = useCity();
  const linkClass = 'text-sm text-muted transition-colors duration-150 hover:text-ink';
  return (
    <footer className="mt-20 border-t border-line bg-raised">
      <div className="mx-auto grid max-w-[1280px] gap-x-8 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-12 lg:px-12">
        <div className="md:col-span-4">
          <Brand />
          <p className="mt-3 max-w-[30ch] text-sm text-muted">Tickets for gigs, comedy, festivals and workshops in cities across India.</p>
        </div>

        <FooterCol title="Explore" className="md:col-span-3">
          {CATEGORIES.slice(0, 5).map((c) => (
            <Link key={c.value} to={`/events?category=${c.value}`} className={linkClass}>
              {c.label}
            </Link>
          ))}
        </FooterCol>

        <FooterCol title="Your account" className="md:col-span-2">
          <Link to="/bookings" className={linkClass}>My bookings</Link>
          <Link to="/events?saved=1" className={linkClass}>Saved events</Link>
          <Link to="/register" className={linkClass}>Create an account</Link>
        </FooterCol>

        <FooterCol title="Cities" className="md:col-span-3">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {CITIES.slice(0, 8).map((c) => (
              <Link key={c.name} to="/events" onClick={() => setCity(c.name)} className={linkClass}>
                {c.name}
              </Link>
            ))}
          </div>
        </FooterCol>
      </div>
      <div className="mx-auto flex max-w-[1280px] flex-col gap-1 border-t border-line px-4 py-5 text-[13px] text-muted sm:flex-row sm:justify-between sm:px-6 lg:px-12">
        <p>© {new Date().getFullYear()} Eventora</p>
        <p>Photography from Unsplash</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, className = '', children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <h2 className="mb-3 text-[13px] font-semibold text-ink">{title}</h2>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  );
}
