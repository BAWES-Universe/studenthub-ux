import { type ReactNode as Node, type ComponentProps, useId, useLayoutEffect, useRef } from 'react';
import { useHub, named } from './hub';
import type { Candidate } from '../../data/mockData';
const icons: Record<string, string> = {
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  'arrow-right': 'M4 12h16m-7-7 7 7-7 7',
  'arrow-left': 'M20 12H4m7-7-7 7 7 7',
  'arrow-up-right': 'M5 19 19 5M6 5h13v13',
  'chevron-right': 'm9 5 7 7-7 7',
  'chevron-left': 'm15 5-7 7 7 7',
  'chevron-down': 'm5 9 7 7 7-7',
  'chevrons-up-down': 'm7 9 5-5 5 5m-10 6 5 5 5-5',
  check: 'm4 12 5 5L20 6',
  x: 'M5 5l14 14M19 5 5 19',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  'circle-check': 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7.5 12l3 3 6-6',
  'triangle-alert': 'm12 3 10 17H2ZM12 9v4m0 3v.4',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.5',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v1m0 18v1M2 12h1m18 0h1M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  moon: 'M20.7 14A9 9 0 1 1 10 3.3 8 8 0 0 0 20.7 14Z',
  sparkles: 'M11 3q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9ZM19 2v5m-2.5-2.5h5',
  'map-pin': 'M19 10q0 5-7 12Q5 15 5 10a7 7 0 1 1 14 0Zm-4.5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  'calendar-days':
    'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M8 15h.2m3.8 0h.2m3.8 0h.2',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2',
  users: 'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20q0-5 7-5t7 5m1-16q6 3 0 8m1 3q4 1 4 5',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-6 8-6t8 6',
  'user-check': 'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21q0-6 7-6t7 6m0-11 2 2 4-5',
  'file-check': 'M5 2h9l5 5v15H5Zm9 0v6h5M8 14l3 3 5-6',
  'clipboard-check': 'M8 5H4v17h16V5h-4m-8-3h8v5H8zM8 14l3 3 5-6',
  'receipt-text': 'M5 2l3 2 4-2 4 2 3-2v20l-3-2-4 2-4-2-3 2zM9 9h6m-6 4h6m-6 4h4',
  'file-spreadsheet': 'M5 2h9l5 5v15H5Zm9 0v6h5M5 11h14m-14 5h14m-7-5v11',
  calculator: 'M5 2h14v20H5ZM8 6h8v3H8Zm1 7h.1m3 0h.1m3 0h.1M9 17h.1m3 0h.1m3 0h.1',
  'sliders-horizontal':
    'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m5 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  'list-filter': 'M3 6h18M6 12h12m-9 6h6',
  'columns-2': 'M3 4h18v16H3Zm9 0v16',
  panel: 'M2 4h20v16H2ZM15 4v16',
  bookmark: 'M6 3h12v18l-6-4-6 4Z',
  'bookmark-check': 'M6 3h12v18l-6-4-6 4Zm3 7 2 2 4-5',
  'briefcase-business': 'M3 7h18v14H3ZM8 7V3h8v4M3 12q9 4 18 0m-9 1v3',
  wallet: 'M21 8H5a2 2 0 0 1 0-4h13v4M3 6v13q0 2 2 2h16Zm0 4h-5v5h5',
  banknote: 'M2 5h20v14H2Zm13 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M6 12h.2m11.6 0h.2',
  phone: 'M5 3h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 3-4 2Q5 18 3 7q-1-4 2-4Z',
  eye: 'M2 12Q12-2 22 12 12 26 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  download: 'M12 3v13m-5-5 5 5 5-5M4 15v6h16v-6',
  upload: 'M12 16V3M7 8l5-5 5 5M4 15v6h16v-6',
  'pen-line': 'M4 20l1-5L17 3l4 4L9 19Zm11-15 4 4m-6 12h8',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2 6-6 2 2-6Z',
  home: 'M3 10l9-7 9 7v11h-6v-7H9v7H3Z',
  mail: 'M2 5h20v14H2ZM3 6l9 7 9-7',
  building: 'M4 21V3h11v18m0-12h5v12M2 21h20M8 7h3m-3 4h3m-3 4h3',
  link: 'm9 15 6-6m-4-2 2-2a4.3 4.3 0 0 1 6 6l-2 2m-4 4-2 2a4.3 4.3 0 1 1-6-6l2-2',
  lock: 'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
  shield: 'm12 2 9 4q0 12-9 16Q3 18 3 6Zm-4 9 3 3 5-6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  more: 'M4 12h1m6.5 0h1m6.5 0h1',
  star: 'm12 2 3 7 7 .5-5 5 1 7-6-3-6 3 1-7-5-5L9 9Z',
  coffee: 'M3 9h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 1 1 0 6h-2M6 3v2m4-2v2m4-2v2',
  refresh: 'M3 11a9 9 0 1 1 2 7M3 5v6h6',
  bell: 'M4 18h16l-2-4V9a6 6 0 1 0-12 0v5Zm6 3h4',
  list: 'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
  message: 'M3 4h18v14H9l-6 4Zm5 6h8m-8 4h5',
  layers: 'm2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5',
};
export function I({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg
      className={'sg-ico sg-i-' + name}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      aria-hidden="true"
    >
      <path d={icons[name] || icons.info} />
    </svg>
  );
}
export function Btn({
  kind = 'main',
  small,
  icon,
  type = 'button',
  className = '',
  children,
  ...p
}: ComponentProps<'button'> & {
  kind?: 'main' | 'line' | 'quiet' | 'bad' | 'ok';
  small?: boolean;
  icon?: string;
}) {
  return (
    <button
      type={type}
      className={'sg-btn ' + kind + (small ? ' mini' : '') + (!children ? ' icon-btn ' : ' ') + className}
      {...p}
    >
      {icon && <I name={icon} size={small ? 16 : 18} />}
      {children}
    </button>
  );
}
export function Avatar({ candidate, size = 40 }: { candidate: Candidate; size?: number }) {
  const { ar } = useHub();
  return (
    <span
      className={'sg-face paint' + (parseInt(candidate.id.slice(-2)) % 6)}
      style={{ width: size, height: size, fontSize: size * 0.35 }}
      aria-hidden="true"
    >
      {named(candidate, ar)
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join(ar ? ' ' : '')}
    </span>
  );
}
interface C {
  children?: Node;
}
type Tone = 'green' | 'red' | 'amber' | 'blue' | 'gray';
export function Chip({ children, tone = 'gray' }: C & { tone?: Tone }) {
  return <span className={'sg-chip ' + tone}>{children}</span>;
}
export function Note({ children, tone = 'blue' }: C & { tone?: Tone }) {
  return (
    <div role={tone === 'red' ? 'alert' : 'status'} className={'sg-note ' + tone}>
      <I name={tone === 'green' ? 'circle-check' : tone === 'red' ? 'triangle-alert' : 'info'} />
      <div>{children}</div>
    </div>
  );
}
export function KeyValue({ label, value }: { label: Node; value: Node }) {
  return (
    <div className="between sg-kv">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
export function Field({ label, children }: C & { label: Node }) {
  return (
    <label className="sg-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Card({
  title,
  actions,
  className = '',
  children,
}: C & { title?: Node; actions?: Node; className?: string }) {
  return (
    <section className={'sg-card ' + className}>
      {(title || actions) && (
        <div className="between sg-title">
          <h2>{title}</h2>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
export function Page({
  title,
  eyebrow,
  hint,
  actions,
  children,
}: C & { title: Node; eyebrow?: Node; hint?: Node; actions?: Node }) {
  return (
    <div className="sg-page stack">
      <div className="between page-top">
        <div>
          {eyebrow && <div className="kicker">{eyebrow}</div>}
          <h1>{title}</h1>
          {hint && <p className="hint">{hint}</p>}
        </div>
        {actions && <div className="row">{actions}</div>}
      </div>
      {children}
    </div>
  );
}
export function Modal({
  title,
  close,
  footer,
  children,
}: C & { title: Node; close: () => void; footer?: Node }) {
  const id = useId(),
    ref = useRef<HTMLDialogElement>(null),
    { t } = useHub();
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    d.querySelector<HTMLElement>('[data-first]')?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="sg-modal"
      aria-labelledby={id}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sg-sheet">
        <header className="row">
          <h2 id={id}>{title}</h2>
          <Btn icon="x" kind="quiet" aria-label={t('Close', 'إغلاق')} onClick={close} />
        </header>
        <div className="sg-body stack">{children}</div>
        {footer && <footer className="row">{footer}</footer>}
      </div>
    </dialog>
  );
}
