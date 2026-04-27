import styles from './GameModeSelector.module.css';

export type GameMode = 'pvp' | 'ai' | 'ai-vs-ai';

interface GameModeSelectorProps {
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  difficulty: number;
  onDifficultyChange: (difficulty: number) => void;
  difficultyX: number;
  onDifficultyXChange: (difficulty: number) => void;
}

function getDifficultyLabel(value: number): { text: string; className: string } {
  if (value <= 30) return { text: 'Easy', className: styles.easy };
  if (value <= 70) return { text: 'Medium', className: styles.medium };
  return { text: 'Hard', className: styles.hard };
}

export default function GameModeSelector({
  mode,
  onModeChange,
  difficulty,
  onDifficultyChange,
  difficultyX,
  onDifficultyXChange,
}: GameModeSelectorProps) {
  const label = getDifficultyLabel(difficulty);
  const labelX = getDifficultyLabel(difficultyX);

  return (
    <div className={styles.container}>
      <div className={styles.toggle} role="group" aria-label="Game mode">
        <button
          type="button"
          className={`${styles.toggleButton} ${mode === 'pvp' ? styles.active : styles.inactive}`}
          onClick={() => onModeChange('pvp')}
          aria-pressed={mode === 'pvp'}
        >
          2 Players
        </button>
        <button
          type="button"
          className={`${styles.toggleButton} ${mode === 'ai' ? styles.active : styles.inactive}`}
          onClick={() => onModeChange('ai')}
          aria-pressed={mode === 'ai'}
        >
          vs AI
        </button>
        <button
          type="button"
          className={`${styles.toggleButton} ${mode === 'ai-vs-ai' ? styles.active : styles.inactive}`}
          onClick={() => onModeChange('ai-vs-ai')}
          aria-pressed={mode === 'ai-vs-ai'}
        >
          AI vs AI
        </button>
      </div>

      {/* Single slider for vs AI mode */}
      <div
        className={`${styles.difficultySection} ${mode !== 'ai' ? styles.hidden : ''}`}
        aria-hidden={mode !== 'ai'}
      >
        <div className={styles.sliderLabels}>
          <span>Easy</span>
          <span>Hard</span>
        </div>
        <input
          type="range"
          className={styles.slider}
          min={0}
          max={100}
          step={1}
          value={difficulty}
          onChange={(e) => onDifficultyChange(Number(e.target.value))}
          aria-label="AI difficulty"
        />
        <span className={`${styles.difficultyLabel} ${label.className}`}>
          {label.text}
        </span>
      </div>

      {/* Two sliders for AI vs AI mode */}
      <div
        className={`${styles.difficultySection} ${mode !== 'ai-vs-ai' ? styles.hidden : ''}`}
        aria-hidden={mode !== 'ai-vs-ai'}
      >
        <div className={styles.sliderGroup}>
          <span className={`${styles.sliderTitle} ${styles.sliderTitleX}`}>X AI</span>
          <div className={styles.sliderLabels}>
            <span>Easy</span>
            <span>Hard</span>
          </div>
          <input
            type="range"
            className={styles.slider}
            min={0}
            max={100}
            step={1}
            value={difficultyX}
            onChange={(e) => onDifficultyXChange(Number(e.target.value))}
            aria-label="X AI difficulty"
          />
          <span className={`${styles.difficultyLabel} ${labelX.className}`}>
            {labelX.text}
          </span>
        </div>
        <div className={styles.sliderGroup}>
          <span className={`${styles.sliderTitle} ${styles.sliderTitleO}`}>O AI</span>
          <div className={styles.sliderLabels}>
            <span>Easy</span>
            <span>Hard</span>
          </div>
          <input
            type="range"
            className={styles.slider}
            min={0}
            max={100}
            step={1}
            value={difficulty}
            onChange={(e) => onDifficultyChange(Number(e.target.value))}
            aria-label="O AI difficulty"
          />
          <span className={`${styles.difficultyLabel} ${label.className}`}>
            {label.text}
          </span>
        </div>
      </div>
    </div>
  );
}
