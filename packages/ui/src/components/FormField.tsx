import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';
import { cx } from '../cx';

export interface FormFieldProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactElement<{ id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean; required?: boolean }>;
}

export function FormField({ label, hint, error, required, className, children }: FormFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  const control = isValidElement(children)
    ? cloneElement(children, {
        id,
        required,
        'aria-invalid': Boolean(error) || undefined,
        'aria-describedby': describedBy,
      })
    : children;

  return (
    <div className={cx('sh-field', className)}>
      <label htmlFor={id}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {control}
      {hint ? (
        <p id={hintId} className="sh-field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="sh-field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FieldStack({ children }: { children: ReactNode }) {
  return <div style={{ display: 'grid', gap: 'var(--sh-space-4)' }}>{children}</div>;
}
