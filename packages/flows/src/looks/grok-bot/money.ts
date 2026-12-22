/** KWD helpers. Amounts stay 3-decimal strings so fils never round away. */

export function fils(kwd: string): number {
  const n = Number(kwd);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 1000);
}

export function kwdFromFils(n: number): string {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(Math.round(n));
  const whole = Math.floor(abs / 1000);
  const frac = String(abs % 1000).padStart(3, '0');
  return `${sign}${whole}.${frac}`;
}

export function addKwd(a: string, b: string): string {
  return kwdFromFils(fils(a) + fils(b));
}

export function mulKwd(rate: string, qty: number): string {
  return kwdFromFils(Math.round(fils(rate) * qty));
}

export function formatKwd(amount: string, lang: 'en' | 'ar' = 'en'): string {
  const normalized = kwdFromFils(fils(amount));
  return lang === 'ar' ? `${normalized} د.ك` : `${normalized} KWD`;
}

export function formatRate(amount: string, unit: 'hour' | 'project' | 'month', lang: 'en' | 'ar'): string {
  const unitEn = unit === 'hour' ? 'hour' : unit === 'project' ? 'project' : 'month';
  const unitAr = unit === 'hour' ? 'ساعة' : unit === 'project' ? 'مشروع' : 'شهر';
  return lang === 'ar' ? `${formatKwd(amount, 'ar')} / ${unitAr}` : `${formatKwd(amount, 'en')} / ${unitEn}`;
}
