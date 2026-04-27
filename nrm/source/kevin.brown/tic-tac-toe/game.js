/* ============================================
   Tic Tac Toe — Pigs & Bacon Edition
   game.js — All game logic
   ============================================ */

/* ============================================
   CONSTANTS
   ============================================ */
const WIN_LINES = [
  [0,1,2],[3,4,5],[6,7,8], // rows
  [0,3,6],[1,4,7],[2,5,8], // cols
  [0,4,8],[2,4,6]          // diagonals
];

/* ============================================
   GAME STATE
   ============================================ */
let gameMode = null;       // '2player' | 'computer'
let difficulty = 'easy';   // 'easy' | 'hard'
let board = Array(9).fill(null); // null | 'bacon' | 'pig'
let currentPlayer = 'bacon';
let gameOver = false;
let scores = { bacon: 0, pig: 0, draw: 0 };
let stats = { totalGames: 0, baconWins: 0, pigWins: 0, draws: 0, fastestWin: null, longestGame: null, currentMoves: 0, currentStreak: 0, bestStreak: 0 };
let computerThinking = false;
let barnClicks = 0;
let barnTimer = null;

/* ============================================
   GAME ENGINE (T3)
   ============================================ */
function handleCellClick(index) {
  if (gameOver || board[index] !== null || computerThinking) return;

  placeMarker(index, currentPlayer);

  if (checkEnd()) return;

  currentPlayer = currentPlayer === 'bacon' ? 'pig' : 'bacon';
  updateTurnIndicator();
  updateHoverPreviews();

  // Computer turn
  if (gameMode === 'computer' && currentPlayer === 'pig' && !gameOver) {
    computerThinking = true;
    setTimeout(function () {
      var move = getComputerMove();
      if (move !== -1) {
        placeMarker(move, 'pig');
        if (!checkEnd()) {
          currentPlayer = 'bacon';
          updateTurnIndicator();
          updateHoverPreviews();
        }
      }
      computerThinking = false;
    }, 400);
  }
}

function placeMarker(index, player) {
  stats.currentMoves++;
  board[index] = player;
  var cells = document.querySelectorAll('.cell');
  var cell = cells[index];
  // Remove hover preview before placing marker
  var preview = cell.querySelector('.hover-preview');
  if (preview) preview.remove();
  cell.classList.add('taken');
  cell.setAttribute('aria-label', player === 'bacon' ? 'Bacon' : 'Pig');

  var svg = player === 'bacon' ? getBaconSVG() : getPigSVG();
  svg.classList.add('marker');
  cell.appendChild(svg);
}

function checkEnd() {
  var result = getWinner(board);
  if (result) {
    gameOver = true;
    highlightWin(result.line);
    var winner = result.winner;
    scores[winner]++;
    stats.totalGames++;
    if (winner === 'bacon') {
      stats.baconWins++;
      stats.currentStreak++;
      if (stats.currentStreak > stats.bestStreak) stats.bestStreak = stats.currentStreak;
    } else {
      stats.pigWins++;
      stats.currentStreak = 0;
    }
    if (stats.fastestWin === null || stats.currentMoves < stats.fastestWin) stats.fastestWin = stats.currentMoves;
    if (stats.longestGame === null || stats.currentMoves > stats.longestGame) stats.longestGame = stats.currentMoves;
    updateScoreboard();
    showResult(winner);
    return true;
  }
  // Check draw
  if (board.every(function (c) { return c !== null; })) {
    gameOver = true;
    scores.draw++;
    stats.totalGames++;
    stats.draws++;
    stats.currentStreak = 0;
    if (stats.longestGame === null || stats.currentMoves > stats.longestGame) stats.longestGame = stats.currentMoves;
    updateScoreboard();
    showResult('draw');
    return true;
  }
  return false;
}

function getWinner(b) {
  for (var i = 0; i < WIN_LINES.length; i++) {
    var a = WIN_LINES[i][0], c = WIN_LINES[i][1], d = WIN_LINES[i][2];
    if (b[a] && b[a] === b[c] && b[a] === b[d]) {
      return { winner: b[a], line: WIN_LINES[i] };
    }
  }
  return null;
}

function resetBoard() {
  board = Array(9).fill(null);
  gameOver = false;
  stats.currentMoves = 0;
  createBoard();
  updateTurnIndicator();
}

/* ============================================
   AI MODULE (T8)
   ============================================ */
function getComputerMove() {
  var empty = [];
  for (var i = 0; i < 9; i++) {
    if (board[i] === null) empty.push(i);
  }
  if (empty.length === 0) return -1;

  if (difficulty === 'easy') {
    return empty[Math.floor(Math.random() * empty.length)];
  }

  // Hard: Minimax
  return minimaxBest();
}

function minimaxBest() {
  var bestScore = -Infinity;
  var bestMove = -1;
  for (var i = 0; i < 9; i++) {
    if (board[i] === null) {
      board[i] = 'pig';
      var score = minimax(board, 0, false);
      board[i] = null;
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
  }
  return bestMove;
}

function minimax(b, depth, isMaximizing) {
  var result = getWinner(b);
  if (result) {
    return result.winner === 'pig' ? 10 - depth : depth - 10;
  }
  // Check draw
  var hasEmpty = false;
  for (var i = 0; i < 9; i++) {
    if (b[i] === null) { hasEmpty = true; break; }
  }
  if (!hasEmpty) return 0;

  if (isMaximizing) {
    var best = -Infinity;
    for (var i = 0; i < 9; i++) {
      if (b[i] === null) {
        b[i] = 'pig';
        best = Math.max(best, minimax(b, depth + 1, false));
        b[i] = null;
      }
    }
    return best;
  } else {
    var best = Infinity;
    for (var i = 0; i < 9; i++) {
      if (b[i] === null) {
        b[i] = 'bacon';
        best = Math.min(best, minimax(b, depth + 1, true));
        b[i] = null;
      }
    }
    return best;
  }
}

/* ============================================
   RENDERER (T4)
   ============================================ */
function createBoard() {
  var boardEl = document.getElementById('board');
  boardEl.innerHTML = '';
  for (var i = 0; i < 9; i++) {
    var cell = document.createElement('div');
    cell.className = 'cell';
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('tabindex', '0');
    cell.setAttribute('aria-label', 'Empty cell ' + (i + 1));
    cell.dataset.index = i;
    (function (idx) {
      cell.addEventListener('click', function () { handleCellClick(idx); });
      cell.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCellClick(idx);
        }
      });
    })(i);
    boardEl.appendChild(cell);
  }
}

function getBaconSVG() {
  var tmpl = document.getElementById('svg-bacon-template');
  var clone = tmpl.cloneNode(true);
  clone.removeAttribute('id');
  clone.style.display = 'block';
  clone.setAttribute('aria-hidden', 'true');
  return clone;
}

function getPigSVG() {
  var tmpl = document.getElementById('svg-pig-template');
  var clone = tmpl.cloneNode(true);
  clone.removeAttribute('id');
  clone.style.display = 'block';
  clone.setAttribute('aria-hidden', 'true');
  return clone;
}

function updateTurnIndicator() {
  var iconEl = document.getElementById('turn-icon');
  var textEl = document.getElementById('turn-text');
  if (currentPlayer === 'bacon') {
    iconEl.textContent = '🥓';
    textEl.textContent = "Bacon's Turn";
  } else {
    var isComputer = gameMode === 'computer';
    iconEl.textContent = isComputer ? '🤖' : '🐷';
    textEl.textContent = isComputer ? "Computer's Turn" : "Pig's Turn";
  }
}

function highlightWin(line) {
  var cells = document.querySelectorAll('.cell');
  line.forEach(function (i) { cells[i].classList.add('win-cell'); });
}

/* ============================================
   UI CONTROLLER (T5, T6)
   ============================================ */
function selectMode(mode) {
  gameMode = mode;
  document.getElementById('btn-2player').classList.toggle('selected', mode === '2player');
  document.getElementById('btn-computer').classList.toggle('selected', mode === 'computer');
  document.getElementById('btn-2player').setAttribute('aria-pressed', String(mode === '2player'));
  document.getElementById('btn-computer').setAttribute('aria-pressed', String(mode === 'computer'));
  document.getElementById('difficulty-section').classList.toggle('visible', mode === 'computer');
}

function startGame() {
  if (!gameMode) {
    selectMode('2player');
  }
  if (gameMode === 'computer') {
    var checked = document.querySelector('input[name="difficulty"]:checked');
    difficulty = checked ? checked.value : 'easy';
  }
  performCoinFlip(function () {
    showScreen('game-screen');
    board = Array(9).fill(null);
    gameOver = false;
    computerThinking = false;
    stats.currentMoves = 0;
    createBoard();
    updateTurnIndicator();
    updateHoverPreviews();
    if (gameMode === 'computer' && currentPlayer === 'pig') {
      computerThinking = true;
      setTimeout(function () {
        var move = getComputerMove();
        if (move !== -1) {
          placeMarker(move, 'pig');
          if (!checkEnd()) {
            currentPlayer = 'bacon';
            updateTurnIndicator();
            updateHoverPreviews();
          }
        }
        computerThinking = false;
      }, 600);
    }
  });
}

function showScreen(id) {
  var currentScreen = document.querySelector('.screen.active');
  var nextScreen = document.getElementById(id);
  if (currentScreen && currentScreen.id !== id) {
    currentScreen.classList.add('exiting');
    setTimeout(function () {
      currentScreen.classList.remove('active', 'exiting');
      nextScreen.classList.add('active', 'entering');
      setTimeout(function () {
        nextScreen.classList.remove('entering');
      }, 350);
    }, 350);
  } else {
    document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
    nextScreen.classList.add('active');
  }
}

function playAgain() {
  hideOverlay();
  performCoinFlip(function () {
    board = Array(9).fill(null);
    gameOver = false;
    computerThinking = false;
    stats.currentMoves = 0;
    createBoard();
    updateTurnIndicator();
    updateHoverPreviews();
    if (gameMode === 'computer' && currentPlayer === 'pig') {
      computerThinking = true;
      setTimeout(function () {
        var move = getComputerMove();
        if (move !== -1) {
          placeMarker(move, 'pig');
          if (!checkEnd()) {
            currentPlayer = 'bacon';
            updateTurnIndicator();
            updateHoverPreviews();
          }
        }
        computerThinking = false;
      }, 600);
    }
  });
}

function newGame() {
  scores = { bacon: 0, pig: 0, draw: 0 };
  stats = { totalGames: 0, baconWins: 0, pigWins: 0, draws: 0, fastestWin: null, longestGame: null, currentMoves: 0, currentStreak: 0, bestStreak: 0 };
  var statsPanel = document.getElementById('stats-panel');
  var statsBackdrop = document.getElementById('stats-backdrop');
  if (statsPanel) statsPanel.classList.remove('active');
  if (statsBackdrop) statsBackdrop.classList.remove('active');
  updateScoreboard();
  gameMode = null;
  document.getElementById('btn-2player').classList.remove('selected');
  document.getElementById('btn-computer').classList.remove('selected');
  document.getElementById('btn-2player').setAttribute('aria-pressed', 'false');
  document.getElementById('btn-computer').setAttribute('aria-pressed', 'false');
  document.getElementById('difficulty-section').classList.remove('visible');
  hideOverlay();
  showScreen('welcome-screen');
}

function showResult(result) {
  var overlay = document.getElementById('result-overlay');
  var emojiEl = document.getElementById('result-emoji');
  var titleEl = document.getElementById('result-title');
  var subEl = document.getElementById('result-sub');

  titleEl.className = 'result-title';

  if (result === 'bacon') {
    emojiEl.textContent = '\u{1F953}';
    titleEl.textContent = 'Bacon Wins!';
    titleEl.classList.add('bacon-wins');
    var baconSubs = [
      'The sizzle was too strong!',
      'Crispy victory!',
      'Everything is better with bacon!',
      'Sizzle sizzle, victory drizzle!'
    ];
    subEl.textContent = baconSubs[Math.floor(Math.random() * baconSubs.length)];
  } else if (result === 'pig') {
    emojiEl.textContent = '\u{1F437}';
    titleEl.textContent = 'Pig Wins!';
    titleEl.classList.add('pig-wins');
    var pigSubs = [
      'Oink oink, victory!',
      'This little piggy won the game!',
      'Squealing with delight!',
      'Ham-azing performance!'
    ];
    subEl.textContent = pigSubs[Math.floor(Math.random() * pigSubs.length)];
  } else {
    emojiEl.textContent = '\u{1F91D}';
    titleEl.textContent = "It's a Tie!";
    titleEl.classList.add('draw-result');
    var drawSubs = [
      'Neither pig nor bacon prevails!',
      'A perfectly balanced breakfast!',
      'The farm stays peaceful\u2026 for now.',
      'Both sides sizzled equally!'
    ];
    subEl.textContent = drawSubs[Math.floor(Math.random() * drawSubs.length)];
  }

  if (result !== 'draw') {
    if (gameMode === 'computer' && result === 'pig') {
      launchConfetti('axe');
    } else {
      launchConfetti('bacon');
    }
  }

  overlay.classList.add('active');

  setTimeout(function () {
    var firstBtn = overlay.querySelector('.action-btn');
    if (firstBtn) firstBtn.focus();
  }, 100);
}

function hideOverlay() {
  document.getElementById('result-overlay').classList.remove('active');
}

/* ============================================
   COIN FLIP (T5)
   ============================================ */
function performCoinFlip(callback) {
  var overlay = document.getElementById('coin-flip-overlay');
  var coin = document.getElementById('flip-coin');
  var resultText = document.getElementById('coin-result-text');

  var result = Math.random() < 0.5 ? 'bacon' : 'pig';

  // Reset coin animation classes
  coin.classList.remove('land-bacon', 'land-pig');
  // Reset result text animation
  resultText.style.animation = 'none';
  resultText.offsetHeight; /* force reflow */
  resultText.style.animation = '';
  resultText.style.opacity = '0';

  if (result === 'bacon') {
    resultText.textContent = '\u{1F953} Bacon goes first!';
    coin.classList.add('land-bacon');
  } else {
    resultText.textContent = '\u{1F437} Pig goes first!';
    coin.classList.add('land-pig');
  }

  overlay.classList.add('active');

  setTimeout(function () {
    overlay.classList.remove('active');
    currentPlayer = result;
    callback();
  }, 2800);
}

/* ============================================
   SCOREBOARD & STATS (T9, T10)
   ============================================ */
function updateScoreboard() {
  document.getElementById('score-bacon').textContent = scores.bacon;
  document.getElementById('score-pig').textContent = scores.pig;
  document.getElementById('score-draw').textContent = scores.draw;
}

function toggleStats() {
  var panel = document.getElementById('stats-panel');
  var backdrop = document.getElementById('stats-backdrop');
  var isOpen = panel.classList.contains('active');
  if (isOpen) {
    panel.classList.remove('active');
    backdrop.classList.remove('active');
  } else {
    updateStatsPanel();
    panel.classList.add('active');
    backdrop.classList.add('active');
  }
}

function updateStatsPanel() {
  document.getElementById('stat-total').textContent = stats.totalGames;
  document.getElementById('stat-bacon-wins').textContent = stats.baconWins;
  document.getElementById('stat-pig-wins').textContent = stats.pigWins;
  document.getElementById('stat-draws').textContent = stats.draws;
  document.getElementById('stat-win-rate').textContent = stats.totalGames > 0
    ? Math.round((stats.baconWins / stats.totalGames) * 100) + '%' : '—';
  document.getElementById('stat-current-streak').textContent = stats.currentStreak;
  document.getElementById('stat-best-streak').textContent = stats.bestStreak;
}

/* ============================================
   EFFECTS (T14, T15, T16)
   ============================================ */
function launchConfetti(type) {
  var container = document.getElementById('confetti-container');
  container.innerHTML = '';
  var emoji = type === 'axe' ? '\u{1FA93}' : '\u{1F953}';

  for (var i = 0; i < 50; i++) {
    var particle = document.createElement('div');
    particle.className = 'confetti-particle';
    particle.textContent = emoji;
    particle.style.left = Math.random() * 100 + '%';
    particle.style.animationDelay = Math.random() * 2 + 's';
    particle.style.animationDuration = (2 + Math.random() * 1.5) + 's';
    particle.style.fontSize = (16 + Math.random() * 16) + 'px';
    container.appendChild(particle);
  }

  setTimeout(function () {
    container.innerHTML = '';
  }, 3500);
}

function updateHoverPreviews() {
  // Remove all existing hover previews
  var oldPreviews = document.querySelectorAll('.hover-preview');
  for (var j = 0; j < oldPreviews.length; j++) {
    oldPreviews[j].remove();
  }

  if (gameOver || computerThinking) return;

  var cells = document.querySelectorAll('.cell');
  for (var i = 0; i < cells.length; i++) {
    if (board[i] !== null) continue;
    var previewSvg = currentPlayer === 'bacon' ? getBaconSVG() : getPigSVG();
    previewSvg.classList.remove('marker');
    previewSvg.classList.add('hover-preview');
    cells[i].appendChild(previewSvg);
  }
}

function onBarnClick() {
  barnClicks++;
  clearTimeout(barnTimer);
  barnTimer = setTimeout(function() { barnClicks = 0; }, 2000);
  if (barnClicks >= 5) {
    barnClicks = 0;
    clearTimeout(barnTimer);
    triggerDancingPig();
  }
}

function triggerDancingPig() {
  var pig = document.getElementById('dancing-pig');
  if (!pig) return;
  pig.classList.remove('active');
  void pig.offsetWidth; /* force reflow to restart animation */
  pig.classList.add('active');
  setTimeout(function() { pig.classList.remove('active'); }, 3100);
}

/* ============================================
   INIT
   ============================================ */
createBoard();
