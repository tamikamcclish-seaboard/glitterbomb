import type { Player } from '../../types/game';
import styles from './Cell.module.css';

interface CellProps {
  value: Player | null;
  isWinning: boolean;
  index: number;
  onClick: () => void;
  disabled: boolean;
}

export default function Cell({ value, isWinning, index, onClick, disabled }: CellProps) {
  const row = Math.floor(index / 3) + 1;
  const col = (index % 3) + 1;
  const label = `Row ${row}, Column ${col}, ${value ?? 'empty'}`;

  const classNames = [
    styles.cell,
    value === 'X' ? styles.x : '',
    value === 'O' ? styles.o : '',
    value ? styles.placement : '',
    isWinning && value === 'X' ? styles.winningX : '',
    isWinning && value === 'O' ? styles.winningO : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      className={classNames}
      onClick={onClick}
      disabled={disabled || value !== null}
      aria-label={label}
    >
      {value}
    </button>
  );
}
