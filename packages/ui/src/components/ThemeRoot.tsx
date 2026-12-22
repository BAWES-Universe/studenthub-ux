import type { HTMLAttributes, ReactNode } from 'react';
import type { Direction, Locale, ThemeName } from '@studenthub-ux/tokens';
import { localeDirection } from '@studenthub-ux/tokens';
import { cx } from '../cx';

export interface ThemeRootProps extends HTMLAttributes<HTMLDivElement> {
  theme?: ThemeName;
  locale?: Locale;
  dir?: Direction;
  children: ReactNode;
}

export function ThemeRoot({
  theme = 'light',
  locale = 'en',
  dir,
  className,
  children,
  ...rest
}: ThemeRootProps) {
  return (
    <div
      className={cx('sh-root', className)}
      data-theme={theme}
      lang={locale}
      dir={dir ?? localeDirection(locale)}
      {...rest}
    >
      {children}
    </div>
  );
}
