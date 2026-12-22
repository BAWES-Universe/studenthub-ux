import { useId, useState, type ReactNode } from 'react';

export interface TabItem {
  id: string;
  label: string;
  panel: ReactNode;
}

export function Tabs({ items, defaultId }: { items: TabItem[]; defaultId?: string }) {
  const [active, setActive] = useState(defaultId ?? items[0]?.id);
  const baseId = useId();
  const current = items.find((item) => item.id === active) ?? items[0];

  return (
    <div>
      <div className="sh-tabs" role="tablist">
        {items.map((item) => {
          const selected = item.id === current?.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${baseId}-${item.id}`}
              className="sh-tab"
              aria-selected={selected}
              aria-controls={`${baseId}-${item.id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {current ? (
        <div
          role="tabpanel"
          id={`${baseId}-${current.id}-panel`}
          aria-labelledby={`${baseId}-${current.id}`}
          style={{ paddingBlockStart: 'var(--sh-space-4)' }}
        >
          {current.panel}
        </div>
      ) : null}
    </div>
  );
}

export interface NavItem {
  href: string;
  label: string;
  current?: boolean;
}

export function Nav({ items, label }: { items: NavItem[]; label: string }) {
  return (
    <nav className="sh-nav" aria-label={label}>
      {items.map((item) => (
        <a key={item.href} href={item.href} aria-current={item.current ? 'page' : undefined}>
          {item.label}
        </a>
      ))}
    </nav>
  );
}
