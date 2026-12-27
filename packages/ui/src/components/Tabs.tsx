import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface TabItem {
  id: string;
  label: string;
  panel: ReactNode;
}

function listDirection(list: HTMLElement): 'ltr' | 'rtl' {
  const host = list.closest('[dir]');
  const dir = host?.getAttribute('dir') || getComputedStyle(list).direction;
  return dir === 'rtl' ? 'rtl' : 'ltr';
}

export function Tabs({ items, defaultId }: { items: TabItem[]; defaultId?: string }) {
  const [active, setActive] = useState(defaultId ?? items[0]?.id);
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = items.find((item) => item.id === active) ?? items[0];

  function selectIndex(index: number) {
    const item = items[index];
    if (!item) return;
    setActive(item.id);
    tabRefs.current[index]?.focus();
  }

  function onTabListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (items.length === 0) return;
    const currentIndex = Math.max(
      0,
      items.findIndex((item) => item.id === current?.id),
    );
    const rtl = listDirection(event.currentTarget) === 'rtl';
    let next = currentIndex;
    if (event.key === 'ArrowRight') next = rtl ? currentIndex - 1 : currentIndex + 1;
    else if (event.key === 'ArrowLeft') next = rtl ? currentIndex + 1 : currentIndex - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    else return;
    event.preventDefault();
    selectIndex((next + items.length) % items.length);
  }

  return (
    <div>
      <div className="sh-tabs" role="tablist" onKeyDown={onTabListKeyDown}>
        {items.map((item, index) => {
          const selected = item.id === current?.id;
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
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
