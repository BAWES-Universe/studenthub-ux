import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from './Button';

export interface DialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  closeLabel?: string;
  footer?: ReactNode;
}

export function Dialog({ open, title, children, onClose, closeLabel = 'Close', footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  return (
    <dialog ref={ref} className="sh-dialog" aria-labelledby={titleId} onClose={onClose}>
      <div className="sh-dialog-body">
        <h2 id={titleId} style={{ margin: 0, fontSize: 'var(--sh-font-size-lg)' }}>
          {title}
        </h2>
        <div>{children}</div>
        <div className="sh-dialog-actions">
          {footer}
          <Button variant="secondary" onClick={onClose}>
            {closeLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

export interface SheetProps extends DialogProps {
  sideLabel?: string;
}

export function Sheet({ open, title, children, onClose, closeLabel = 'Close', footer }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  return (
    <dialog ref={ref} className="sh-sheet" aria-labelledby={titleId} onClose={onClose}>
      <div className="sh-sheet-body">
        <h2 id={titleId} style={{ margin: 0, fontSize: 'var(--sh-font-size-lg)' }}>
          {title}
        </h2>
        <div>{children}</div>
        <div className="sh-dialog-actions">
          {footer}
          <Button variant="secondary" onClick={onClose}>
            {closeLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
