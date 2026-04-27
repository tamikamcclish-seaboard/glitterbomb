import { GameState } from './game/GameState.js';
import { PLAYER_X, PLAYER_O, STATUS } from './game/constants.js';
import { AIEngine } from './ai/AIEngine.js';
import { ScoreStorage } from './storage/ScoreStorage.js';
import { SceneManager } from './renderer/SceneManager.js';
import { BoardRenderer } from './renderer/BoardRenderer.js';
import { PieceRenderer } from './renderer/PieceRenderer.js';
import { ParticleSystem } from './renderer/ParticleSystem.js';
import { CameraController } from './renderer/CameraController.js';
import { Scoreboard } from './ui/Scoreboard.js';
import { DifficultySelector } from './ui/DifficultySelector.js';
import { AIPanel } from './ui/AIPanel.js';
import { Controls } from './ui/Controls.js';
import { Overlay } from './ui/Overlay.js';

const game = new GameState();
let aiThinking = false;

function buildDOM() {
  const app = document.getElementById('app');

  // Header
  const header = document.createElement('header');
  header.className = 'header';
  header.innerHTML = '<h1 class="header__title">TIC TAC TOE</h1><p class="header__subtitle">3D AI Game</p>';
  Scoreboard.init(header);
  app.appendChild(header);

  // Main
  const main = document.createElement('div');
  main.className = 'main';

  const canvasContainer = document.createElement('div');
  canvasContainer.className = 'canvas-container';
  canvasContainer.id = 'canvas-container';
  main.appendChild(canvasContainer);

  const aiPanel = document.createElement('aside');
  aiPanel.className = 'ai-panel';

  DifficultySelector.init(aiPanel, handleDifficultyChange);
  AIPanel.init(aiPanel);
  main.appendChild(aiPanel);

  app.appendChild(main);

  // Footer
  Controls.init(app, {
    onResetGame: handleResetGame,
    onResetScores: handleResetScores,
  });

  // Overlay
  Overlay.init(handleResetGame);
}

function initRenderer() {
  const container = document.getElementById('canvas-container');
  SceneManager.init(container);

  const scn = SceneManager.getScene();
  BoardRenderer.init(scn);
  PieceRenderer.init(scn);
  ParticleSystem.init(scn);
  CameraController.init(SceneManager.getCamera(), SceneManager.getRenderer().domElement);

  SceneManager.addToLoop((delta) => {
    ParticleSystem.update(delta);
    CameraController.update();
  });

  const domElement = SceneManager.getRenderer().domElement;
  const camera = SceneManager.getCamera();

  domElement.addEventListener('click', (e) => {
    if (aiThinking) return;
    const { status } = game.getStatus();
    if (status !== STATUS.PLAYING) return;
    if (game.getCurrentPlayer() !== PLAYER_X) return;

    const cellIndex = BoardRenderer.getClickedCell(e, camera, domElement);
    if (cellIndex < 0) return;

    handlePlayerMove(cellIndex);
  });

  domElement.addEventListener('mousemove', (e) => {
    if (aiThinking) return;
    BoardRenderer.updateHover(e, camera, domElement, game.getBoard());
  });
}

function handlePlayerMove(index) {
  const moved = game.makeMove(index);
  if (!moved) return;

  const pos = BoardRenderer.getCellPosition(index);
  PieceRenderer.placeX(pos);
  ParticleSystem.emitPlacement(pos);

  const result = game.getStatus();
  if (result.status === STATUS.WIN) {
    handleGameEnd(result);
    return;
  }
  if (result.status === STATUS.DRAW) {
    handleGameEnd(result);
    return;
  }

  // AI turn
  aiThinking = true;
  AIPanel.showThinking();

  const difficulty = DifficultySelector.getCurrent();
  AIEngine.getMove(game.getBoard(), difficulty).then((result) => {
    AIPanel.hideThinking();
    const { index: aiIndex, log } = result;

    game.makeMove(aiIndex);
    const aiPos = BoardRenderer.getCellPosition(aiIndex);
    PieceRenderer.placeO(aiPos);
    ParticleSystem.emitPlacement(aiPos);
    AIPanel.addEntry(log);

    const status = game.getStatus();
    if (status.status !== STATUS.PLAYING) {
      handleGameEnd(status);
    }

    aiThinking = false;
  });
}

function handleGameEnd(result) {
  const scores = ScoreStorage.load();

  if (result.status === STATUS.WIN) {
    const winLine = game.getWinningLine();
    BoardRenderer.highlightWinLine(winLine);
    PieceRenderer.highlightPieces(winLine, BoardRenderer);

    if (result.winner === PLAYER_X) {
      scores.playerWins++;
      ScoreStorage.save(scores);
      Scoreboard.refresh();
      Scoreboard.pulse('player');
      const winPositions = winLine.map((i) => BoardRenderer.getCellPosition(i));
      ParticleSystem.emitWin(winPositions);
      CameraController.playWinSequence();
      Overlay.show('win', scores);
    } else {
      scores.computerWins++;
      ScoreStorage.save(scores);
      Scoreboard.refresh();
      Scoreboard.pulse('cpu');
      Overlay.show('loss', scores);
    }
  } else {
    scores.draws++;
    ScoreStorage.save(scores);
    Scoreboard.refresh();
    Scoreboard.pulse('draw');
    ParticleSystem.emitDraw();
    Overlay.show('draw', scores);
  }
}

function handleResetGame() {
  game.reset();
  PieceRenderer.clearAll();
  BoardRenderer.clearHighlights();
  CameraController.reset();
  AIPanel.clear();
  Overlay.hide();
  aiThinking = false;
}

function handleDifficultyChange() {
  handleResetGame();
}

function handleResetScores() {
  ScoreStorage.reset();
  Scoreboard.refresh();
}

buildDOM();
initRenderer();
