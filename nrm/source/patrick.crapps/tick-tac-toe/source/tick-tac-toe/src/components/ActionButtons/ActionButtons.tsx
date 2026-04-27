import styles from './ActionButtons.module.css';

interface ActionButtonsProps {
  onNewGame: () => void;
  onResetScores: () => void;
}

export default function ActionButtons({ onNewGame, onResetScores }: ActionButtonsProps) {
  return (
    <div className={styles.actions}>
      <button className={`${styles.btn} ${styles.primary}`} onClick={onNewGame}>
        New Game
      </button>
      <button className={`${styles.btn} ${styles.secondary}`} onClick={onResetScores}>
        Reset Scores
      </button>
    </div>
  );
}
