// Game state
let autoPlayInterval = null;
let autoPlayActive = false;
// Configurable values
let config = {
    initialPurse: 2000,
    incomeAmount: 500,
    tradeBonus: 500
};

const gameState = {
    players: [
        { id: 0, name: "Player 1", role: "boomer", position: 0, points: config.initialPurse, accomplishments: new Set(), trades: 0, strategy: "human", active: true },
        { id: 1, name: "Player 2", role: "genX", position: 6, points: config.initialPurse, accomplishments: new Set(), trades: 0, strategy: "human", active: true },
        { id: 2, name: "Player 3", role: "millennial", position: 12, points: config.initialPurse, accomplishments: new Set(), trades: 0, strategy: "human", active: true },
        { id: 3, name: "Player 4", role: "genZ", position: 18, points: config.initialPurse, accomplishments: new Set(), trades: 0, strategy: "human", active: true }
    ],
    currentPlayer: 0,
    diceRoll: 0,
    gameEnded: false,
    turnCount: 1, // Start at turn 1
    logEntries: [], // Store structured log entries for table and CSV
    serialNo: 1 // Serial number for log entries in current turn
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
    
    // Add player tokens for active players only
    gameState.players.forEach(player => {
        if (!player.active) return;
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
    // Ensure points never negative
    if (player.points < 0) player.points = 0;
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
        // Dim inactive player panels
        if (!player.active) {
            panel.classList.add('inactive-player');
        } else {
            panel.classList.remove('inactive-player');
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
// Tabular log: expanded fields for full reproduction
function logAction({
    playerId, roll, action, from, to, detail, pointsChange, bankBalance,
    tradeWith, tradeOldRole, tradeNewRole,
    purchaseItem, purchaseCost, purchaseOptimal,
    forfeit, skip, extra
}) {
    // Store entry for CSV
    const serial = `${gameState.turnCount}.${gameState.serialNo}`;
    gameState.logEntries.push({
        serial,
        playerId, roll, action, from, to, detail, pointsChange, bankBalance,
        tradeWith, tradeOldRole, tradeNewRole,
        purchaseItem, purchaseCost, purchaseOptimal,
        forfeit, skip, extra
    });
    // Add row to table
    const logTable = document.getElementById('action-log-table');
    if (logTable) {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${serial}</td>
            <td>${playerId !== undefined ? playerId + 1 : ''}</td>
            <td>${roll !== undefined ? roll : ''}</td>
            <td>${action || ''}</td>
            <td>${from !== undefined ? from : ''}</td>
            <td>${to !== undefined ? to : ''}</td>
            <td>${detail || ''}</td>
            <td>${pointsChange !== undefined ? pointsChange : ''}</td>
            <td>${bankBalance !== undefined ? bankBalance : ''}</td>
            <td>${tradeWith !== undefined ? tradeWith : ''}</td>
            <td>${tradeOldRole !== undefined ? tradeOldRole : ''}</td>
            <td>${tradeNewRole !== undefined ? tradeNewRole : ''}</td>
            <td>${purchaseItem !== undefined ? purchaseItem : ''}</td>
            <td>${purchaseCost !== undefined ? purchaseCost : ''}</td>
            <td>${purchaseOptimal !== undefined ? purchaseOptimal : ''}</td>
            <td>${forfeit !== undefined ? forfeit : ''}</td>
            <td>${skip !== undefined ? skip : ''}</td>
            <td>${extra !== undefined ? extra : ''}</td>
        `;
        logTable.appendChild(row);
        // Auto-scroll to bottom (for table inside scrollable div)
        if (logTable.parentElement && logTable.parentElement.scrollHeight > 0) {
            logTable.parentElement.scrollTop = logTable.parentElement.scrollHeight;
        } else {
            logTable.scrollTop = logTable.scrollHeight;
        }
    }
}

// Roll dice
function getNextActivePlayer(currentIdx) {
    for (let i = 1; i <= 4; i++) {
        const idx = (currentIdx + i) % 4;
        if (gameState.players[idx].active) return idx;
    }
    return -1; // No active players
}

function rollDice() {
    if (gameState.gameEnded) return;
    // Always set currentPlayer to next active if inactive
    if (!gameState.players[gameState.currentPlayer].active) {
        const nextIdx = getNextActivePlayer(gameState.currentPlayer);
        if (nextIdx === -1) return; // No active players
        gameState.currentPlayer = nextIdx;
    }
    const diceRoll = Math.floor(Math.random() * 6) + 1;
    gameState.diceRoll = diceRoll;
    document.getElementById('dice').textContent = diceRoll;
    // Move player
    const player = gameState.players[gameState.currentPlayer];
    const oldPosition = player.position;
    player.position = (player.position + diceRoll) % 24;
    logAction({
        playerId: player.id,
        roll: diceRoll,
        action: 'move',
        from: oldPosition,
        to: player.position,
        detail: '',
        pointsChange: '',
        bankBalance: player.points
    });
    // Handle space action
    handleSpaceAction(player);
    updateBoard();
    // Check for winner
    if (player.accomplishments.size === 4) {
        endGame(player);
        return;
    }
    // Next player (skip inactive)
    const next = getNextActivePlayer(gameState.currentPlayer);
    if (next === -1) return; // No active players
    gameState.currentPlayer = next;
    gameState.serialNo++;
    // If all active players have played, increment turn number and reset serialNo
    if (gameState.currentPlayer === getFirstActivePlayer()) {
        gameState.turnCount++;
        gameState.serialNo = 1;
    }
    updateBoard();
}

function getFirstActivePlayer() {
    for (let i = 0; i < 4; i++) {
        if (gameState.players[i].active) return i;
    }
    return 0;
}

// Handle space actions
function handleSpaceAction(player) {
    const spaceType = boardSpaces[player.position];
    
    if (spaceType === 'action') {
        // Draw action card
        const card = actionCards[Math.floor(Math.random() * actionCards.length)];
        const points = card[player.role];
        if (points < 0 && player.points < Math.abs(points)) {
            logAction({
                playerId: player.id,
                roll: '',
                action: 'action_card',
                from: '',
                to: '',
                detail: `${card.action} (forfeit)`,
                pointsChange: 0,
                bankBalance: player.points
            });
        } else {
            player.points += points;
            logAction({
                playerId: player.id,
                roll: '',
                action: 'action_card',
                from: '',
                to: '',
                detail: card.action,
                pointsChange: points,
                bankBalance: player.points
            });
        }
    } else if (spaceType.includes('_income')) {
        const incomeRole = spaceType.split('_')[0];
        if (incomeRole === player.role) {
            player.points += config.incomeAmount;
            if (player.points < 0) player.points = 0;
            logAction({
                playerId: player.id,
                roll: '',
                action: 'income',
                from: '',
                to: '',
                detail: `${incomeRole} income`,
                pointsChange: config.incomeAmount,
                bankBalance: player.points
            });
        } else {
            logAction({
                playerId: player.id,
                roll: '',
                action: 'income',
                from: '',
                to: '',
                detail: `${incomeRole} income (no bonus)`,
                pointsChange: 0,
                bankBalance: player.points
            });
        }
    } else if (spaceType === 'trade') {
        // Show trade modal
        showTradeModal(player);
    } else if (accomplishments.includes(spaceType)) {
        // New rule: allow purchase of any accomplishment
        const available = accomplishments.filter(acc => !player.accomplishments.has(acc));
        if (available.length === 0) {
            logAction({
                playerId: player.id,
                roll: '',
                action: 'purchase',
                from: '',
                to: '',
                detail: `Already owns all accomplishments`,
                pointsChange: 0,
                bankBalance: player.points
            });
            return;
        }
        // Show modal to select which accomplishment to buy
        showMultiPurchaseModal(player, available);
    }
// Modal for multi-accomplishment purchase
function showMultiPurchaseModal(player, available) {
    const boardCenter = document.getElementById('board-center-display');
    let optionsHtml = available.map(acc => {
        const cost = accomplishmentCosts[player.role][acc];
        return `<button class="btn btn-success" onclick="executePurchase('${acc}', ${cost})">${acc.charAt(0).toUpperCase() + acc.slice(1)} (${cost})</button>`;
    }).join(' ');
    boardCenter.innerHTML = `
        <div class="center-display-content">
            <h2>🏆 Buy Accomplishment</h2>
            <p>${player.name}, choose an accomplishment to buy (if you can afford it):</p>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin:20px 0;">${optionsHtml}</div>
            <button class="btn" onclick="skipPurchase()" style="background:#ccc;">Skip</button>
        </div>
    `;
    boardCenter.style.display = 'flex';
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
                    logAction({
                        playerId: player.id,
                        roll: '',
                        action: 'tax',
                        from: '',
                        to: '',
                        detail: `Paid ${tax} to ${otherPlayer.name}`,
                        pointsChange: -tax,
                        bankBalance: player.points
                    });
                } else {
                    logAction({
                        playerId: player.id,
                        roll: '',
                        action: 'tax',
                        from: '',
                        to: '',
                        detail: `Couldn't pay ${tax} to ${otherPlayer.name} (forfeit)`,
                        pointsChange: 0,
                        bankBalance: player.points
                    });
                }
            }
        });
        if (totalTax === 0) {
            logAction({
                playerId: player.id,
                roll: '',
                action: 'tax',
                from: '',
                to: '',
                detail: `Landed with other players but paid no social security tax`,
                pointsChange: 0,
                bankBalance: player.points
            });
        }
    }
}

// Show trade modal
function showTradeModal(player) {
    const boardCenter = document.getElementById('board-center-display');
    // Offer to swap roles with another player
    const otherPlayers = gameState.players.filter(p => p.id !== player.id);
    boardCenter.innerHTML = `
        <div class="center-display-content">
            <h2>🔄 Trade Roles</h2>
            <p>${player.name}, choose a player to swap roles with. Both players gain 500 points!</p>
            <div style="display: flex; gap: 10px; justify-content: center; margin: 20px 0;">
                ${otherPlayers.map(p => `
                    <button class="btn btn-primary" onclick="executeTrade(${p.id})">
                        ${p.name} (${p.role.charAt(0).toUpperCase() + p.role.slice(1)})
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
    // newRole is actually the id of the player to swap with
    const player = gameState.players[gameState.currentPlayer];
    const otherPlayer = gameState.players[newRole];
    const oldRole = player.role;
    const otherOldRole = otherPlayer.role;
    // Swap roles
    player.role = otherOldRole;
    otherPlayer.role = oldRole;
    // Only the current player gains trade bonus
    player.points += config.tradeBonus;
    if (player.points < 0) player.points = 0;
    player.trades++;
    logAction({
        playerId: player.id,
        roll: '',
        action: 'trade',
        from: '',
        to: '',
        detail: `Swapped roles with ${otherPlayer.name}. Now ${player.role}. Gained ${config.tradeBonus} points!`,
        pointsChange: config.tradeBonus,
        bankBalance: player.points,
        tradeWith: otherPlayer.name,
        tradeOldRole: oldRole,
        tradeNewRole: otherOldRole
    });
    // Remove modal
    document.getElementById('board-center-display').style.display = 'none';
    updateBoard();
}

// Skip trade
function skipTrade() {
    const player = gameState.players[gameState.currentPlayer];
    logAction({
        playerId: player.id,
        roll: '',
        action: 'trade',
        from: '',
        to: '',
        detail: `Chose not to trade`,
        pointsChange: 0,
        bankBalance: player.points
    });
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
    if (player.points < 0) player.points = 0;
    player.accomplishments.add(accomplishment);
    // Check if this is optimal price
    const allCosts = generations.map(role => accomplishmentCosts[role][accomplishment]);
    const minCost = Math.min(...allCosts);
    const isOptimal = cost === minCost;
    logAction({
        playerId: player.id,
        roll: '',
        action: 'purchase',
        from: '',
        to: '',
        detail: `Bought ${accomplishment} for ${cost} points (${4 - player.accomplishments.size} remaining)`,
        pointsChange: -cost,
        bankBalance: player.points,
        purchaseItem: accomplishment,
        purchaseCost: cost,
        purchaseOptimal: isOptimal ? 'Yes' : 'No'
    });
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
    logAction({
        playerId: player.id,
        roll: '',
        action: 'purchase',
        from: '',
        to: '',
        detail: `Chose not to buy`,
        pointsChange: 0,
        bankBalance: player.points
    });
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
    const tradeBonus = winner.trades * config.tradeBonus;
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
                ${(() => {
                    if (netCost <= 3000) return '🌟 Excellent trading strategy!';
                    if (netCost <= 6000) return '👍 Good use of trading!';
                    return '💡 Try more strategic trading next time!';
                })()}
            </p>
            <button class="btn btn-primary" onclick="resetGame()">Play Again</button>
        </div>
    `;
    
    boardCenter.style.display = 'flex';
}

// Reset game
function resetGame() {
    // Assign unique roles randomly to each player
    const shuffledRoles = generations.slice().sort(() => Math.random() - 0.5);
    gameState.players.forEach((player, index) => {
        player.role = shuffledRoles[index];
        player.position = index * 6;
        player.points = config.initialPurse;
        player.accomplishments.clear();
        player.trades = 0;
        player.active = true;
    });
    
    gameState.currentPlayer = 0;
    gameState.diceRoll = 0;
    gameState.gameEnded = false;
    gameState.turnCount = 1;
    gameState.serialNo = 1;
    document.getElementById('dice').textContent = '?';
    // Reset log table
    const logTable = document.getElementById('action-log-table');
    if (logTable) {
        logTable.innerHTML = `<tr>
            <th>Turn.Serial</th>
            <th>Player</th>
            <th>Roll</th>
            <th>Action</th>
            <th>From</th>
            <th>To</th>
            <th>Card/Detail</th>
            <th>Points Change</th>
            <th>Bank Balance</th>
            <th>Trade With</th>
            <th>Trade Old Role</th>
            <th>Trade New Role</th>
            <th>Purchase Item</th>
            <th>Purchase Cost</th>
            <th>Purchase Optimal</th>
            <th>Forfeit</th>
            <th>Skip</th>
            <th>Extra</th>
        </tr>`;
    }
    gameState.logEntries = [];
    document.getElementById('board-center-display').style.display = 'none';
    updateBoard();
}

// Auto play
function autoPlay() {
    if (autoPlayActive) {
        // Already running, so pause/stop
        autoPlayActive = false;
        if (autoPlayInterval) clearInterval(autoPlayInterval);
        autoPlayInterval = null;
        document.getElementById('auto-play').textContent = 'Auto Play';
        logAction('Auto Play paused.');
        return;
    }
    if (gameState.gameEnded) return;
    // Check for at least one active player
    const activePlayers = gameState.players.filter(p => p.active);
    if (activePlayers.length === 0) {
        alert('No players are marked as "Playing". Please enable at least one player to use Auto Play.');
        return;
    }
    // Set currentPlayer to first active player
    gameState.currentPlayer = getFirstActivePlayer();
    autoPlayActive = true;
    document.getElementById('auto-play').textContent = 'Pause Auto Play';
    // Immediately roll dice regardless of board center modal state
    setTimeout(() => {
        if (!gameState.gameEnded && autoPlayActive) {
            rollDice();
        }
    }, 100);
    autoPlayInterval = setInterval(() => {
        if (gameState.gameEnded || !autoPlayActive) {
            clearInterval(autoPlayInterval);
            autoPlayInterval = null;
            autoPlayActive = false;
            document.getElementById('auto-play').textContent = 'Auto Play';
            return;
        }
        // Always set currentPlayer to next active if inactive
        if (!gameState.players[gameState.currentPlayer].active) {
            const nextIdx = getNextActivePlayer(gameState.currentPlayer);
            if (nextIdx === -1) {
                clearInterval(autoPlayInterval);
                autoPlayInterval = null;
                autoPlayActive = false;
                document.getElementById('auto-play').textContent = 'Auto Play';
                return;
            }
            gameState.currentPlayer = nextIdx;
        }
        // AI logic for current player
        const player = gameState.players[gameState.currentPlayer];
        const strategy = player.strategy || 'human';
        const boardCenter = document.getElementById('board-center-display');
        let modalHandled = false;
        if (boardCenter && boardCenter.style.display === 'flex') {
            // Purchase modal
            const buyButton = boardCenter.querySelector('.btn-success');
            const skipButton = boardCenter.querySelector('.btn[onclick="skipPurchase()"]');
            if (buyButton || skipButton) {
                if (buyButton && boardCenter.innerHTML.includes('OPTIMAL PRICE')) {
                    buyButton.click();
                    modalHandled = true;
                } else if (buyButton) {
                    if (strategy === 'greedy') {
                        buyButton.click();
                        modalHandled = true;
                    } else if (strategy === 'cautious') {
                        skipButton.click();
                        modalHandled = true;
                    } else if (strategy === 'random') {
                        if (Math.random() < 0.5) {
                            buyButton.click();
                        } else {
                            skipButton.click();
                        }
                        modalHandled = true;
                    } else if (strategy === 'optimal') {
                        const remaining = 4 - player.accomplishments.size;
                        let minTotal = 0;
                        for (const acc of accomplishments) {
                            if (!player.accomplishments.has(acc)) {
                                minTotal += accomplishmentCosts[player.role][acc];
                            }
                        }
                        if (player.points - minTotal >= 0) {
                            buyButton.click();
                        } else {
                            skipButton.click();
                        }
                        modalHandled = true;
                    } else {
                        skipButton.click();
                        modalHandled = true;
                    }
                } else if (skipButton) {
                    skipButton.click();
                    modalHandled = true;
                }
            }
            // Trade modal
            const tradeButtons = Array.from(boardCenter.querySelectorAll('.btn-primary[onclick*="executeTrade"]'));
            const skipTradeButton = boardCenter.querySelector('.btn[onclick="skipTrade()"]');
            if (tradeButtons.length > 0 || skipTradeButton) {
                if (strategy === 'greedy') {
                    tradeButtons[0]?.click();
                    modalHandled = true;
                } else if (strategy === 'cautious') {
                    skipTradeButton?.click();
                    modalHandled = true;
                } else if (strategy === 'random') {
                    if (Math.random() < 0.5 && tradeButtons.length > 0) {
                        tradeButtons[Math.floor(Math.random() * tradeButtons.length)].click();
                    } else {
                        skipTradeButton?.click();
                    }
                    modalHandled = true;
                } else if (strategy === 'optimal') {
                    let bestTradeIdx = -1;
                    let bestSavings = 0;
                    for (let i = 0; i < tradeButtons.length; i++) {
                        const otherId = parseInt(tradeButtons[i].getAttribute('onclick').match(/\d+/)[0]);
                        const otherRole = gameState.players[otherId].role;
                        let savings = 0;
                        for (const acc of accomplishments) {
                            if (!player.accomplishments.has(acc)) {
                                const currentCost = accomplishmentCosts[player.role][acc];
                                const newCost = accomplishmentCosts[otherRole][acc];
                                savings += currentCost - newCost;
                            }
                        }
                        if (savings > bestSavings) {
                            bestSavings = savings;
                            bestTradeIdx = i;
                        }
                    }
                    if (bestTradeIdx >= 0 && bestSavings > 0) {
                        tradeButtons[bestTradeIdx].click();
                    } else {
                        skipTradeButton?.click();
                    }
                    modalHandled = true;
                } else {
                    skipTradeButton?.click();
                    modalHandled = true;
                }
            }
        }
        // If no modal was handled, always roll dice for active player
        if (!modalHandled && !gameState.gameEnded && autoPlayActive) {
            rollDice();
        }
        // After rolling, set currentPlayer to next active
        const nextIdx = getNextActivePlayer(gameState.currentPlayer);
        if (nextIdx === -1) {
            clearInterval(autoPlayInterval);
            autoPlayInterval = null;
            autoPlayActive = false;
            document.getElementById('auto-play').textContent = 'Auto Play';
            return;
        }
        gameState.currentPlayer = nextIdx;
    }, 1000);
}

// Event listeners
document.getElementById('roll-btn').addEventListener('click', rollDice);
document.getElementById('auto-play').addEventListener('click', autoPlay);
document.getElementById('reset-game').addEventListener('click', () => {
    if (autoPlayInterval) clearInterval(autoPlayInterval);
    autoPlayInterval = null;
    autoPlayActive = false;
    document.getElementById('auto-play').textContent = 'Auto Play';
    resetGame();
});

// Initialize game
initializeBoard();

// Config panel logic
document.getElementById('config-apply').addEventListener('click', function() {
    const purse = parseInt(document.getElementById('config-initial-purse').value);
    const income = parseInt(document.getElementById('config-income-amount').value);
    const trade = parseInt(document.getElementById('config-trade-bonus').value);
    if (!isNaN(purse)) config.initialPurse = purse;
    if (!isNaN(income)) config.incomeAmount = income;
    if (!isNaN(trade)) config.tradeBonus = trade;
    resetGame();
});

// Player name/strategy change handlers
function setupPlayerConfigListeners() {
    document.querySelectorAll('.player-name-input').forEach(input => {
        input.addEventListener('change', function() {
            const idx = parseInt(this.getAttribute('data-player'));
            gameState.players[idx].name = this.value;
            updateBoard();
        });
    });
    document.querySelectorAll('.player-strategy-select').forEach(select => {
        select.addEventListener('change', function() {
            const idx = parseInt(this.getAttribute('data-player'));
            gameState.players[idx].strategy = this.value;
        });
    });
    document.querySelectorAll('.player-active-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const idx = parseInt(this.getAttribute('data-player'));
            gameState.players[idx].active = this.checked;
        });
    });
}

// Call after board and panels are rendered
setupPlayerConfigListeners();

// Also call after every updateBoard (since panels may be re-rendered)
const _updateBoard = updateBoard;
updateBoard = function() {
    _updateBoard.apply(this, arguments);
    setupPlayerConfigListeners();
};
