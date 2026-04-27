import type { CellValue } from '../types/game'
import styles from './Square.module.css'

const MARKERS: Record<NonNullable<CellValue>, string> = { X: '🐷', O: '🐽' }

interface Props {
  value: CellValue
  onClick: () => void
  isWinning: boolean
  disabled: boolean
}

export default function Square({ value, onClick, isWinning, disabled }: Props) {
  return (
    <button
      className={[
        styles.square,
        value === 'X' ? styles.x : value === 'O' ? styles.o : '',
        isWinning ? styles.winning : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={onClick}
      disabled={disabled || !!value}
      aria-label={value ? `Cell occupied by ${MARKERS[value]}` : 'Empty cell'}
    >
      {value ? MARKERS[value] : null}
    </button>
  )
}
