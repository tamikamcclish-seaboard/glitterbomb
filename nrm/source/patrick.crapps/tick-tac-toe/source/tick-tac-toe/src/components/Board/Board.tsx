import type { Player } from '../../types/game';
import Cell from '../Cell/Cell';
import styles from './Board.module.css';

interface BoardProps {
  cells: (Player | null)[];
  winningLine: number[] | null;
  onCellClick: (index: number) => void;
  gameOver: boolean;
}

export default function Board({ cells, winningLine, onCellClick, gameOver }: BoardProps) {
  return (
    <div className={styles.board}>
      {cells.map((value, index) => (
        <Cell
          key={index}
          value={value}
          index={index}
          isWinning={winningLine?.includes(index) ?? false}
          onClick={() => onCellClick(index)}
          disabled={gameOver}
        />
      ))}
    </div>
  );
}
