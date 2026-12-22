/** Look-neutral StudentHub tokens. CSS custom properties live in tokens.css. */

export const tokenPrefix = '--sh';

export const viewports = {
  phone: 390,
  cowebsiteMin: 420,
  cowebsiteMax: 600,
  desktop: 1280,
} as const;

export const fontStacks = {
  latin: 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  arabic:
    '"Noto Sans Arabic", "Noto Naskh Arabic", "Segoe UI", Tahoma, "Geeza Pro", "Arial", sans-serif',
  mixed:
    'system-ui, "Segoe UI", "Noto Sans Arabic", "Noto Naskh Arabic", Tahoma, "Geeza Pro", Arial, sans-serif',
  mono: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
} as const;

export const space = {
  0: '0',
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
} as const;

export const radius = {
  none: '0',
  sm: '0.25rem',
  md: '0.5rem',
  lg: '0.75rem',
  pill: '999px',
} as const;

export type ThemeName = 'light' | 'dark';
export type Direction = 'ltr' | 'rtl';
export type Locale = 'en' | 'ar';

export const localeDirection = (locale: Locale): Direction => (locale === 'ar' ? 'rtl' : 'ltr');

/** Format a KWD amount with Latin digits and 3 decimals, even in Arabic UI. */
export function formatKwd(amount: string | number): string {
  const n = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(n)) return `${amount} KWD`;
  return `${n.toFixed(3)} KWD`;
}
