import type { Board } from '../types/game'
import Square from './Square'
import styles from './Board.module.css'

interface Props {
  board: Board
  winningLine: number[] | null
  onSquareClick: (index: number) => void
  disabled: boolean
}

export default function Board({ board, winningLine, onSquareClick, disabled }: Props) {
  return (
    <div className={styles.grid} role="grid" aria-label="Tic Tac Toe board">
      {board.map((cell, i) => (
        <Square
          key={i}
          value={cell}
          onClick={() => onSquareClick(i)}
          isWinning={winningLine?.includes(i) ?? false}
          disabled={disabled}
        />
      ))}
    </div>
  )
}
