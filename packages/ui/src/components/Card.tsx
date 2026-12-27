import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  title?: string;
  children: ReactNode;
}

export function Card({ title, className, children, ...rest }: CardProps) {
  return (
    <article className={cx('sh-card', className)} {...rest}>
      {title ? <h3>{title}</h3> : null}
      {children}
    </article>
  );
}
