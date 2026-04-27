import type { Player } from '../../types/game';
import type { GameMode } from '../GameModeSelector/GameModeSelector';
import styles from './StatusBar.module.css';

interface StatusBarProps {
  winner: Player | null;
  isDraw: boolean;
  xIsNext: boolean;
  isAiThinking?: boolean;
  gameMode?: GameMode;
}

export default function StatusBar({ winner, isDraw, xIsNext, isAiThinking, gameMode }: StatusBarProps) {
  let message: string;
  let colorClass: string;

  if (winner) {
    message = `${winner} Wins!`;
    colorClass = winner === 'X' ? styles.x : styles.o;
  } else if (isDraw) {
    message = "It's a Draw!";
    colorClass = styles.draw;
  } else if (gameMode === 'ai-vs-ai') {
    message = xIsNext ? 'X AI thinking...' : 'O AI thinking...';
    colorClass = styles.aiThinking;
  } else if (isAiThinking) {
    message = 'AI thinking...';
    colorClass = styles.aiThinking;
  } else {
    message = xIsNext ? "X's Turn" : "O's Turn";
    colorClass = xIsNext ? styles.x : styles.o;
  }

  return (
    <div className={`${styles.status} ${colorClass}`} aria-live="polite">
      {message}
    </div>
  );
}
