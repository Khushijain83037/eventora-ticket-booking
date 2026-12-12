import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Spinner } from '../icons';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

const base =
  'inline-flex items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition duration-150 ' +
  'active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0 ' +
  'aria-busy:cursor-progress aria-busy:opacity-80';

const variants: Record<Variant, string> = {
  primary: 'bg-signal text-white shadow-button hover:bg-signal-hover disabled:hover:bg-signal',
  secondary: 'bg-paper text-ink border border-line-strong shadow-card hover:border-ink/40 disabled:hover:border-line-strong',
  ghost: 'text-ink hover:bg-raised',
  danger: 'bg-paper text-danger border border-danger/35 hover:bg-danger-soft',
};

const sizes: Record<Size, string> = {
  md: 'min-h-11 px-4 text-[15px]',
  sm: 'min-h-9 px-3.5 text-sm',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Shows a spinner, keeps the label for screen readers and blocks repeat clicks. */
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  className = '',
  disabled,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={size === 'sm' ? 14 : 16} /> : icon}
      {children}
    </button>
  );
}
