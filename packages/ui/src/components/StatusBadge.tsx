import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: ReactNode;
}

export function StatusBadge({ tone = 'neutral', className, children, ...rest }: StatusBadgeProps) {
  return (
    <span className={cx('sh-badge', className)} data-tone={tone} {...rest}>
      {children}
    </span>
  );
}
