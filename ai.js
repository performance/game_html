import { gameState, autoPlayActive, setAutoPlayActive, autoPlayInterval, setAutoPlayInterval, getFirstActivePlayer, getCurrentPlayer } from './state.js';
import { rollDice } from './gameLogic.js';
import { logAction } from './ui.js';
import { accomplishments, accomplishmentCosts } from './constants.js';

function toggleControls(disabled) {
    document.getElementById('roll-btn').disabled = disabled;
    document.getElementById('config-apply').disabled = disabled;
    document.querySelectorAll('.player-name-input').forEach(input => input.disabled = disabled);
    document.querySelectorAll('.player-strategy-select').forEach(select => select.disabled = disabled);
    document.querySelectorAll('.player-active-checkbox').forEach(checkbox => checkbox.disabled = disabled);
}

export function autoPlay() {
    if (autoPlayActive) {
        setAutoPlayActive(false);
        if (autoPlayInterval) clearInterval(autoPlayInterval);
        setAutoPlayInterval(null);
        document.getElementById('auto-play').textContent = 'Auto Play';
        logAction({ action: 'Auto Play paused.' });
        toggleControls(false);
        return;
    }

    if (gameState.gameEnded) return;
    if (gameState.players.every(p => !p.active)) {
        alert('No active players.');
        return;
    }

    setAutoPlayActive(true);
    document.getElementById('auto-play').textContent = 'Pause Auto Play';
    toggleControls(true);

    if (!getCurrentPlayer().active) {
        rollDice(); // This will advance to the next active player
    }

    setAutoPlayInterval(setInterval(() => {
        if (gameState.gameEnded || !autoPlayActive) {
            clearInterval(autoPlayInterval);
            setAutoPlayInterval(null);
            setAutoPlayActive(false);
            document.getElementById('auto-play').textContent = 'Auto Play';
            toggleControls(false);
            return;
        }

        const player = getCurrentPlayer();
        if (player.strategy === 'human') {
            // Pause or do nothing for human players
            return;
        }

        const boardCenter = document.getElementById('board-center-display');
        let modalHandled = false;
        if (boardCenter && boardCenter.style.display === 'flex') {
            const buyButton = boardCenter.querySelector('.btn-success');
            const skipButton = boardCenter.querySelector('.btn[onclick="skipPurchase()"]');
            if (buyButton || skipButton) {
                modalHandled = true;
                // ... (purchase logic)
            }

            const tradeButtons = Array.from(boardCenter.querySelectorAll('.btn-primary[onclick*="executeTrade"]'));
            const skipTradeButton = boardCenter.querySelector('.btn[onclick="skipTrade()"]');
            if (tradeButtons.length > 0 || skipTradeButton) {
                modalHandled = true;
                // ... (trade logic)
            }
        }

        if (!modalHandled) {
            rollDice();
        }
    }, 1000));
}