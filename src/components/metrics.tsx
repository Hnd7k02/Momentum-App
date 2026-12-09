import type { ReactNode } from 'react';
import { Sheet } from './index';
import './metrics.css';

/**
 * The sheet a figure opens to explain itself.
 *
 * Built on the one sheet primitive the app has — focus capture, Escape, the
 * scrolling body. The header restates the value so the number is in view
 * while its explanation is read; the children are that explanation.
 *
 * It computes nothing: the number arrives already derived and is printed.
 * The tiles and the board it once belonged to went with the Gym hub (WP4
 * block 1b).
 */
export function MetricDetailSheet({
  open,
  title,
  value,
  scale,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  value: ReactNode;
  scale?: string;
  onClose(): void;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <div className="metric-sheet__figure">
        {/* One run of text: the value is never split into two facts. */}
        <span className="metric-tile__value">
          <span className="metric-tile__number">{value}</span>
          {scale ? <span className="metric-tile__scale"> {scale}</span> : null}
        </span>
      </div>
      <div className="metric-sheet__body">{children}</div>
    </Sheet>
  );
}
