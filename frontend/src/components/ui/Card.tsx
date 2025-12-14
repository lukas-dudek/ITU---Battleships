import type { PropsWithChildren, ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

interface CardProps extends PropsWithChildren {
  title?: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function Card({
  title,
  description,
  actions,
  className,
  children,
}: CardProps) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm',
        className,
      )}
    >
      {(title || description || actions) && (
        <header className="mb-4 flex flex-wrap items-center gap-3">
          <div className="flex-1">
            {title && (
              <h2 className="text-lg font-semibold tracking-tight text-white">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-sm text-slate-300">{description}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="flex-1 min-h-0 flex flex-col">{children}</div>
    </section>
  );
}
