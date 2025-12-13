import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline';
type ButtonSize = 'md' | 'sm';

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
}

const baseClasses =
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50 disabled:cursor-not-allowed';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-transparent text-white border-2 border-white hover:bg-white hover:text-slate-900 hover:shadow-[0_0_20px_rgba(255,255,255,0.3)] focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900',
  secondary:
    'bg-white/10 text-white border border-white/20 hover:bg-white/20 hover:border-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
  ghost:
    'bg-transparent text-white/70 hover:text-white hover:bg-white/10 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
  outline:
    'bg-transparent text-brand-mint border-2 border-brand-mint hover:bg-brand-mint hover:text-slate-900 hover:shadow-[0_0_20px_rgba(110,231,183,0.3)] focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
};

const sizeClasses: Record<ButtonSize, string> = {
  md: 'px-5 py-2.5 text-sm',
  sm: 'px-3 py-1.5 text-xs',
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  icon,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
