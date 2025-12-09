import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost'| 'outline';
type ButtonSize = 'md' | 'sm';

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
}

const baseClasses =
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint disabled:opacity-50 disabled:cursor-not-allowed';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-mint text-slate-900 hover:bg-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900',
  secondary:
    'bg-slate-800 text-white hover:bg-slate-700 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
  ghost:
    'bg-transparent text-white hover:bg-white/10 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
  outline:
    'bg-transparent text-white border-2 border-brand-mint hover:bg-emerald-300 hover:text-slate-900 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
};

const sizeClasses: Record<ButtonSize, string> = {
  md: 'px-4 py-2 text-sm',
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
