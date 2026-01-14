// Player-specific game logic
document.addEventListener('DOMContentLoaded', () => {
    // Initialize the game
    initializeGame();
    
    // Connect to WebSocket server
    bingoClient.connect();
    
    // Extend client methods
    bingoClient.updateGameDisplay = function(state) {
        updateBoard(state);
        updatePlayerInfo(state);
    };
    
    bingoClient.handleNumberCalled = function(number) {
        displayCalledNumber(number);
        checkForMatches(number);
    };
    
    bingoClient.handleWinnerDeclared = function(winner) {
        showWinnerNotification(winner);
    };
    
    bingoClient.handleGameStarted = function() {
        resetBoard();
        showNotification('ጨዋታ ጀምሯል!', 'success');
    };
    
    bingoClient.handleGameEnded = function() {
        showNotification('ጨዋታ አልቋል!', 'info');
        disableBoard();
    };
});

function initializeGame() {
    // Check for saved player data
    const savedName = localStorage.getItem('player_name');
    const savedPhone = localStorage.getItem('player_phone');
    
    if (!savedName || !savedPhone) {
        showRegistrationForm();
    } else {
        showGameBoard();
    }
}

function showRegistrationForm() {
    const container = document.getElementById('gameContainer');
    
    container.innerHTML = `
        <div class="border-container">
            <div class="main-container">
                <div class="page-border green"></div>
                <div class="page-border yellow"></div>
                <div class="page-border red"></div>
                
                <div class="registration-container">
                    <div class="registration-header">
                        <h1 class="amharic-text">አሰፋ ዲጂታል ቢንጎ</h1>
                        <p class="amharic-text">ለመጫወት እባክዎ ይመዝገቡ</p>
                    </div>
                    
                    <form id="registrationForm" class="registration-form">
                        <div class="form-group">
                            <label for="playerName" class="amharic-text">ስም</label>
                            <input type="text" id="playerName" required 
                                   placeholder="ሙሉ ስም" class="form-control">
                        </div>
                        
                        <div class="form-group">
                            <label for="playerPhone" class="amharic-text">ስልክ</label>
                            <input type="tel" id="playerPhone" required 
                                   placeholder="0918203416" class="form-control">
                        </div>
                        
                        <div class="form-group">
                            <label for="playerStake" class="amharic-text">ውርርድ መጠን</label>
                            <select id="playerStake" required class="form-control">
                                <option value="">ይምረጡ</option>
                                <option value="25">25 ብር</option>
                                <option value="50">50 ብር</option>
                                <option value="100">100 ብር</option>
                                <option value="200">200 ብር</option>
                                <option value="500">500 ብር</option>
                                <option value="1000">1000 ብር</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="boardType" class="amharic-text">የቦርድ ዓይነት</label>
                            <select id="boardType" required class="form-control">
                                <option value="">ይምረጡ</option>
                                <option value="75ball">75-ቢንጎ</option>
                                <option value="90ball">90-ቢንጎ</option>
                                <option value="50ball">50-ቢንጎ</option>
                                <option value="pattern">ንድፍ ቢንጎ</option>
                            </select>
                        </div>
                        
                        <button type="submit" class="btn btn-success amharic-text">
                            ይመዝገቡ እና ይጫወቱ
                        </button>
                    </form>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('registrationForm').onsubmit = function(e) {
        e.preventDefault();
        
        const name = document.getElementById('playerName').value;
        const phone = document.getElementById('playerPhone').value;
        const stake = document.getElementById('playerStake').value;
        const boardType = document.getElementById('boardType').value;
        
        // Save to localStorage
        localStorage.setItem('player_name', name);
        localStorage.setItem('player_phone', phone);
        localStorage.setItem('player_stake', stake);
        localStorage.setItem('player_board_type', boardType);
        
        // Send player info to server
        bingoClient.send({
            type: 'player_register',
            name: name,
            phone: phone,
            stake: parseInt(stake),
            boardType: boardType
        });
        
        showGameBoard();
    };
}

function showGameBoard() {
    const playerName = localStorage.getItem('player_name');
    const boardType = localStorage.getItem('player_board_type') || '75ball';
    
    const container = document.getElementById('gameContainer');
    
    container.innerHTML = `
        <div class="border-container">
            <div class="main-container">
                <div class="page-border green"></div>
                <div class="page-border yellow"></div>
                <div class="page-border red"></div>
                
                <div class="game-interface">
                    <div class="game-header">
                        <div class="player-info">
                            <span class="amharic-text">ተጫዋች:</span>
                            <strong>${playerName}</strong>
                        </div>
                        <div class="game-info">
                            <span class="amharic-text">ውርርድ:</span>
                            <strong>${localStorage.getItem('player_stake')} ብር</strong>
                        </div>
                    </div>
                    
                    <div class="game-board-container" id="boardContainer">
                        <!-- Board will be generated here -->
                    </div>
                    
                    <div class="game-controls">
                        <button id="claimWinBtn" class="btn btn-success amharic-text">
                            አሸናፊ ናለሁ!
                        </button>
                        <button id="refreshBtn" class="btn btn-secondary amharic-text">
                            እድሳት
                        </button>
                        <button id="helpBtn" class="btn btn-info amharic-text">
                            እርዳታ
                        </button>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="called-numbers-container" id="calledNumbers">
            <!-- Called numbers will appear here -->
        </div>
    `;
    
    // Generate game board
    generateBoard(boardType);
    
    // Set up event listeners
    document.getElementById('claimWinBtn').onclick = claimWin;
    document.getElementById('refreshBtn').onclick = () => location.reload();
    document.getElementById('helpBtn').onclick = showHelp;
}

function generateBoard(type) {
    const container = document.getElementById('boardContainer');
    container.innerHTML = '';
    
    switch(type) {
        case '75ball':
            generate75BallBoard();
            break;
        case '90ball':
            generate90BallBoard();
            break;
        case '50ball':
            generate50BallBoard();
            break;
        case 'pattern':
            generatePatternBoard();
            break;
    }
}

function generate75BallBoard() {
    const container = document.getElementById('boardContainer');
    
    // Create BINGO headers
    const headers = document.createElement('div');
    headers.className = 'board-headers';
    'BINGO'.split('').forEach(letter => {
        const header = document.createElement('div');
        header.className = 'board-header';
        header.textContent = letter;
        headers.appendChild(header);
    });
    container.appendChild(headers);
    
    // Create board grid
    const grid = document.createElement('div');
    grid.className = 'board-grid';
    grid.id = 'bingoGrid';
    
    // Generate numbers for each column
    const columns = [
        generateColumnNumbers(1, 15, 5),
        generateColumnNumbers(16, 30, 5),
        generateColumnNumbers(31, 45, 5),
        generateColumnNumbers(46, 60, 5),
        generateColumnNumbers(61, 75, 5)
    ];
    
    // Create cells
    for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5; col++) {
            const cell = document.createElement('div');
            cell.className = 'board-cell';
            
            if (row === 2 && col === 2) {
                cell.textContent = 'FREE';
                cell.classList.add('free-cell');
            } else {
                const number = columns[col][row];
                cell.textContent = number;
                cell.dataset.number = number;
                cell.dataset.row = row;
                cell.dataset.col = col;
                cell.onclick = () => markCell(cell);
            }
            
            grid.appendChild(cell);
        }
    }
    
    container.appendChild(grid);
}

function generateColumnNumbers(min, max, count) {
    const numbers = new Set();
    while (numbers.size < count) {
        numbers.add(Math.floor(Math.random() * (max - min + 1)) + min);
    }
    return Array.from(numbers).sort((a, b) => a - b);
}

function markCell(cell) {
    if (!cell.classList.contains('free-cell')) {
        cell.classList.toggle('marked');
        
        const number = parseInt(cell.dataset.number);
        if (cell.classList.contains('marked')) {
            addMarkedNumber(number);
        } else {
            removeMarkedNumber(number);
        }
    }
}

function addMarkedNumber(number) {
    let markedNumbers = JSON.parse(localStorage.getItem('marked_numbers') || '[]');
    markedNumbers.push(number);
    localStorage.setItem('marked_numbers', JSON.stringify(markedNumbers));
}

function removeMarkedNumber(number) {
    let markedNumbers = JSON.parse(localStorage.getItem('marked_numbers') || '[]');
    markedNumbers = markedNumbers.filter(n => n !== number);
    localStorage.setItem('marked_numbers', JSON.stringify(markedNumbers));
}

function displayCalledNumber(number) {
    const container = document.getElementById('calledNumbers');
    
    const numberElement = document.createElement('div');
    numberElement.className = 'called-number';
    numberElement.textContent = number;
    
    container.appendChild(numberElement);
    container.scrollLeft = container.scrollWidth;
}

function checkForMatches(number) {
    const cells = document.querySelectorAll('.board-cell[data-number]');
    cells.forEach(cell => {
        if (parseInt(cell.dataset.number) === number) {
            cell.classList.add('matched');
            markCell(cell);
        }
    });
}

function claimWin() {
    if (!bingoClient.gameState || bingoClient.gameState.status !== 'playing') {
        showNotification('ጨዋታ አልተጀመረም!', 'error');
        return;
    }
    
    const markedNumbers = JSON.parse(localStorage.getItem('marked_numbers') || '[]');
    const playerName = localStorage.getItem('player_name');
    
    bingoClient.send({
        type: 'claim_win',
        playerId: bingoClient.playerId,
        playerName: playerName,
        markedNumbers: markedNumbers,
        boardType: localStorage.getItem('player_board_type')
    });
}

function showWinnerNotification(winner) {
    const notification = document.createElement('div');
    notification.className = 'winner-notification';
    notification.innerHTML = `
        <div class="winner-content">
            <h2 class="amharic-text">🎉 ቢንጎ! 🎉</h2>
            <p class="amharic-text">አሸናፊ: ${winner.name}</p>
            <p class="amharic-text">ሽልማት: ${winner.amount} ብር</p>
            <p class="amharic-text">ያሸነፈው ንድፍ: ${winner.pattern}</p>
            <button onclick="this.parentElement.parentElement.remove()" 
                    class="btn btn-success amharic-text">
                እሺ
            </button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 10 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 10000);
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <p class="amharic-text">${message}</p>
        <button onclick="this.parentElement.remove()" 
                class="btn btn-sm btn-secondary">
            እሺ
        </button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

function showHelp() {
    const helpContent = `
        <div class="help-modal">
            <h3 class="amharic-text">የጨዋታ መመሪያ</h3>
            <ol class="amharic-text">
                <li>ቁጥሮች በራስ-ሰር ይጠራሉ (ሁለ 7 ሰከንድ)</li>
                <li>የተጠራው ቁጥር በሰንጠረዥህ ላይ ካለ ምልክት አድርግ</li>
                <li>ንድፍ ሙሉ ከሆነ "አሸናፊ ናለሁ!" ቁልፉን ይንኩ</li>
                <li>መሃል ሕዋስ (FREE) ሁልጊዜ የተሸነፈ ነው</li>
                <li>የማሸነፍ ንድፎች: ረድፍ, አምድ, ዲያግናል, ሙሉ ቤት</li>
            </ol>
            <button onclick="this.parentElement.parentElement.remove()" 
                    class="btn btn-success amharic-text">
                እሺ
            </button>
        </div>
    `;
    
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = helpContent;
    document.body.appendChild(modal);
}

// Add CSS for modals and notifications
const style = document.createElement('style');
style.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        padding: 15px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        max-width: 300px;
    }
    
    .notification.error {
        border-left: 4px solid #dc3545;
    }
    
    .notification.success {
        border-left: 4px solid #28a745;
    }
    
    .notification.info {
        border-left: 4px solid #0dcaf0;
    }
    
    .winner-notification {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #ffd700, #ff9800);
        padding: 30px;
        border-radius: 15px;
        text-align: center;
        z-index: 10000;
        animation: bounceIn 0.5s;
    }
    
    .modal-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
    }
    
    .help-modal {
        background: white;
        padding: 30px;
        border-radius: 10px;
        max-width: 500px;
        width: 90%;
        color: #333;
    }
    
    @keyframes bounceIn {
        0% { transform: translate(-50%, -50%) scale(0.3); }
        50% { transform: translate(-50%, -50%) scale(1.05); }
        100% { transform: translate(-50%, -50%) scale(1); }
    }
`;
document.head.appendChild(style);