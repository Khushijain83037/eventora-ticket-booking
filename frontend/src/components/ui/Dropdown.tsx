import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

interface DropdownProps {
  /** Renders the trigger; spread `props` onto a <button>. */
  trigger: (props: { onClick: () => void; 'aria-expanded': boolean; 'aria-haspopup': 'menu' }) => ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
  className?: string;
}

/** A menu that closes on outside click, Escape or navigation. */
export function Dropdown({ trigger, children, align = 'right', className = 'w-60' }: DropdownProps) {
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

  return (
    <div ref={ref} className="relative">
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-expanded': open, 'aria-haspopup': 'menu' })}
      {open && (
        <div
          role="menu"
          className={`animate-pop absolute top-full z-40 mt-2 rounded-lg border border-line bg-paper p-1.5 shadow-pop ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${className}`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

const item =
  'flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm text-ink-soft transition-colors duration-150 hover:bg-raised hover:text-ink';

export function DropdownLink({ to, icon, children }: { to: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <Link role="menuitem" to={to} className={item}>
      {icon}
      {children}
    </Link>
  );
}

export function DropdownButton({ onClick, icon, children }: { onClick: () => void; icon?: ReactNode; children: ReactNode }) {
  return (
    <button role="menuitem" type="button" onClick={onClick} className={item}>
      {icon}
      {children}
    </button>
  );
}
