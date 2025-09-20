import { boardSpaces, accomplishmentCosts, accomplishments } from './constants.js';
import { gameState, config } from './state.js';
import { executePurchase, skipPurchase, executeTrade, skipTrade, resetGame } from './gameLogic.js';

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
            content = `🔄 Trade<br/>${config.tradeBonus} pts`;
        } else if (spaceType.includes('_income')) {
            const role = spaceType.split('_')[0];
            content = `💰 ${role}<br/>Income<br/>${config.incomeAmount} pts`;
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
export function updateBoard() {
    // Clear all player tokens
    document.querySelectorAll('.player-token').forEach(token => token.remove());
    
    // Add player tokens for active players only
    gameState.players.forEach(player => {
        if (!player.active) return;
        const space = document.getElementById(`space-${player.position}`);
        const token = document.createElement('div');
        token.className = `player-token token-${player.role}`;
        token.textContent = player.id ;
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
export function logAction({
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
                    <button class="btn btn-primary" onclick="executeTrade(${player.id}, ${p.id})">
                        ${p.name}:${p.id} (${p.role.charAt(0).toUpperCase() + p.role.slice(1)})
                    </button>
                `).join('')}
            </div>
            <button class="btn" onclick="skipTrade()" style="background: #ccc;">Skip Trade</button>
        </div>
    `;
    boardCenter.style.display = 'flex';
}

// Modal for multi-accomplishment purchase
export function showMultiPurchaseModal(player, available) {
    const boardCenter = document.getElementById('board-center-display');
    let optionsHtml = available.map(acc => {
        const cost = accomplishmentCosts[player.role][acc];
        if ( player.points >= cost )
            return `<button class="btn btn-success" onclick="executePurchase( ${player.id}, '${acc}', ${cost})">${acc.charAt(0).toUpperCase() + acc.slice(1)} (${cost})</button>`;
        return '';
    }).join(' ');
    boardCenter.innerHTML = `
        <div class="center-display-content">
            <h2>${player.name}, ${player.role} : 🏆 Buy Accomplishment</h2>
            <p> choose an accomplishment to buy (if you can afford it):</p>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin:20px 0;">${optionsHtml}</div>
            <button class="btn" onclick="skipPurchase()" style="background:#ccc;">Skip</button>
        </div>
    `;
    boardCenter.style.display = 'flex';
}

// End game
export function endGame(winner) {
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
                ${netCost <= 3000 ? '🌟 Excellent trading strategy!' : 
                  netCost <= 6000 ? '👍 Good use of trading!' :
                  '💡 Try more strategic trading next time!'}
            </p>
            <button class="btn btn-primary" onclick="resetGame()">Play Again</button>
        </div>
    `;
    
    boardCenter.style.display = 'flex';
}
