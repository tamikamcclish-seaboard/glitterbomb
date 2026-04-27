import { useState, useCallback } from 'react'
import type { Board, CellValue, GameState, Player } from '../types/game'

const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

function calculateWinner(board: Board): { winner: Player; line: number[] } | null {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as Player, line }
    }
  }
  return null
}

const emptyBoard = (): Board => Array(9).fill(null)

export function useGame() {
  const [board, setBoard] = useState<Board>(emptyBoard)
  const [currentPlayer, setCurrentPlayer] = useState<Player>('X')
  const [scores, setScores] = useState<Record<Player, number>>({ X: 0, O: 0 })

  const result = calculateWinner(board)
  const isDraw = !result && board.every((cell: CellValue) => cell !== null)

  const state: GameState = {
    board,
    currentPlayer,
    winner: result ? result.winner : isDraw ? 'draw' : null,
    winningLine: result ? result.line : null,
  }

  const handleClick = useCallback(
    (index: number) => {
      if (board[index] || state.winner) return
      const next = [...board]
      next[index] = currentPlayer
      setBoard(next)

      const newResult = calculateWinner(next)
      if (newResult) {
        setScores((prev) => ({ ...prev, [newResult.winner]: prev[newResult.winner] + 1 }))
      } else {
        setCurrentPlayer((p) => (p === 'X' ? 'O' : 'X'))
      }
    },
    [board, currentPlayer, state.winner]
  )

  const reset = useCallback(() => {
    setBoard(emptyBoard())
    setCurrentPlayer('X')
  }, [])

  const resetAll = useCallback(() => {
    setBoard(emptyBoard())
    setCurrentPlayer('X')
    setScores({ X: 0, O: 0 })
  }, [])

  const forceWin = useCallback(() => {
    if (state.winner) return
    // Fill three cells in the top row with the current player to trigger a win
    setBoard((prev) => {
      const next = [...prev]
      const winLine = [0, 1, 2]
      for (const i of winLine) next[i] = currentPlayer
      return next
    })
    setScores((prev) => ({ ...prev, [currentPlayer]: prev[currentPlayer] + 1 }))
  }, [currentPlayer, state.winner])

  return { state, scores, handleClick, reset, resetAll, forceWin }
}
