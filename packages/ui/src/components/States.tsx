import type { ReactNode } from 'react';
import { Button } from './Button';

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="sh-state" role="status">
      <strong>{title}</strong>
      {description ? <p style={{ margin: 0 }}>{description}</p> : null}
      {action}
    </div>
  );
}

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="sh-state" role="status" aria-live="polite" aria-busy="true">
      <span className="sh-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({
  title,
  description,
  retryLabel = 'Try again',
  onRetry,
}: {
  title: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="sh-state" role="alert">
      <strong>{title}</strong>
      {description ? <p style={{ margin: 0 }}>{description}</p> : null}
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
