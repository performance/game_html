import { gameState, config, getNextActivePlayer, getFirstActivePlayer, resetGameStat } from './state.js';
import { updateBoard, logAction, showTradeModal, showMultiPurchaseModal, endGame } from './ui.js';
import { boardSpaces, actionCards, accomplishments, accomplishmentCosts, generations } from './constants.js';

export function rollDice() {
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
    player.position = (oldPosition + diceRoll) % 24;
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

export function handleSpaceAction(player) {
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
        // New rule: allow purchase of any unpurchased accomplishment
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
        const chepaest_acc = cheapestRemainingAccomplishment(player)
        if ( player.points >= chepaest_acc.cost)
           showMultiPurchaseModal(player, available);
    }
}

export function executeTrade( player_id, other_player_id) {
    // newRole is actually the id of the player to swap with
    const player = gameState.players[player_id];
    const otherPlayer = gameState.players[other_player_id];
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

export function skipTrade() {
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

export function executePurchase( player_id,  accomplishment, cost) {
    console.log(` Executing purchase for player Id: ${player_id}`)
    const player = gameState.players[player_id];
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

export function skipPurchase() {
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

export function resetGame() {
    resetGameStat();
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
    document.getElementById('board-center-display').style.display = 'none';
    updateBoard();
}

export function cheapestRemainingAccomplishment(player) {
    // 1. Get the costs for each accomplishment based on the player's role
    const roleCosts = accomplishmentCosts[player.role];

    // 2. Identify which accomplishments the player has not yet purchased
    const remainingAccomplishments = Object.keys(roleCosts).filter(accomplishment => 
        !player.accomplishments.has(accomplishment) // not purchased yet
    );

    // 3. Find the cheapest remaining accomplishment
    let cheapestCost = Infinity;
    let cheapestAccomplishment = null;

    for (const accomplishment of remainingAccomplishments) {
        const cost = roleCosts[accomplishment];
        if (cost < cheapestCost) {
            cheapestCost = cost;
            cheapestAccomplishment = accomplishment;
        }
    }

    // 4. Return the cheapest remaining accomplishment and its cost
    return { accomplishment: cheapestAccomplishment, cost: cheapestCost };
}

export function handleSocialSecurityTax(player) {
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