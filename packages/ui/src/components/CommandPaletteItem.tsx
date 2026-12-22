import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx';

export interface CommandPaletteItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: ReactNode;
  hint?: ReactNode;
  shortcut?: string;
  selected?: boolean;
}

export function CommandPaletteItem({
  label,
  hint,
  shortcut,
  selected = false,
  className,
  ...rest
}: CommandPaletteItemProps) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      className={cx('sh-command-item', className)}
      {...rest}
    >
      <span>
        <span>{label}</span>
        {hint ? <span className="sh-field-hint"> {hint}</span> : null}
      </span>
      {shortcut ? <kbd className="sh-latin-digits">{shortcut}</kbd> : null}
    </button>
  );
}
