import { initializeBoard, updateBoard } from './ui.js';
import { rollDice, resetGame, addCoin, removeCoin } from './gameLogic.js';
import { autoPlay } from './ai.js';
import { updateConfig, gameState, autoPlayInterval, setAutoPlayInterval, setAutoPlayActive } from './state.js';

//  executePurchase, skipPurchase, executeTrade, skipTrade,
// window.executePurchase = executePurchase;
// window.skipPurchase = skipPurchase;
// window.executeTrade = executeTrade;
// window.skipTrade = skipTrade;

window.resetGame = resetGame;
window.addCoin = addCoin;
window.removeCoin = removeCoin;

document.getElementById('roll-btn').addEventListener('click', rollDice);
document.getElementById('auto-play').addEventListener('click', autoPlay);
document.getElementById('reset-game').addEventListener('click', () => {
    if (autoPlayInterval) clearInterval(autoPlayInterval);
    setAutoPlayInterval(null);
    setAutoPlayActive(false);
    document.getElementById('auto-play').textContent = 'Auto Play';
    resetGame();
});

document.getElementById('config-apply').addEventListener('click', function() {
    const purse = parseInt(document.getElementById('config-initial-purse').value);
    const income = parseInt(document.getElementById('config-income-amount').value);
    const trade = parseInt(document.getElementById('config-trade-bonus').value);
    const newConfig = {};
    if (!isNaN(purse)) newConfig.initialPurse = purse;
    if (!isNaN(income)) newConfig.incomeAmount = income;
    if (!isNaN(trade)) newConfig.tradeBonus = trade;
    updateConfig(newConfig);
    resetGame();
});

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
    document.querySelectorAll('.player-active-toggle').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const idx = parseInt(this.getAttribute('data-player'));
            gameState.players[idx].active = this.checked;
            updateBoard();
        });
    });
}

initializeBoard();
setupPlayerConfigListeners();