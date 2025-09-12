// Game state
const gameState = {
    players: [
        { id: 0, name: "Player 1", role: "boomer", position: 0, points: 2000, accomplishments: new Set(), trades: 0 },
        { id: 1, name: "Player 2", role: "genX", position: 6, points: 2000, accomplishments: new Set(), trades: 0 },
        { id: 2, name: "Player 3", role: "millennial", position: 12, points: 2000, accomplishments: new Set(), trades: 0 },
        { id: 3, name: "Player 4", role: "genZ", position: 18, points: 2000, accomplishments: new Set(), trades: 0 }
    ],
    currentPlayer: 0,
    diceRoll: 0,
    gameEnded: false,
    turnCount: 0
};

// Game constants
const generations = ['boomer', 'genX', 'millennial', 'genZ'];
const accomplishments = ['house', 'outfit', 'dating', 'influencer'];

// Board layout (24 spaces in clockwise order)
const boardSpaces = [
    'house', 'action', 'genZ_income', 'trade', 'action', 'house',
    'outfit', 'action', 'millennial_income', 'trade', 'action', 'outfit',
    'influencer', 'action', 'boomer_income', 'trade', 'action', 'influencer',
    'dating', 'action', 'genX_income', 'trade', 'action', 'dating'
];

// Accomplishment costs matrix
const accomplishmentCosts = {
    boomer: { house: 1000, outfit: 3500, dating: 2000, influencer: 5000 },
    genX: { house: 5000, outfit: 1000, dating: 3500, influencer: 2000 },
    millennial: { house: 2000, outfit: 5000, dating: 1000, influencer: 3500 },
    genZ: { house: 3500, outfit: 2000, dating: 5000, influencer: 1000 }
};

// Sample action cards
const actionCards = [
    {action: "Find a Princess Diana Beanie Baby", boomer: 0, genX: 200, millennial: 200, genZ: 0},
    {action: "Wear baggy jeans in public", boomer: -100, genX: 200, millennial: 0, genZ: 300},
    {action: "Cook a recipe you saw on TikTok", boomer: -200, genX: -100, millennial: 100, genZ: 300},
    {action: "Rent Titanic VHS at Blockbuster", boomer: 100, genX: 200, millennial: 100, genZ: 0},
    {action: "Sell your childhood home for a profit", boomer: 500, genX: 300, millennial: 100, genZ: 0},
    {action: "Show off your Rizz on Instagram", boomer: -200, genX: -100, millennial: 100, genZ: 400},
    {action: "Pay for a 4 year college", boomer: -100, genX: -200, millennial: -500, genZ: -500},
    {action: "Play Ms. Pacman at an arcade", boomer: -100, genX: 200, millennial: 100, genZ: 100},
    {action: "Operate a record player", boomer: 500, genX: 100, millennial: -200, genZ: -200},
    {action: "txtspk only for a whole convo", boomer: -200, genX: -100, millennial: 0, genZ: 300},
    {action: "Get a job right after high school", boomer: 500, genX: 300, millennial: 200, genZ: 100},
    {action: "Watch Seinfeld finale", boomer: 200, genX: 300, millennial: 100, genZ: 0},
    {action: "Say Hi to Tom from Myspace", boomer: -100, genX: -100, millennial: 300, genZ: 0},
    {action: "Watch Smosh Youtube videos", boomer: -100, genX: -100, millennial: 300, genZ: 200},
    {action: "Make a TikTok dance video", boomer: -100, genX: 0, millennial: 100, genZ: 500},
    {action: "Wear Crocs out in public", boomer: 400, genX: -100, millennial: -100, genZ: 400},
    {action: "Change a flat tire", boomer: 500, genX: 100, millennial: -100, genZ: -200},
    {action: "Have a Voice Call on a Discord server", boomer: -100, genX: 0, millennial: 100, genZ: 500},
    {action: "Attend Woodstock festival", boomer: 500, genX: 0, millennial: 0, genZ: 0},
    {action: "Rock out to Nirvana", boomer: 0, genX: 200, millennial: 100, genZ: 0}
];

// Initialize game board
function initializeBoard() {
    const board = document.getElementById('game-board');
    board.innerHTML = '';
    
    // Create board spaces in a square layout
    const positions = [
        // Top row (0-5)
        {row: 0, col: 1}, {row: 0, col: 2}, {row: 0, col: 3}, {row: 0, col: 4}, {row: 0, col: 5}, {row: 0, col: 6}, 
        // Right column (12-17)
        {row: 1, col: 7},
        {row: 2, col: 7},
        {row: 3, col: 7},
        {row: 4, col: 7},
        {row: 5, col: 7},
        {row: 6, col: 7},

        // Bottom row (18-23)
        {row: 7, col: 6}, {row: 7, col: 5}, {row: 7, col: 4}, {row: 7, col: 3}, {row: 7, col: 2}, {row: 7, col: 1},

        // Left column (6-11)
        {row: 6, col: 0}, 
        {row: 5, col: 0}, 
        {row: 4, col: 0}, 
        {row: 3, col: 0}, 
        {row: 2, col: 0}, 
        {row: 1, col: 0}, 
        
    ];
    
    for (let i = 0; i < 24; i++) {
        const space = document.createElement('div');
        space.className = 'board-space';
        space.id = `space-${i}`;
        space.style.gridRow = positions[i].row + 1;
        space.style.gridColumn = positions[i].col + 1;
        
        const spaceType = boardSpaces[i];
        space.classList.add(`space-${spaceType.split('_')[0]}`);
        
        // Add space content
        let content = '';
        let cost = '';
        
        if (spaceType === 'house') {
            content = '🏠 House';
            cost = `B:${accomplishmentCosts.boomer.house} X:${accomplishmentCosts.genX.house} M:${accomplishmentCosts.millennial.house} Z:${accomplishmentCosts.genZ.house}`;
        } else if (spaceType === 'outfit') {
            content = '👔 Outfit';
            cost = `B:${accomplishmentCosts.boomer.outfit} X:${accomplishmentCosts.genX.outfit} M:${accomplishmentCosts.millennial.outfit} Z:${accomplishmentCosts.genZ.outfit}`;
        } else if (spaceType === 'dating') {
            content = '💕 Dating';
            cost = `B:${accomplishmentCosts.boomer.dating} X:${accomplishmentCosts.genX.dating} M:${accomplishmentCosts.millennial.dating} Z:${accomplishmentCosts.genZ.dating}`;
        } else if (spaceType === 'influencer') {
            content = '📱 Influencer';
            cost = `B:${accomplishmentCosts.boomer.influencer} X:${accomplishmentCosts.genX.influencer} M:${accomplishmentCosts.millennial.influencer} Z:${accomplishmentCosts.genZ.influencer}`;
        } else if (spaceType === 'action') {
            content = '🎲 Action';
        } else if (spaceType === 'trade') {
            content = '🔄 Trade<br/>+500 pts';
        } else if (spaceType.includes('_income')) {
            const role = spaceType.split('_')[0];
            content = `💰 ${role}<br/>Income<br/>500 pts`;
        }
        
        space.innerHTML = `<div>${content}</div>${cost ? `<div class="space-cost">${cost}</div>` : ''}`;
        
        board.appendChild(space);
    }
        // Ensure board center is always visible and has a modal overlay
        const boardCenter = document.getElementById('board-center-display');
        boardCenter.innerHTML = '<div class="center-info"></div><div class="center-modal" style="display:none"></div>';
        boardCenter.style.display = 'flex';
    
    updateBoard();
}

// Update board display
function updateBoard() {
    // Clear all player tokens
    document.querySelectorAll('.player-token').forEach(token => token.remove());
    
    // Add player tokens
    gameState.players.forEach(player => {
        const space = document.getElementById(`space-${player.position}`);
        const token = document.createElement('div');
        token.className = `player-token token-${player.role}`;
        token.textContent = player.id + 1;
        
        // Position multiple tokens
        const existingTokens = space.querySelectorAll('.player-token').length;
        token.style.left = `${5 + existingTokens * 25}px`;
        token.style.top = '5px';
        
        space.appendChild(token);
    });
    
    // Update player panels
    gameState.players.forEach(player => {
        const panel = document.getElementById(`player-${player.id}`);
        panel.querySelector('.player-role').textContent = player.role.charAt(0).toUpperCase() + player.role.slice(1);
        panel.querySelector('.player-role').className = `player-role role-${player.role}`;
        panel.querySelector('.points').textContent = player.points;
        panel.querySelector('.trades').textContent = player.trades;
        
        // Update accomplishments
        const accomplishmentElements = panel.querySelectorAll('.accomplishment');
        accomplishments.forEach((acc, index) => {
            if (player.accomplishments.has(acc)) {
                accomplishmentElements[index].classList.add('owned');
            } else {
                accomplishmentElements[index].classList.remove('owned');
            }
        });
        
        // Highlight current player
        if (player.id === gameState.currentPlayer) {
            panel.classList.add('current-player');
        } else {
            panel.classList.remove('current-player');
        }
    });
    
    // Update turn info
    const currentPlayer = gameState.players[gameState.currentPlayer];
    document.getElementById('turn-info').textContent = `${currentPlayer.name}'s Turn (${currentPlayer.role})`;
        // Update board center info if no modal is active
        const boardCenter = document.getElementById('board-center-display');
        if (boardCenter) {
            const modal = boardCenter.querySelector('.center-modal');
            const info = boardCenter.querySelector('.center-info');
            if (modal && modal.style.display !== 'flex') {
                info.innerHTML = `<div style="text-align:center; font-size:1.2em; color:#333; padding:10px;">
                    <strong>Current Player:</strong> ${currentPlayer.name} (${currentPlayer.role})<br>
                    <strong>Points:</strong> ${currentPlayer.points}<br>
                    <strong>Turn:</strong> ${gameState.turnCount + 1}
                </div>`;
            }
        }
}

// Log action
function logAction(message) {
    const log = document.getElementById('action-log');
    log.innerHTML += `<div>${message}</div>`;
    log.scrollTop = log.scrollHeight;
}

// Roll dice
function rollDice() {
    if (gameState.gameEnded) return;
    
    const diceRoll = Math.floor(Math.random() * 6) + 1;
    gameState.diceRoll = diceRoll;
    document.getElementById('dice').textContent = diceRoll;
    
    // Move player
    const player = gameState.players[gameState.currentPlayer];
    const oldPosition = player.position;
    player.position = (player.position + diceRoll) % 24;
    
    logAction(`${player.name} rolled ${diceRoll} and moved from space ${oldPosition} to space ${player.position}`);
    
    // Handle space action
    handleSpaceAction(player);
    
    updateBoard();
    
    // Check for winner
    if (player.accomplishments.size === 4) {
        endGame(player);
        return;
    }
    
    // Next player
    gameState.currentPlayer = (gameState.currentPlayer + 1) % 4;
    gameState.turnCount++;
    
    updateBoard();
}

// Handle space actions
function handleSpaceAction(player) {
    const spaceType = boardSpaces[player.position];
    
    if (spaceType === 'action') {
        // Draw action card
        const card = actionCards[Math.floor(Math.random() * actionCards.length)];
        const points = card[player.role];
        player.points += points;
        logAction(`${player.name} drew "${card.action}" and ${points >= 0 ? 'gained' : 'lost'} ${Math.abs(points)} points`);
        
    } else if (spaceType.includes('_income')) {
        const incomeRole = spaceType.split('_')[0];
        if (incomeRole === player.role) {
            player.points += 500;
            logAction(`${player.name} landed on their income space and gained 500 points!`);
        } else {
            logAction(`${player.name} landed on ${incomeRole} income space (no bonus)`);
        }
        
    } else if (spaceType === 'trade') {
        // Show trade modal
        showTradeModal(player);
        
    } else if (accomplishments.includes(spaceType)) {
        // Check if can buy accomplishment
        if (!player.accomplishments.has(spaceType)) {
            const cost = accomplishmentCosts[player.role][spaceType];
            if (player.points >= cost) {
                showPurchaseModal(player, spaceType, cost);
            } else {
                logAction(`${player.name} can't afford ${spaceType} (costs ${cost}, has ${player.points})`);
            }
        } else {
            logAction(`${player.name} already owns ${spaceType}`);
        }
    }
    
    // Handle social security tax
    handleSocialSecurityTax(player);
}

// Handle social security tax
function handleSocialSecurityTax(player) {
    const playersOnSpace = gameState.players.filter(p => 
        p.position === player.position && p.id !== player.id
    );
    
    if (playersOnSpace.length > 0) {
        const roleHierarchy = { boomer: 0, genX: 1, millennial: 2, genZ: 3 };
        let totalTax = 0;
        
        playersOnSpace.forEach(otherPlayer => {
            const distance = roleHierarchy[otherPlayer.role] - roleHierarchy[player.role];
            if (distance > 0) {
                const tax = distance * 100;
                if (player.points >= tax) {
                    player.points -= tax;
                    otherPlayer.points += tax;
                    totalTax += tax;
                    logAction(`${player.name} paid ${tax} social security tax to ${otherPlayer.name}`);
                }
            }
        });
        
        if (totalTax === 0) {
            logAction(`${player.name} landed with other players but paid no social security tax`);
        }
    }
}

// Show trade modal
function showTradeModal(player) {
    const boardCenter = document.getElementById('board-center-display');
    const roles = ['boomer', 'genX', 'millennial', 'genZ'].filter(r => r !== player.role);
    
    boardCenter.innerHTML = `
        <div class="center-display-content">
            <h2>🔄 Trade Role</h2>
            <p>${player.name}, choose your new role and gain 500 points!</p>
            <div style="display: flex; gap: 10px; justify-content: center; margin: 20px 0;">
                ${roles.map(role => `
                    <button class="btn btn-primary" onclick="executeTrade('${role}')">
                        ${role.charAt(0).toUpperCase() + role.slice(1)}
                    </button>
                `).join('')}
            </div>
            <button class="btn" onclick="skipTrade()" style="background: #ccc;">Skip Trade</button>
        </div>
    `;
    boardCenter.style.display = 'flex';
}

// Execute trade
function executeTrade(newRole) {
    const player = gameState.players[gameState.currentPlayer];
    const oldRole = player.role;
    player.role = newRole;
    player.points += 500;
    player.trades++;
    
    logAction(`${player.name} traded from ${oldRole} to ${newRole} and gained 500 points!`);
    
    // Remove modal
    document.getElementById('board-center-display').style.display = 'none';
    updateBoard();
}

// Skip trade
function skipTrade() {
    const player = gameState.players[gameState.currentPlayer];
    logAction(`${player.name} chose not to trade`);
    
    // Remove modal
    document.getElementById('board-center-display').style.display = 'none';
}

// Show purchase modal
function showPurchaseModal(player, accomplishment, cost) {
    const boardCenter = document.getElementById('board-center-display');
    
    // Check if this is optimal price
    const allCosts = generations.map(role => accomplishmentCosts[role][accomplishment]);
    const minCost = Math.min(...allCosts);
    const isOptimal = cost === minCost;
    
    boardCenter.innerHTML = `
        <div class="center-display-content">
            <h2>🏆 Buy ${accomplishment.charAt(0).toUpperCase() + accomplishment.slice(1)}</h2>
            <p>${player.name}, you can buy this accomplishment for ${cost} points</p>
            <p>You have ${player.points} points</p>
            ${isOptimal ? 
                '<p style="color: green; font-weight: bold;">✨ OPTIMAL PRICE! ✨</p>' : 
                `<p style="color: orange;">⚠️ Not optimal (cheapest: ${minCost})</p>`
            }
            <div style="display: flex; gap: 10px; justify-content: center; margin: 20px 0;">
                <button class="btn btn-success" onclick="executePurchase('${accomplishment}', ${cost})">
                    Buy for ${cost}
                </button>
                <button class="btn" onclick="skipPurchase()" style="background: #ccc;">
                    Skip
                </button>
            </div>
        </div>
    `;
    boardCenter.style.display = 'flex';
}

// Execute purchase
function executePurchase(accomplishment, cost) {
    const player = gameState.players[gameState.currentPlayer];
    player.points -= cost;
    player.accomplishments.add(accomplishment);
    
    logAction(`${player.name} bought ${accomplishment} for ${cost} points! (${4 - player.accomplishments.size} remaining)`);
    
    // Remove modal
    document.getElementById('board-center-display').style.display = 'none';
    updateBoard();
    
    // Check for winner
    if (player.accomplishments.size === 4) {
        setTimeout(() => endGame(player), 500);
    }
}

// Skip purchase
function skipPurchase() {
    const player = gameState.players[gameState.currentPlayer];
    logAction(`${player.name} chose not to buy`);
    
    // Remove modal
    document.getElementById('board-center-display').style.display = 'none';
}

// End game
function endGame(winner) {
    gameState.gameEnded = true;
    
    const boardCenter = document.getElementById('board-center-display');
    
    // Calculate winner's strategy efficiency
    const totalCost = Array.from(winner.accomplishments).reduce((sum, acc) => {
        return sum + accomplishmentCosts[winner.role][acc];
    }, 0);
    const tradeBonus = winner.trades * 500;
    const netCost = totalCost - tradeBonus;
    const efficiency = ((2500 / netCost) * 100).toFixed(0);
    
    boardCenter.innerHTML = `
        <div class="center-display-content">
            <div class="winner-title">🎉 WINNER! 🎉</div>
            <h2>${winner.name} wins as ${winner.role}!</h2>
            <p><strong>Game Statistics:</strong></p>
            <p>Turns played: ${gameState.turnCount}</p>
            <p>Final points: ${winner.points}</p>
            <p>Trades made: ${winner.trades}</p>
            <p>Net accomplishment cost: ${netCost}</p>
            <p>Strategy efficiency: ${efficiency}% of optimal</p>
            <p style="margin-top: 20px; font-size: 0.9em; color: #666;">
                ${netCost <= 3000 ? '🌟 Excellent trading strategy!' : 
                  netCost <= 6000 ? '👍 Good use of trading!' :
                  '💡 Try more strategic trading next time!'}
            </p>
            <button class="btn btn-primary" onclick="resetGame()">Play Again</button>
        </div>
    `;
    
    boardCenter.style.display = 'flex';
}

// Reset game
function resetGame() {
    gameState.players.forEach((player, index) => {
        player.role = generations[index];
        player.position = index * 6;
        player.points = 2000;
        player.accomplishments.clear();
        player.trades = 0;
    });
    
    gameState.currentPlayer = 0;
    gameState.diceRoll = 0;
    gameState.gameEnded = false;
    gameState.turnCount = 0;
    
    document.getElementById('dice').textContent = '?';
    document.getElementById('action-log').innerHTML = 'Game started! Each player begins with 2000 points.';
    document.getElementById('board-center-display').style.display = 'none';
    
    updateBoard();
}

// Auto play
function autoPlay() {
    if (gameState.gameEnded) return;
    
    const interval = setInterval(() => {
        if (gameState.gameEnded) {
            clearInterval(interval);
            return;
        }
        
        // Auto-dismiss any modals with optimal choices
        const boardCenter = document.getElementById('board-center-display');
        if (boardCenter.style.display === 'flex') {
            // Auto-buy if optimal price, skip if not
            const buyButton = boardCenter.querySelector('.btn-success');
            const skipButton = boardCenter.querySelector('.btn[onclick="skipPurchase()"]');
            const tradeButton = boardCenter.querySelector('.btn-primary[onclick*="executeTrade"]');
            
            if (buyButton && boardCenter.innerHTML.includes('OPTIMAL PRICE')) {
                buyButton.click();
            } else if (skipButton) {
                skipButton.click();
            } else if (tradeButton) {
                // Choose trade based on needed accomplishments
                const player = gameState.players[gameState.currentPlayer];
                const neededAccomplishments = accomplishments.filter(acc => !player.accomplishments.has(acc));
                
                if (neededAccomplishments.length > 0) {
                    // Find best role for cheapest needed accomplishment
                    let bestRole = 'boomer';
                    let minCost = Infinity;
                    
                    neededAccomplishments.forEach(acc => {
                        generations.forEach(role => {
                            if (role !== player.role && accomplishmentCosts[role][acc] < minCost) {
                                minCost = accomplishmentCosts[role][acc];
                                bestRole = role;
                            }
                        });
                    });
                    
                    // Click the button for the best role
                    const bestButton = boardCenter.querySelector(`[onclick="executeTrade('${bestRole}')"]`);
                    if (bestButton) {
                        bestButton.click();
                    } else {
                        tradeButton.click();
                    }
                } else {
                    // Skip trade if no accomplishments needed
                    boardCenter.querySelector('.btn[onclick="skipTrade()"]').click();
                }
            }
            
            return;
        }
        
        rollDice();
    }, 1000);
}

// Event listeners
document.getElementById('roll-btn').addEventListener('click', rollDice);
document.getElementById('auto-play').addEventListener('click', autoPlay);
document.getElementById('reset-game').addEventListener('click', resetGame);

// Initialize game
initializeBoard();
