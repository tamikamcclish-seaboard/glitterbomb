import type { Scores } from '../../types/game';
import styles from './Scoreboard.module.css';

interface ScoreboardProps {
  scores: Scores;
}

export default function Scoreboard({ scores }: ScoreboardProps) {
  const cards = [
    { label: 'X Wins', value: scores.x, accentClass: styles.accentX },
    { label: 'O Wins', value: scores.o, accentClass: styles.accentO },
    { label: 'Draws', value: scores.draws, accentClass: styles.accentDraw },
  ];

  return (
    <div className={styles.scoreboard}>
      {cards.map((card) => (
        <div key={card.label} className={styles.card}>
          <div className={`${styles.accent} ${card.accentClass}`} />
          <div className={styles.cardBody}>
            <p className={styles.label}>{card.label}</p>
            <p className={styles.value}>{card.value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
