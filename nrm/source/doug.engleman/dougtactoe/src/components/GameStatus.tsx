import type { CSSProperties } from 'react'
import type { GameState, Player } from '../types/game'
import EditableName from './EditableName'
import styles from './GameStatus.module.css'

const MARKERS: Record<Player, string> = { X: '🐷', O: '🐽' }

interface Props {
  state: GameState
  scores: Record<Player, number>
  playerNames: Record<Player, string>
  onNameChange: (player: Player, name: string) => void
  onReset: () => void
  onResetAll: () => void
}

export default function GameStatus({ state, scores, playerNames, onNameChange, onReset, onResetAll }: Props) {
  let message: string
  if (state.winner === 'draw') {
    message = "It's a draw! 🐷🐽"
  } else if (state.winner) {
    message = `${playerNames[state.winner]} wins! 🎉`
  } else {
    message = `${MARKERS[state.currentPlayer]} ${playerNames[state.currentPlayer]}'s turn`
  }

  const isOver = !!state.winner

  return (
    <div className={styles.container}>
      <div className={styles.scoreboard}>
        <div
          className={[
            styles.score,
            styles.scoreX,
            !isOver && state.currentPlayer === 'X' ? styles.active : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{ '--name-color': 'var(--player-x)' } as CSSProperties}
        >
          <EditableName name={playerNames.X} onChange={(n) => onNameChange('X', n)} />
          <span className={styles.marker}>{MARKERS.X}</span>
          <span className={styles.scoreValue}>{scores.X}</span>
        </div>

        <div className={styles.divider}>vs</div>

        <div
          className={[
            styles.score,
            styles.scoreO,
            !isOver && state.currentPlayer === 'O' ? styles.active : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{ '--name-color': 'var(--player-o)' } as CSSProperties}
        >
          <EditableName name={playerNames.O} onChange={(n) => onNameChange('O', n)} />
          <span className={styles.marker}>{MARKERS.O}</span>
          <span className={styles.scoreValue}>{scores.O}</span>
        </div>
      </div>

      <p
        className={[
          styles.message,
          state.winner && state.winner !== 'draw' ? styles.win : '',
          state.winner === 'draw' ? styles.draw : '',
        ]
          .filter(Boolean)
          .join(' ')}
        role="status"
        aria-live="assertive"
      >
        {message}
      </p>

      <div className={styles.actions}>
        <button className={styles.btnPrimary} onClick={onReset}>
          {isOver ? 'Play Again' : 'New Game'}
        </button>
        <button className={styles.btnSecondary} onClick={onResetAll}>
          Reset Scores
        </button>
      </div>
    </div>
  )
}
