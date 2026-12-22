import { Button, Sheet } from '../../components';
import { useT } from '../../i18n/I18nProvider';

/**
 * What can be done with a row, for whoever does not drag or swipe
 * (WP4 block 4, contract §13): a tap on the row's handle opens this — and
 * so does a key or a screen reader's activation of it — with moving up,
 * moving down and taking away as buttons, and in a workout with swapping.
 * The contract draws no arrows in the row; the second way is one tap from
 * it.
 */
export function RowMenuSheet({
  open,
  title,
  first,
  last,
  onClose,
  onUp,
  onDown,
  onSwap,
  onRemove,
}: {
  open: boolean;
  /** The exercise the row stands for. */
  title: string;
  /** The row is the first: it cannot move up. */
  first: boolean;
  /** The row is the last: it cannot move down. */
  last: boolean;
  onClose(): void;
  onUp(): void;
  onDown(): void;
  /** Another exercise in the row's place. Absent: not offered. */
  onSwap?(): void;
  onRemove(): void;
}) {
  const t = useT();
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <div className="row-menu">
        {first ? null : (
          <Button variant="secondary" block onClick={onUp}>
            {t('rowMenu.up')}
          </Button>
        )}
        {last ? null : (
          <Button variant="secondary" block onClick={onDown}>
            {t('rowMenu.down')}
          </Button>
        )}
        {onSwap ? (
          <Button variant="secondary" block onClick={onSwap}>
            {t('rowMenu.swap')}
          </Button>
        ) : null}
        <Button variant="quiet" block onClick={onRemove}>
          {t('rowMenu.remove')}
        </Button>
      </div>
    </Sheet>
  );
}
