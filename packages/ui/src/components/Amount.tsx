import { formatKwd } from '@studenthub-ux/tokens';

export function Amount({ value, suffix }: { value: string | number; suffix?: string }) {
  return (
    <span className="sh-amount">
      {formatKwd(value)}
      {suffix ? ` ${suffix}` : null}
    </span>
  );
}
