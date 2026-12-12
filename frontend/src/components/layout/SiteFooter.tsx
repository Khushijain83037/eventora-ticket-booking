import { Link } from 'react-router';
import { useCity } from '../../city/CityContext';
import { CITIES } from '../../lib/cities';
import { CATEGORIES } from '../../lib/labels';
import { Brand } from './Brand';

/** Site footer: what Eventora is, quick ways in, and cities. Every link goes somewhere real in the app. */
export function SiteFooter() {
  const { setCity } = useCity();
  return (
    <footer className="mt-16 border-t border-line bg-paper/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Brand />
          <p className="mt-3 max-w-xs text-[15px] text-muted">
            Concerts, conferences, sport and theatre across India. Find it, book it, show up.
          </p>
        </div>

        <FooterCol title="Explore">
          <FooterLink to="/events">All events</FooterLink>
          {CATEGORIES.map((c) => (
            <FooterLink key={c.value} to={`/events?category=${c.value}`}>
              {c.label}
            </FooterLink>
          ))}
        </FooterCol>

        <FooterCol title="Your account">
          <FooterLink to="/bookings">My bookings</FooterLink>
          <FooterLink to="/login">Log in</FooterLink>
          <FooterLink to="/register">Create an account</FooterLink>
        </FooterCol>

        <FooterCol title="Top cities">
          <div className="grid grid-cols-2 gap-x-4">
            {CITIES.slice(0, 8).map((c) => (
              <Link key={c.name} to="/events" onClick={() => setCity(c.name)} className="block py-1 text-[15px] text-muted transition-colors hover:text-ink">
                {c.name}
              </Link>
            ))}
          </div>
        </FooterCol>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-5 text-sm text-subtle sm:px-6">
          © {new Date().getFullYear()} Eventora. Photos from Unsplash.
        </p>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold text-ink">{title}</h2>
      <div>{children}</div>
    </div>
  );
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link to={to} className="block py-1 text-[15px] text-muted transition-colors hover:text-ink">
      {children}
    </Link>
  );
}
