import type { ReactNode } from 'react';
import { candidateById, companyById, storeById } from '../../data/mockData';
import { t } from './i18n';
import { formatKwd } from './money';
import type { Lang, Touchpoint } from './types';

export function MockBar({ lang }: { lang: Lang }) {
  return <span className="gb-mock">{t(lang, 'mock')}</span>;
}

export function Touch({ lang, kind }: { lang: Lang; kind: Touchpoint }) {
  const label =
    kind === 'Standalone Web'
      ? t(lang, 'standalone')
      : kind === 'CoWebsite'
        ? t(lang, 'cowebsite')
        : kind === 'Reply Card / Brick Artifact'
          ? t(lang, 'replyCard')
          : t(lang, 'agentOnly');
  return <span className="gb-touch">{label}</span>;
}

export function Money({ amount, lang }: { amount: string; lang: Lang }) {
  return <span className="gb-money">{formatKwd(amount, lang)}</span>;
}

export function nameOf(id: string, lang: Lang) {
  const c = candidateById(id);
  if (!c) return id;
  return lang === 'ar' ? c.nameAr : c.nameEn;
}

export function companyName(id: string, lang: Lang) {
  const c = companyById(id);
  if (!c) return id;
  return lang === 'ar' ? c.nameAr : c.nameEn;
}

export function storeName(id: string, lang: Lang) {
  const s = storeById(id);
  if (!s) return id;
  return lang === 'ar' ? s.nameAr : s.nameEn;
}

export function Banner({
  tone,
  children,
}: {
  tone: 'ok' | 'bad' | 'warn';
  children: ReactNode;
}) {
  return <div className={`gb-banner ${tone}`}>{children}</div>;
}

export function PageHead({
  lang,
  title,
  touch,
  extra,
}: {
  lang: Lang;
  title: string;
  touch: Touchpoint;
  extra?: ReactNode;
}) {
  return (
    <div className="gb-row" style={{ justifyContent: 'space-between' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 22 }}>{title}</h1>
        <div className="gb-row" style={{ marginTop: 6 }}>
          <MockBar lang={lang} />
          <Touch lang={lang} kind={touch} />
        </div>
      </div>
      {extra}
    </div>
  );
}
