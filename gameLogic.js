import { gameState, config, getNextActivePlayer, getFirstActivePlayer, resetGameStat, getCurrentPlayer, setNextPlayer, incrementTurnCount, resetSerialNo, incrementSerialNo } from './state.js';
import { updateBoard, logAction, showTradeModal, showMultiPurchaseModal, endGame, initializeBoard } from './ui.js';
import { boardSpaces, actionCards, accomplishments, accomplishmentCosts, generations } from './constants.js';

export function advanceTurn() {
    const next = getNextActivePlayer(gameState.currentPlayer);
    if (next === -1) {
        endGame(null); // Or handle game over with no active players
        return;
    }
    setNextPlayer(next);

    if (next === getFirstActivePlayer()) {
        incrementTurnCount();
        resetSerialNo();
    } else {
        incrementSerialNo();
    }
    updateBoard();
}

export function rollDice() {
    if (gameState.gameEnded) return;

    const currentPlayer = getCurrentPlayer();
    if (!currentPlayer.active) {
        logAction({
            playerId: currentPlayer.id,
            action: 'skip',
            detail: 'Player is inactive'
        });
        advanceTurn();
        return;
    }

    const diceRoll = Math.floor(Math.random() * 6) + 1;
    gameState.diceRoll = diceRoll;
    const diceEl = document.getElementById('dice');
    diceEl.textContent = diceRoll;

    diceEl.classList.add('rolling');
    setTimeout(() => diceEl.classList.remove('rolling'), 500); // Duration matches animation

    const oldPosition = currentPlayer.position;
    currentPlayer.position = (oldPosition + diceRoll) % 24;

    logAction({
        playerId: currentPlayer.id,
        roll: diceRoll,
        action: 'move',
        from: oldPosition,
        to: currentPlayer.position,
        bankBalance: currentPlayer.points
    });

    updateBoard();

    const modalShown = handleSpaceAction(currentPlayer);

    if (currentPlayer.accomplishments.size === 4) {
        endGame(currentPlayer);
        return;
    }

    if (!modalShown) {
        // End of turn, advance to the next player
        advanceTurn();
    }
}

export function handleSpaceAction(player) {
    const spaceType = boardSpaces[player.position];
    let modalShown = false;
    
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
            updateBoard();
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
        modalShown = true;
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
            return modalShown;
        }
        // Show modal to select which accomplishment to buy
        const chepaest_acc = cheapestRemainingAccomplishment(player)
        if ( player.points >= chepaest_acc.cost) {
           showMultiPurchaseModal(player, available);
           modalShown = true;
        }
    }
    handleSocialSecurityTax(player);
    return modalShown;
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
    advanceTurn();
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
    advanceTurn();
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
    } else {
        advanceTurn();
    }
}

// Helpers to manipulate coins on a space (for UI/testing)
export function addCoin(spaceIndex, amount = 1) {
    addCoinToSpace(spaceIndex, amount);
    updateBoard();
}

export function removeCoin(spaceIndex, amount = 1) {
    removeCoinFromSpace(spaceIndex, amount);
    updateBoard();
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
    advanceTurn();
}

export function resetGame() {
    resetGameStat(); // This sets up the new shuffled state
    document.getElementById('dice').textContent = '?';
    
    // Clear and re-initialize the log table header
    const logTable = document.getElementById('action-log-table');
    if (logTable) {
        logTable.innerHTML = `<thead><tr>
            <th>Turn.S</th>
            <th>Player</th>
            <th>Roll</th>
            <th>Action</th>
            <th>From</th>
            <th>To</th>
            <th>Details</th>
            <th>+/-</th>
            <th>Balance</th>
            <th>Trade With</th>
            <th>Old Role</th>
            <th>New Role</th>
            <th>Item</th>
            <th>Cost</th>
            <th>Optimal?</th>
        </tr></thead><tbody></tbody>`; // Add thead and tbody
    }
    
    // --- ADDED: Log the initial game state ---
    logAction({
        action: 'new_game',
        detail: `Game started. Purse: ${config.initialPurse}, Income: ${config.incomeAmount}, Trade Bonus: ${config.tradeBonus}`
    });

    gameState.players.forEach(player => {
        logAction({
            playerId: player.id,
            action: 'initial_state',
            detail: `Assigned role: ${player.role}. Starts at position ${player.position}.`,
            bankBalance: player.points
        });
    });
    // --- END of ADDED section ---

    document.getElementById('board-center-display').style.display = 'none';
    initializeBoard(); // This calls updateBoard()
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
            const playerRank = roleHierarchy[player.role];
            const otherPlayerRank = roleHierarchy[otherPlayer.role];
            const distance = playerRank - otherPlayerRank;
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
                        detail: `Couldn't pay ${tax} to ${otherPlayer.name} (Dance)`,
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