import { gameState, autoPlayActive, setAutoPlayActive, autoPlayInterval, setAutoPlayInterval, getFirstActivePlayer, getNextActivePlayer } from './state.js';
import { rollDice } from './gameLogic.js';
import { logAction } from './ui.js';
import { accomplishments, accomplishmentCosts } from './constants.js';

export function autoPlay() {
    if (autoPlayActive) {
        // Already running, so pause/stop
        setAutoPlayActive(false);
        if (autoPlayInterval) clearInterval(autoPlayInterval);
        setAutoPlayInterval(null);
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
    setAutoPlayActive(true);
    document.getElementById('auto-play').textContent = 'Pause Auto Play';
    // Immediately roll dice regardless of board center modal state
    setTimeout(() => {
        if (!gameState.gameEnded && autoPlayActive) {
            rollDice();
        }
    }, 100);
    setAutoPlayInterval(setInterval(() => {
        if (gameState.gameEnded || !autoPlayActive) {
            clearInterval(autoPlayInterval);
            setAutoPlayInterval(null);
            setAutoPlayActive(false);
            document.getElementById('auto-play').textContent = 'Auto Play';
            return;
        }
        // Always set currentPlayer to next active if inactive
        if (!gameState.players[gameState.currentPlayer].active) {
            const nextIdx = getNextActivePlayer(gameState.currentPlayer);
            if (nextIdx === -1) {
                clearInterval(autoPlayInterval);
                setAutoPlayInterval(null);
                setAutoPlayActive(false);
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
            setAutoPlayInterval(null);
            setAutoPlayActive(false);
            document.getElementById('auto-play').textContent = 'Auto Play';
            return;
        }
        gameState.currentPlayer = nextIdx;
    }, 1000));
}