// Candy Crush Game - Mobile Responsive with Touch & Drag Support
const ROWS = 9;
const COLS = 9;
const CANDY_TYPES = 6;

const CANDY_IMAGES = {
    1: 'red.png',
    2: 'orange.png',
    3: 'purple.png',
    4: 'yellow.png',
    5: 'green.png',
    6: 'blue.png'
};

let board = [];
let score = 0;
let moves = 15;
let level = 1;
let processing = false;

// Touch/Drag variables
let draggedTile = null;
let draggedRow = null;
let draggedCol = null;
let touchStartX = 0;
let touchStartY = 0;

let bgMusic = null;
let matchSound = null;

const boardEl = document.getElementById('board');
const scoreEl = document.getElementById('score');
const movesEl = document.getElementById('moves');
const levelEl = document.getElementById('level');

// Initialize game
function init() {
    bgMusic = document.getElementById('bgMusic');
    matchSound = document.getElementById('matchSound');
    
    if (bgMusic) {
        bgMusic.volume = 0.2;
        document.body.addEventListener('touchstart', function playMusicOnFirstTouch() {
            if (bgMusic && bgMusic.paused) {
                bgMusic.play().catch(e => console.log('Music:', e));
            }
            document.body.removeEventListener('touchstart', playMusicOnFirstTouch);
        });
        document.body.addEventListener('click', function playMusicOnFirstClick() {
            if (bgMusic && bgMusic.paused) {
                bgMusic.play().catch(e => console.log('Music:', e));
            }
            document.body.removeEventListener('click', playMusicOnFirstClick);
        });
    }
    
    createBoard();
    fillRandom();
    removeAllMatches();
    render();
    updateUI();
}

function playMatchEffect() {
    if (matchSound) {
        matchSound.currentTime = 0;
        matchSound.play().catch(e => console.log('Sound:', e));
    }
}

function createBoard() {
    board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
}

function fillRandom() {
    for (let i = 0; i < ROWS; i++) {
        for (let j = 0; j < COLS; j++) {
            board[i][j] = Math.floor(Math.random() * CANDY_TYPES) + 1;
        }
    }
}

function getMatches() {
    const matches = [];
    const seen = new Set();
    
    for (let i = 0; i < ROWS; i++) {
        let count = 1;
        for (let j = 0; j < COLS; j++) {
            if (j + 1 < COLS && board[i][j] !== 0 && board[i][j] === board[i][j + 1]) {
                count++;
            } else {
                if (count >= 3) {
                    for (let k = 0; k < count; k++) {
                        const key = `${i},${j - k}`;
                        if (!seen.has(key)) {
                            seen.add(key);
                            matches.push({row: i, col: j - k});
                        }
                    }
                }
                count = 1;
            }
        }
    }
    
    for (let j = 0; j < COLS; j++) {
        let count = 1;
        for (let i = 0; i < ROWS; i++) {
            if (i + 1 < ROWS && board[i][j] !== 0 && board[i][j] === board[i + 1][j]) {
                count++;
            } else {
                if (count >= 3) {
                    for (let k = 0; k < count; k++) {
                        const key = `${i - k},${j}`;
                        if (!seen.has(key)) {
                            seen.add(key);
                            matches.push({row: i - k, col: j});
                        }
                    }
                }
                count = 1;
            }
        }
    }
    
    return matches;
}

function isValidSwap(r1, c1, r2, c2) {
    const temp = board[r1][c1];
    board[r1][c1] = board[r2][c2];
    board[r2][c2] = temp;
    const matches = getMatches();
    const temp2 = board[r1][c1];
    board[r1][c1] = board[r2][c2];
    board[r2][c2] = temp2;
    return matches.length > 0;
}

function removeMatches(matches) {
    for (let m of matches) {
        board[m.row][m.col] = 0;
    }
}

function applyGravity() {
    for (let j = 0; j < COLS; j++) {
        const col = [];
        for (let i = ROWS - 1; i >= 0; i--) {
            if (board[i][j] !== 0) {
                col.push(board[i][j]);
            }
        }
        while (col.length < ROWS) col.push(0);
        col.reverse();
        for (let i = 0; i < ROWS; i++) {
            board[i][j] = col[i];
        }
    }
}

function fillEmpty() {
    for (let i = 0; i < ROWS; i++) {
        for (let j = 0; j < COLS; j++) {
            if (board[i][j] === 0) {
                board[i][j] = Math.floor(Math.random() * CANDY_TYPES) + 1;
            }
        }
    }
}

async function removeAllMatches() {
    let found = true;
    let iter = 0;
    while (found && iter < 20) {
        const matches = getMatches();
        if (matches.length > 0) {
            removeMatches(matches);
            applyGravity();
            fillEmpty();
            found = true;
        } else {
            found = false;
        }
        iter++;
    }
    render();
}

async function processMatches() {
    let found = true;
    let iter = 0;
    while (found && iter < 15) {
        const matches = getMatches();
        if (matches.length > 0) {
            score += matches.length * 10;
            updateUI();
            await animateMatches(matches);
            removeMatches(matches);
            applyGravity();
            render();
            await delay(80);
            fillEmpty();
            render();
            await delay(80);
            found = true;
        } else {
            found = false;
        }
        iter++;
    }
}

async function animateMatches(matches) {
    const cells = document.querySelectorAll('.candy');
    for (let m of matches) {
        const idx = m.row * COLS + m.col;
        if (cells[idx]) cells[idx].classList.add('pop');
    }
    await delay(150);
    for (let m of matches) {
        const idx = m.row * COLS + m.col;
        if (cells[idx]) cells[idx].classList.remove('pop');
    }
}

// ============ MOBILE TOUCH + DRAG & DROP ============

function onDragStart(event, row, col) {
    if (processing) {
        event.preventDefault();
        return false;
    }
    
    draggedTile = event.target;
    draggedRow = row;
    draggedCol = col;
    
    if (event.dataTransfer) {
        event.dataTransfer.setData('text/plain', `${row},${col}`);
        event.dataTransfer.effectAllowed = 'move';
    }
    
    draggedTile.classList.add('dragging');
}

function onDragOver(event) {
    event.preventDefault();
    if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
    }
}

async function onDrop(event, targetRow, targetCol) {
    event.preventDefault();
    
    if (processing) {
        return;
    }
    
    if (draggedTile) {
        draggedTile.classList.remove('dragging');
    }
    
    if (draggedRow === targetRow && draggedCol === targetCol) {
        draggedTile = null;
        draggedRow = null;
        draggedCol = null;
        return;
    }
    
    const isAdjacent = (Math.abs(draggedRow - targetRow) + Math.abs(draggedCol - targetCol)) === 1;
    
    if (!isAdjacent) {
        const targetTile = event.target;
        if (targetTile) {
            targetTile.classList.add('shake');
            setTimeout(() => targetTile.classList.remove('shake'), 300);
        }
        draggedTile = null;
        draggedRow = null;
        draggedCol = null;
        return;
    }
    
    processing = true;
    await performSwapAndMatch(draggedRow, draggedCol, targetRow, targetCol);
    processing = false;
    draggedTile = null;
    draggedRow = null;
    draggedCol = null;
}

// Mobile touch events for drag
function onTouchStart(event, row, col) {
    if (processing) return;
    
    const touch = event.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    
    draggedTile = event.target;
    draggedRow = row;
    draggedCol = col;
    draggedTile.classList.add('dragging');
}

function onTouchMove(event) {
    if (!draggedTile || processing) return;
    event.preventDefault();
}

async function onTouchEnd(event, targetRow, targetCol) {
    if (!draggedTile || processing) {
        if (draggedTile) draggedTile.classList.remove('dragging');
        draggedTile = null;
        return;
    }
    
    draggedTile.classList.remove('dragging');
    
    if (draggedRow === targetRow && draggedCol === targetCol) {
        draggedTile = null;
        draggedRow = null;
        draggedCol = null;
        return;
    }
    
    const isAdjacent = (Math.abs(draggedRow - targetRow) + Math.abs(draggedCol - targetCol)) === 1;
    
    if (!isAdjacent) {
        const targetTile = event.target;
        if (targetTile) {
            targetTile.classList.add('shake');
            setTimeout(() => targetTile.classList.remove('shake'), 300);
        }
        draggedTile = null;
        draggedRow = null;
        draggedCol = null;
        return;
    }
    
    processing = true;
    await performSwapAndMatch(draggedRow, draggedCol, targetRow, targetCol);
    processing = false;
    draggedTile = null;
    draggedRow = null;
    draggedCol = null;
}

async function performSwapAndMatch(r1, c1, r2, c2) {
    if (isValidSwap(r1, c1, r2, c2)) {
        const temp = board[r1][c1];
        board[r1][c1] = board[r2][c2];
        board[r2][c2] = temp;
        render();
        
        moves--;
        updateUI();
        playMatchEffect();
        await processMatches();
        
        if (moves <= 0) {
            nextLevel();
        }
    } else {
        const idx1 = r1 * COLS + c1;
        const idx2 = r2 * COLS + c2;
        const cells = document.querySelectorAll('.candy');
        if (cells[idx1]) cells[idx1].classList.add('shake');
        if (cells[idx2]) cells[idx2].classList.add('shake');
        await delay(250);
        if (cells[idx1]) cells[idx1].classList.remove('shake');
        if (cells[idx2]) cells[idx2].classList.remove('shake');
    }
}

function nextLevel() {
    level++;
    moves = 15 + Math.floor(level / 2);
    updateUI();
    
    for (let i = 0; i < ROWS; i++) {
        for (let j = 0; j < COLS; j++) {
            board[i][j] = 0;
        }
    }
    fillRandom();
    removeAllMatches();
    render();
    
    const msg = document.createElement('div');
    msg.textContent = `✨ LEVEL ${level}! ✨`;
    msg.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:black;color:gold;padding:15px 30px;border-radius:30px;font-size:24px;font-weight:bold;z-index:1000;border:2px solid gold;white-space:nowrap;';
    document.body.appendChild(msg);
    setTimeout(() => msg.remove(), 2000);
}

function updateUI() {
    scoreEl.textContent = score;
    movesEl.textContent = moves;
    levelEl.textContent = level;
}

function render() {
    boardEl.innerHTML = '';
    boardEl.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
    
    for (let i = 0; i < ROWS; i++) {
        for (let j = 0; j < COLS; j++) {
            const val = board[i][j];
            const img = document.createElement('img');
            img.src = `images/${CANDY_IMAGES[val]}`;
            img.className = 'candy';
            img.setAttribute('data-row', i);
            img.setAttribute('data-col', j);
            
            // Mouse events (for desktop)
            img.draggable = true;
            img.addEventListener('dragstart', (e) => onDragStart(e, i, j));
            img.addEventListener('dragend', (e) => {
                if (draggedTile) draggedTile.classList.remove('dragging');
            });
            img.addEventListener('dragover', onDragOver);
            img.addEventListener('drop', (e) => onDrop(e, i, j));
            
            // Touch events (for mobile)
            img.addEventListener('touchstart', (e) => {
                e.preventDefault();
                onTouchStart(e, i, j);
            });
            img.addEventListener('touchmove', onTouchMove);
            img.addEventListener('touchend', (e) => onTouchEnd(e, i, j));
            
            boardEl.appendChild(img);
        }
    }
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Start game
window.addEventListener('load', init);