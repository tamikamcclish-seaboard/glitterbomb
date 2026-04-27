import { useState, useRef, useEffect } from 'react'
import { useGame } from './hooks/useGame'
import { useSound } from './hooks/useSound'
import Board from './components/Board'
import GameStatus from './components/GameStatus'
import type { Player } from './types/game'
import styles from './App.module.css'

export default function App() {
  const { state, scores, handleClick, reset, resetAll, forceWin } = useGame()
  const { playOink, playWin, playDraw } = useSound()
  const [playerNames, setPlayerNames] = useState<Record<Player, string>>({
    X: 'Player 1',
    O: 'Player 2',
  })
  const prevFilledRef = useRef(0)

  useEffect(() => {
    const filled = state.board.filter(Boolean).length
    if (filled > prevFilledRef.current) {
      if (state.winner && state.winner !== 'draw') playWin()
      else if (state.winner === 'draw') playDraw()
      else playOink()
    }
    prevFilledRef.current = filled
  }, [state.board, state.winner, playOink, playWin, playDraw])

  const handleNameChange = (player: Player, name: string) => {
    setPlayerNames((prev) => ({ ...prev, [player]: name }))
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brandBar}>
          <span className={styles.brandName}>Seaboard Foods</span>
        </div>
        <h1 className={styles.title}>DougTacToe</h1>
        <p className={styles.subtitle}>Two-player Tic Tac Toe</p>
      </header>

      <main className={styles.main}>
        <GameStatus
          state={state}
          scores={scores}
          playerNames={playerNames}
          onNameChange={handleNameChange}
          onReset={reset}
          onResetAll={resetAll}
        />
        <div className={styles.boardRow}>
          <Board
            board={state.board}
            winningLine={state.winningLine}
            onSquareClick={handleClick}
            disabled={!!state.winner}
          />
          <div className={styles.cioPanel}>
            <button
              className={styles.cioBtn}
              onClick={() => { forceWin(); playWin() }}
              disabled={!!state.winner}
              title="CIO Mode: instantly win"
            >
              <span className={styles.cioIcon}>💼</span>
              <span className={styles.cioLabel}>CIO</span>
              <span className={styles.cioLabel}>Mode</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
