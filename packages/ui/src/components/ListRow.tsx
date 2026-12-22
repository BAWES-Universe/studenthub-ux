import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx';

export interface ListRowProps extends Omit<HTMLAttributes<HTMLLIElement>, 'title'> {
  title: ReactNode;
  meta?: ReactNode;
  trailing?: ReactNode;
}

export function List({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cx('sh-list', className)}>{children}</ul>;
}

export function ListRow({ title, meta, trailing, className, ...rest }: ListRowProps) {
  return (
    <li className={cx('sh-list-row', className)} {...rest}>
      <div>
        <div>{title}</div>
        {meta ? <div className="sh-field-hint">{meta}</div> : null}
      </div>
      {trailing ? <div>{trailing}</div> : null}
    </li>
  );
}

export interface TableRowProps {
  cells: ReactNode[];
}

export function Table({ headers, children }: { headers: string[]; children: ReactNode }) {
  return (
    <table className="sh-table">
      <thead>
        <tr>
          {headers.map((header) => (
            <th key={header} scope="col">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

export function TableRow({ cells }: TableRowProps) {
  return (
    <tr>
      {cells.map((cell, index) => (
        <td key={index}>{cell}</td>
      ))}
    </tr>
  );
}
