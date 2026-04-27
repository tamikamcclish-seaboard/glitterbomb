const cells = Array.from(document.querySelectorAll('.cell'));
const statusMessage = document.getElementById('statusMessage');
const resetButton = document.getElementById('resetButton');
const toastMessage = document.getElementById('toastMessage');
const confettiContainer = document.getElementById('confettiContainer');

let boardState = Array(9).fill('');
let currentPlayer = 'X';
let gameActive = true;

const winPatterns = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function updateStatus(message) {
  statusMessage.textContent = message;
}

function handleCellClick(event) {
  const cell = event.currentTarget;
  const index = Number(cell.dataset.index);

  if (!gameActive || boardState[index]) {
    return;
  }

  boardState[index] = currentPlayer;
  cell.textContent = currentPlayer;
  cell.classList.add(currentPlayer.toLowerCase());

  if (checkWinner()) {
    updateStatus(`${currentPlayer} wins!`);
    gameActive = false;
    return;
  }

  if (boardState.every(cell => cell)) {
    updateStatus('It’s a draw!');
    gameActive = false;
    return;
  }

  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  updateStatus(`${currentPlayer}'s turn`);
}

function checkWinner() {
  return winPatterns.some(pattern => {
    const [a, b, c] = pattern;
    return boardState[a] && boardState[a] === boardState[b] && boardState[a] === boardState[c];
  });
}

function showToast() {
  toastMessage.classList.add('visible');
  setTimeout(() => {
    toastMessage.classList.remove('visible');
  }, 2000);
}

function launchConfetti() {
  confettiContainer.innerHTML = '';
  const count = 16;

  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('span');
    const dx = Math.floor(Math.random() * 120 - 60);
    const startX = 50 + Math.random() * 10 - 5;
    const startY = 40 + Math.random() * 10 - 5;
    const delay = (i * 40) + 'ms';
    const size = 8 + Math.floor(Math.random() * 8);

    piece.className = 'confetti-piece';
    piece.style.setProperty('--dx', `${dx}px`);
    piece.style.width = `${size}px`;
    piece.style.height = `${size}px`;
    piece.style.left = `${startX}%`;
    piece.style.top = `${startY}%`;
    piece.style.animationDelay = delay;
    confettiContainer.appendChild(piece);
  }
}

function resetGame() {
  boardState.fill('');
  currentPlayer = 'X';
  gameActive = true;
  cells.forEach(cell => {
    cell.textContent = '';
    cell.classList.remove('x', 'o');
  });
  updateStatus('X goes first');
  showToast();
  launchConfetti();
}

cells.forEach(cell => cell.addEventListener('click', handleCellClick));
resetButton.addEventListener('click', resetGame);
