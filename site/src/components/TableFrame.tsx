import type { ReactNode } from 'react';
import './frames.css';

export interface Column<Row> {
  head: string;
  /** A CSS width for the column; the one without takes the rest. */
  width?: string;
  /** Machine names (versions, digests, hosts, tools, addresses) stand in the code face. */
  mono?: boolean;
  /** Sentences to be read stand a step larger than the short facts beside them. */
  text?: boolean;
  /** The cell. A string is cut to one line and gets itself as its title; nothing at all is drawn as "-". */
  cell: (row: Row) => ReactNode;
}
interface Props<Row> {
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  /** Cells run onto more lines, for sentences that stand nowhere else. Under 760 each row is a block: the first cell its name, the others under their heads. */
  wrap?: boolean;
}

/**
 * The frame for tables, everywhere: full width, one hairline round it, the head in sight while the page scrolls, rows of one line.
 * Under 760 one of short cells scrolls sideways inside its own frame (`data-scrolls`). Tables stand one under another, never side by side.
 */
export function TableFrame<Row>({ label, columns, rows, rowKey, wrap }: Props<Row>) {
  return (
    <div className={'tf' + (wrap ? ' tf-wrap' : '')} data-scrolls>
      <table aria-label={label}>
        <colgroup>{columns.map((c) => <col key={c.head} style={c.width ? { width: c.width } : undefined} />)}</colgroup>
        <thead><tr>{columns.map((c) => <th key={c.head} scope="col">{c.head}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((c) => { const v = c.cell(row), empty = v === undefined || v === null || v === '' || v === false; return <td key={c.head} className={c.mono ? 't-mono' : c.text ? 'tf-say' : undefined} data-head={c.head.trim() || undefined} data-none={empty || undefined} title={typeof v === 'string' && !wrap ? v : undefined}>{empty ? '-' : v}</td>; })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
