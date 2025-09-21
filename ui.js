import { boardSpaces, accomplishmentCosts, accomplishments } from './constants.js';
import { gameState, config, addCoinToSpace, removeCoinFromSpace, setGameEnded } from './state.js';
import {  executePurchase, skipPurchase, executeTrade, skipTrade } from './gameLogic.js';

// Helper: determine which side class a space index belongs to
function getSideClass(index) {
    if (index >= 0 && index <= 5) return 'top-row-space';
    if (index >= 6 && index <= 11) return 'right-col-space';
    if (index >= 12 && index <= 17) return 'bottom-row-space';
    if (index >= 18 && index <= 23) return 'left-col-space';
    return '';
}

// Helper: build HTML content and cost strings for a given spaceType
function buildSpaceContent(spaceType) {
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
        content = `🔄 Trade<br/>${config.tradeBonus} pts`;
    } else if (spaceType.includes('_income')) {
        const role = spaceType.split('_')[0];
        content = `💰 ${role}<br/>Income<br/>${config.incomeAmount} pts`;
    }
    return { content, cost };
}

// Initialize game board
export function initializeBoard() {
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
        space.classList.add(getSideClass(i));

        // Build content using helper
        const { content, cost } = buildSpaceContent(spaceType);
        const contentDiv = document.createElement('div');
        contentDiv.innerHTML = content;
        space.appendChild(contentDiv);
        if (cost) {
            const costDiv = document.createElement('div');
            costDiv.className = 'space-cost';
            costDiv.textContent = cost;
            space.appendChild(costDiv);
        }
        
        // Add a new div for the token track
        const trackCell = document.createElement('div');
        trackCell.className = 'track-cell';
        space.appendChild(trackCell); // Append the track cell to the space

        // Add coin-holder on the side adjacent to the board center
        const coinHolder = document.createElement('div');
        coinHolder.className = 'coin-holder';
        coinHolder.id = `coin-holder-${i}`;
        // create up to 4 coin slots (empty by default)
        for (let c = 0; c < 4; c++) {
            const coinSlot = document.createElement('div');
            coinSlot.className = 'coin-slot';
            coinHolder.appendChild(coinSlot);
        }
        space.appendChild(coinHolder);

        // Add a separate player-holder so player tokens don't disturb coin slots
        const playerHolder = document.createElement('div');
        playerHolder.className = 'player-holder';
        playerHolder.id = `player-holder-${i}`;
        // create up to 4 player slots
        for (let p = 0; p < 4; p++) {
            const playerSlot = document.createElement('div');
            playerSlot.className = 'player-slot';
            playerHolder.appendChild(playerSlot);
        }
        space.appendChild(playerHolder);

        board.appendChild(space);
        // Debug click: toggle add/remove a coin when clicking a space (helps visualize racks)
        space.addEventListener('click', (e) => {
            // ignore clicks on buttons/modals
            if (e.target.closest('.btn')) return;
            const idx = i;
            const current = gameState.spaceCoins ? (gameState.spaceCoins[idx] || 0) : 0;
            if (current < 4) {
                addCoinToSpace(idx, 1);
            } else {
                removeCoinFromSpace(idx, 4); // clear all when at max
            }
            updateBoard();
            // prevent other click handlers
            e.stopPropagation();
        });
    }
        // Ensure board center is always visible and has a modal overlay
        const boardCenter = document.getElementById('board-center-display');
        boardCenter.innerHTML = '<div class="center-info"></div><div class="center-modal" style="display:none"></div>';
        boardCenter.style.display = 'flex';
    
    updateBoard();
}


// Update board display
export function updateBoard() {
    // Clear small rack tokens from player-holder slots
    document.querySelectorAll('.player-slot').forEach(slot => slot.innerHTML = '');

    // Render coins per space (moved to helper to reduce complexity)
    renderCoinsForAllSpaces();

    // Add player tokens for active players only, render them into the separate player-holder slots
    gameState.players.forEach((player, index) => {
        if (!player.active) return;

        const coinHolder = document.getElementById(`coin-holder-${player.position}`);
        if (!coinHolder) return;

        const coinSlots = Array.from(coinHolder.querySelectorAll('.coin-slot'));
        
        let targetCoinSlot = coinSlots.find(s => s.children.length === 0) || coinSlots[player.id];
        const icons = {
            boomer: '🏠',
            genX: '👖',
            millennial: '💕',
            genZ: '📣'
        };
        const coinToken = document.createElement('div');
        coinToken.textContent = `${icons[player.role] || ''}`;
        coinToken.setAttribute('data-player-index', player.id); 


        targetCoinSlot.appendChild(coinToken);


        const playerHolder = document.getElementById(`player-holder-${player.position}`);
        if (!playerHolder) return;        
        const playerSlots = Array.from(playerHolder.querySelectorAll('.player-slot'));

        // find first empty slot
        let targetPlayerSlot = playerSlots.find(s => s.children.length === 0) || playerSlots[player.id];
        // Create a compact rack-token that fits inside a player-slot
        const rackToken = document.createElement('div');
        rackToken.className = 'rack-token';
        rackToken.setAttribute('data-player-index', player.id);
        // rackToken.title = `${gameState.players[index].name} (${player.role})`;
        // small inner content: index + icon

        // color by role
        const colors = {
            boomer: '#2196f3',
            genX: '#e91e63',
            millennial: '#ff9800',
            genZ: '#4caf50'
        };
        rackToken.textContent = `${player.id}`
        rackToken.style.backgroundColor = colors[player.role] || '#666';
        rackToken.style.color = '#fff';
        // rotate to face center similar to previous tokens
        const spaceEl = playerHolder.parentElement;
        if (spaceEl) {
            if (spaceEl.classList.contains('top-row-space')) {
                rackToken.style.transform = 'rotate(0deg)';
            } else if (spaceEl.classList.contains('right-col-space')) {
                rackToken.style.transform = 'rotate(-90deg)';
            } else if (spaceEl.classList.contains('bottom-row-space')) {
                rackToken.style.transform = 'rotate(180deg)';
            } else if (spaceEl.classList.contains('left-col-space')) {
                rackToken.style.transform = 'rotate(90deg)';
            }
        }
        targetPlayerSlot.appendChild(rackToken);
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
                <strong>Turn:</strong> ${gameState.turnCount}
            </div>`;
        }
    }

        
}

// Helper: render coins into each space's coin-holder slots
function renderCoinsForAllSpaces() {
    // Check if the coin tracking array exists
    if (!gameState.spaceCoins) return;

    for (let i = 0; i < 24; i++) {
        const holder = document.getElementById(`coin-holder-${i}`);
        if (!holder) continue;

        const slots = Array.from(holder.querySelectorAll('.coin-slot'));
        // Clear any existing coins from the slots
        slots.forEach(slot => slot.innerHTML = '');

        const coinCount = Math.min(4, gameState.spaceCoins[i] || 0);

        // Create a coin element for each coin tracked in the state
        for (let c = 0; c < coinCount; c++) {
            const coin = document.createElement('div');
            coin.className = 'coin';

            // You can put content in the coin if you want, e.g., '●'
            if (slots[c]) {
                slots[c].appendChild(coin);
            }
        }
    }
}

// Log action
export function logAction({
    playerId, roll, action, from, to, detail, pointsChange, bankBalance,
    tradeWith, tradeOldRole, tradeNewRole,
    purchaseItem, purchaseCost, purchaseOptimal,
}) {
    // 1. Store the full, structured entry for potential CSV export or replay
    const serial = `${gameState.turnCount}.${gameState.serialNo}`;
    gameState.logEntries.push({
        serial, playerId, roll, action, from, to, detail, pointsChange, bankBalance,
        tradeWith, tradeOldRole, tradeNewRole, purchaseItem, purchaseCost, purchaseOptimal,
    });

    // 2. Render the full data into the log table
    const logTable = document.getElementById('action-log-table').getElementsByTagName('tbody')[0];
    if (logTable) {
        const row = logTable.insertRow(); // A better way to add rows
        row.innerHTML = `
            <td>${serial}</td>
            <td>${playerId !== undefined ? gameState.players[playerId].name : 'SYSTEM'}</td>
            <td>${roll || ''}</td>
            <td>${action || ''}</td>
            <td>${from !== undefined ? from : ''}</td>
            <td>${to !== undefined ? to : ''}</td>
            <td style="max-width: 200px; white-space: normal;">${detail || ''}</td>
            <td>${pointsChange !== undefined ? pointsChange : ''}</td>
            <td>${bankBalance !== undefined ? bankBalance : ''}</td>
            <td>${tradeWith || ''}</td>
            <td>${tradeOldRole || ''}</td>
            <td>${tradeNewRole || ''}</td>
            <td>${purchaseItem || ''}</td>
            <td>${purchaseCost || ''}</td>
            <td>${purchaseOptimal || ''}</td>
        `;

        // Auto-scroll logic
        const logContainer = document.getElementById('action-log');
        logContainer.scrollTop = logContainer.scrollHeight;
    }
}
// Show trade modal
export function showTradeModal(player) {
    const boardCenter = document.getElementById('board-center-display');
    // Offer to swap roles with another player
    const otherPlayers = gameState.players.filter(p => p.id !== player.id);
    boardCenter.innerHTML = `
        <div class="center-display-content">
            <h2>${player.name},  id: ${player.id} ${player.role}: 🔄 Trade Roles</h2>
            <p>Choose a player to swap roles with.  The player initiating the trade gains ${config.tradeBonus} points!</p>
            <div style="display: flex; gap: 10px; justify-content: center; margin: 20px 0;">
                ${otherPlayers.map(p => `
                    <button class="btn btn-primary" data-trade-id="${p.id}" >
                        ${p.name}:${p.id} (${p.role.charAt(0).toUpperCase() + p.role.slice(1)})
                    </button>
                `).join('')}
            </div>
            <button class="btn skip-trade-btn" style="background: #ccc;">Skip Trade</button>
        </div>
    `;

// onclick="executeTrade(${player.id}, ${p.id})"
// onclick="skipTrade()" 
        // Now, add event listeners
    otherPlayers.forEach(p => {
        boardCenter.querySelector(`button[data-trade-id='${p.id}']`)
            .addEventListener('click', () => executeTrade(player.id, p.id));
    });
    boardCenter.querySelector('.skip-trade-btn').addEventListener('click', skipTrade);

    boardCenter.style.display = 'flex';
}

// Modal for multi-accomplishment purchase
export function showMultiPurchaseModal(player, available) {
    const boardCenter = document.getElementById('board-center-display');
    let optionsHtml = available.map(acc => {
        const cost = accomplishmentCosts[player.role][acc];
        if ( player.points >= cost )
            return `<button class="btn btn-success" data-purchase-id="${player.id}-${acc}" data-purchase-cost="${cost}" >${acc.charAt(0).toUpperCase() + acc.slice(1)} (${cost})</button>`;
        return '';
    }).join(' ');
    boardCenter.innerHTML = `
        <div class="center-display-content">
            <h2>${player.name}, ${player.role} : 🏆 Buy Accomplishment</h2>
            <p> choose an accomplishment to buy (if you can afford it):</p>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin:20px 0;">${optionsHtml}</div>
            <button class="btn skip-purchase-btn" style="background:#ccc;">Skip</button>
        </div>
    `;
    boardCenter.style.display = 'flex';
    //  onclick="skipPurchase()" 
// onclick="executePurchase( ${player.id}, '${acc}', ${cost})"
    available.forEach(acc => {
        const cost = accomplishmentCosts[player.role][acc]; 
        if ( player.points >= cost ) 
            boardCenter.querySelector(`button[data-purchase-id='${player.id}-${acc}']`)
            .addEventListener('click', () => executePurchase(player.id, acc, cost));
    });
    boardCenter.querySelector('.skip-purchase-btn').addEventListener('click', skipPurchase);

}

// End game
export function endGame(winner) {
    // gameState.gameEnded = true;
    if (gameState.gameEnded) return; // Prevent multiple calls
    setGameEnded(true); // Use the setter from state.js


    const boardCenter = document.getElementById('board-center-display');
    
    // --- ADDED: Log the game over event ---
    if (winner) {
        logAction({
            playerId: winner.id,
            action: 'game_over',
            detail: `${winner.name} wins with ${winner.points} points!`,
            bankBalance: winner.points
        });
    } else {
        logAction({
            action: 'game_over',
            detail: 'Game ended. No active players remaining.'
        });
    }
    // --- END of ADDED section ---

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
