import { boardSpaces, accomplishmentCosts, accomplishments } from './constants.js';
import { gameState, config, addCoinToSpace, removeCoinFromSpace } from './state.js';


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
        
        let sideClass = '';
        if (i >= 0 && i <= 5) {
            sideClass = 'top-row-space';
        } else if (i >= 6 && i <= 11) {
            sideClass = 'right-col-space';
        } else if (i >= 12 && i <= 17) {
            sideClass = 'bottom-row-space';
        } else if (i >= 18 && i <= 23) {
            sideClass = 'left-col-space';
        }
        space.classList.add(sideClass);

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
    // Clear all player tokens
    document.querySelectorAll('.player-token').forEach(token => token.remove());
    
    // Render coins per space from gameState.spaceCoins (if present)
    if (gameState.spaceCoins) {
        for (let i = 0; i < 24; i++) {
            const holder = document.getElementById(`coin-holder-${i}`);
            if (!holder) continue;
            const slots = Array.from(holder.querySelectorAll('.coin-slot'));
            // clear existing coin contents inside slots
            slots.forEach(s => s.innerHTML = '');
            const count = Math.min(4, gameState.spaceCoins[i] || 0);
            for (let c = 0; c < count; c++) {
                const coin = document.createElement('div');
                coin.className = 'coin';
                coin.textContent = '●';
                // put coin inside the corresponding slot to maintain consistent layout
                if (slots[c]) slots[c].appendChild(coin);
                else holder.appendChild(coin);
            }
        }
    }
    
    // Add player tokens for active players only, render them inside the coin-holder (rack)
    gameState.players.forEach((player, index) => {
        if (!player.active) return;
        const holder = document.getElementById(`coin-holder-${player.position}`);
        if (!holder) return; // fallback
        const token = document.createElement('div');
        token.className = `player-token`;
        token.style.pointerEvents = 'auto';

        // Token inner structure: index and icon for clarity
        const idxEl = document.createElement('div');
        idxEl.className = 'token-index';
        idxEl.textContent = index.toString();
        const iconEl = document.createElement('div');
        iconEl.className = 'token-icon';
        const icons = {
            boomer: '🏠',
            genX: '👖',
            millennial: '💕',
            genZ: '📣'
        };
        iconEl.textContent = icons[player.role] || player.role.charAt(0).toUpperCase();

        token.appendChild(idxEl);
        token.appendChild(iconEl);

        const colors = {
            boomer: '#2196f3',
            genX: '#e91e63',
            millennial: '#ff9800',
            genZ: '#4caf50'
        };
        token.style.backgroundColor = colors[player.role] || '#666';
        token.style.color = 'white';

        // Rotate token toward board center based on holder's parent side class
        const spaceEl = holder.parentElement;
        if (spaceEl) {
            if (spaceEl.classList.contains('top-row-space')) {
                token.style.transform = 'rotate(0deg)';
            } else if (spaceEl.classList.contains('right-col-space')) {
                token.style.transform = 'rotate(-90deg)';
            } else if (spaceEl.classList.contains('bottom-row-space')) {
                token.style.transform = 'rotate(180deg)';
            } else if (spaceEl.classList.contains('left-col-space')) {
                token.style.transform = 'rotate(90deg)';
            }
        }

        // Append token into the holder; flex layout will arrange multiple tokens
        holder.appendChild(token);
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
            <td>${playerId !== undefined ? gameState.players[playerId].name : ''}</td>
            <td>${action || ''}</td>
            <td>${detail || ''}</td>
            <td>${pointsChange !== undefined ? pointsChange : ''}</td>
            <td>${bankBalance !== undefined ? bankBalance : ''}</td>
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
