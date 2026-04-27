import { useState, useEffect } from 'react';
import type { Player, Scores } from './types/game';
import { calculateWinner, checkDraw } from './utils/gameLogic';
import type { GameMode } from './components/GameModeSelector/GameModeSelector';
import GameModeSelector from './components/GameModeSelector/GameModeSelector';
import { getAiMove } from './utils/aiPlayer';
import Header from './components/Header/Header';
import StatusBar from './components/StatusBar/StatusBar';
import Board from './components/Board/Board';
import Scoreboard from './components/Scoreboard/Scoreboard';
import ActionButtons from './components/ActionButtons/ActionButtons';
import styles from './App.module.css';

const INITIAL_BOARD: (Player | null)[] = Array(9).fill(null);
const INITIAL_SCORES: Scores = { x: 0, o: 0, draws: 0 };

export default function App() {
  const [board, setBoard] = useState<(Player | null)[]>(INITIAL_BOARD);
  const [xIsNext, setXIsNext] = useState(true);
  const [scores, setScores] = useState<Scores>(INITIAL_SCORES);
  const [gameMode, setGameMode] = useState<GameMode>('pvp');
  const [difficulty, setDifficulty] = useState(50);
  const [difficultyX, setDifficultyX] = useState(50);

  const winResult = calculateWinner(board);
  const winner = winResult?.winner ?? null;
  const winningLine = winResult?.line ?? null;
  const isDraw = checkDraw(board);
  const gameOver = winner !== null || isDraw;

  // AI move effect
  useEffect(() => {
    // Human vs AI: AI plays as O
    if (gameMode === 'ai' && !xIsNext && !gameOver) {
      const timeoutId = setTimeout(() => {
        const aiIndex = getAiMove(board, difficulty, 'O');
        if (aiIndex === -1) return;
        const newBoard = [...board];
        newBoard[aiIndex] = 'O';
        setBoard(newBoard);
        setXIsNext(true);
        const wr = calculateWinner(newBoard);
        if (wr) setScores((prev) => ({ ...prev, o: prev.o + 1 }));
        else if (checkDraw(newBoard)) setScores((prev) => ({ ...prev, draws: prev.draws + 1 }));
      }, 300);
      return () => clearTimeout(timeoutId);
    }

    // AI vs AI: both sides play
    if (gameMode === 'ai-vs-ai' && !gameOver) {
      const currentPlayer: Player = xIsNext ? 'X' : 'O';
      const currentDifficulty = xIsNext ? difficultyX : difficulty;
      const timeoutId = setTimeout(() => {
        const aiIndex = getAiMove(board, currentDifficulty, currentPlayer);
        if (aiIndex === -1) return;
        const newBoard = [...board];
        newBoard[aiIndex] = currentPlayer;
        setBoard(newBoard);
        setXIsNext(!xIsNext);
        const wr = calculateWinner(newBoard);
        if (wr) {
          setScores((prev) => ({
            ...prev,
            [wr.winner.toLowerCase()]: prev[wr.winner === 'X' ? 'x' : 'o'] + 1,
          }));
        } else if (checkDraw(newBoard)) {
          setScores((prev) => ({ ...prev, draws: prev.draws + 1 }));
        }
      }, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [board, xIsNext, gameMode, gameOver, difficulty, difficultyX]);

  function handleCellClick(index: number) {
    if (gameOver || board[index] !== null) return;
    if (gameMode === 'ai-vs-ai') return;
    if (gameMode === 'ai' && !xIsNext) return;

    const newBoard = [...board];
    newBoard[index] = xIsNext ? 'X' : 'O';
    setBoard(newBoard);
    setXIsNext(!xIsNext);

    const newWinResult = calculateWinner(newBoard);
    if (newWinResult) {
      setScores((prev) => ({
        ...prev,
        [newWinResult.winner.toLowerCase()]: prev[newWinResult.winner === 'X' ? 'x' : 'o'] + 1,
      }));
    } else if (checkDraw(newBoard)) {
      setScores((prev) => ({ ...prev, draws: prev.draws + 1 }));
    }
  }

  function handleModeChange(newMode: GameMode) {
    setGameMode(newMode);
    setBoard(INITIAL_BOARD);
    setXIsNext(true);
  }

  function startNewGame() {
    setBoard(INITIAL_BOARD);
    setXIsNext(true);
  }

  function resetScores() {
    setBoard(INITIAL_BOARD);
    setXIsNext(true);
    setScores(INITIAL_SCORES);
  }

  const isAiThinking = (gameMode === 'ai' && !xIsNext && !gameOver) || (gameMode === 'ai-vs-ai' && !gameOver);

  return (
    <div className={styles.app}>
      <Header />
      <main className={styles.main}>
        <GameModeSelector
          mode={gameMode}
          onModeChange={handleModeChange}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          difficultyX={difficultyX}
          onDifficultyXChange={setDifficultyX}
        />
        <StatusBar winner={winner} isDraw={isDraw} xIsNext={xIsNext} isAiThinking={isAiThinking} gameMode={gameMode} />
        <Board cells={board} winningLine={winningLine} onCellClick={handleCellClick} gameOver={gameOver || (gameMode === 'ai' && !xIsNext) || gameMode === 'ai-vs-ai'} />
        <Scoreboard scores={scores} />
        <ActionButtons onNewGame={startNewGame} onResetScores={resetScores} />
      </main>
    </div>
  );
}
