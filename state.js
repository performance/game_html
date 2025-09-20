import { generations } from './constants.js';

export let autoPlayInterval = null;
export let autoPlayActive = false;

export let config = {
    initialPurse: 2000,
    incomeAmount: 500,
    tradeBonus: 500,
};

export const gameState = {
    players: [
        { id: 0, name: 'P0', role: 'boomer', position: 0, points: config.initialPurse, accomplishments: new Set(), trades: 0, strategy: 'human', active: true },
        { id: 1, name: 'P1', role: 'genX', position: 6, points: config.initialPurse, accomplishments: new Set(), trades: 0, strategy: 'human', active: true },
        { id: 2, name: 'P2', role: 'millennial', position: 12, points: config.initialPurse, accomplishments: new Set(), trades: 0, strategy: 'human', active: true },
        { id: 3, name: 'P3', role: 'genZ', position: 18, points: config.initialPurse, accomplishments: new Set(), trades: 0, strategy: 'human', active: true },
    ],
    currentPlayer: 0,
    diceRoll: 0,
    gameEnded: false,
    turnCount: 1,
    logEntries: [],
    serialNo: 1,
};

// Track up to 4 coins per space (indices 0..23)
gameState.spaceCoins = Array(24).fill(0);

export function setAutoPlayInterval(interval) {
    autoPlayInterval = interval;
}

export function setAutoPlayActive(isActive) {
    autoPlayActive = isActive;
}

export function updateConfig(newConfig) {
    config = { ...config, ...newConfig };
    resetPlayerPoints();
}

function resetPlayerPoints() {
    gameState.players.forEach(p => p.points = config.initialPurse);
}

export function getPlayer(playerId) {
    return gameState.players.find(p => p.id === playerId);
}

export function getCurrentPlayer() {
    return gameState.players[gameState.currentPlayer];
}

export function setNextPlayer(playerIndex) {
    gameState.currentPlayer = playerIndex;
}

export function incrementTurnCount() {
    gameState.turnCount++;
}

export function resetSerialNo() {
    gameState.serialNo = 1;
}

export function incrementSerialNo() {
    gameState.serialNo++;
}

export function addLogEntry(entry) {
    gameState.logEntries.push(entry);
}

export function resetLogEntries() {
    gameState.logEntries = [];
}

export function setGameEnded(ended) {
    gameState.gameEnded = ended;
}

export function resetGameStat() {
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
    resetLogEntries();
    // reset coins
    gameState.spaceCoins = Array(24).fill(0);
}

export function addCoinToSpace(spaceIndex, amount = 1) {
    if (spaceIndex < 0 || spaceIndex >= gameState.spaceCoins.length) return;
    gameState.spaceCoins[spaceIndex] = Math.min(4, (gameState.spaceCoins[spaceIndex] || 0) + amount);
}

export function removeCoinFromSpace(spaceIndex, amount = 1) {
    if (spaceIndex < 0 || spaceIndex >= gameState.spaceCoins.length) return;
    gameState.spaceCoins[spaceIndex] = Math.max(0, (gameState.spaceCoins[spaceIndex] || 0) - amount);
}

export function getFirstActivePlayer() {
    for (let i = 0; i < gameState.players.length; i++) {
        if (gameState.players[i].active) {
            return i;
        }
    }
    return 0; // Should not happen if there's at least one active player
}

export function getNextActivePlayer(currentIdx) {
    for (let i = 1; i <= gameState.players.length; i++) {
        const idx = (currentIdx + i) % gameState.players.length;
        if (gameState.players[idx].active) {
            return idx;
        }
    }
    return -1; // No active players
}