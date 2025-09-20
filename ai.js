import { gameState, autoPlayActive, setAutoPlayActive, autoPlayInterval, setAutoPlayInterval, getCurrentPlayer } from './state.js';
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

function findOptimalTrade(player, tradeButtons) {
    let bestTradeIdx = -1;
    let bestSavings = 0;

    for (let i = 0; i < tradeButtons.length; i++) {
        const onclickAttr = tradeButtons[i].getAttribute('onclick');
        const match = onclickAttr.match(/executeTrade\(\s*\d+\s*,\s*(\d+)\s*\)/);
        if (!match) continue;

        const otherId = parseInt(match[1]);
        const otherPlayer = gameState.players.find(p => p.id === otherId);
        if (!otherPlayer) continue;

        const otherRole = otherPlayer.role;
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

    return bestTradeIdx;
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

    if (gameState.players.every(p => p.strategy === 'human' || !p.active)) {
        alert('Please set at least one active player to an AI strategy to use autoplay.');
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
        rollDice();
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
            return;
        }

        const boardCenter = document.getElementById('board-center-display');
        let modalHandled = false;
        if (boardCenter && boardCenter.style.display === 'flex') {
            const buyButtons = Array.from(boardCenter.querySelectorAll('.btn-success[onclick*="executePurchase"]'));
            const skipButton = boardCenter.querySelector('.btn[onclick="skipPurchase()"]');

            if (buyButtons.length > 0 || skipButton) {
                modalHandled = true;
                if (player.strategy === 'optimal') {
                    let optimalBuys = [];
                    buyButtons.forEach(button => {
                        const onclickAttr = button.getAttribute('onclick');
                        const match = onclickAttr.match(/executePurchase\(\s*\d+\s*,\s*'(.*?)'\s*,\s*(\d+)\s*\)/);
                        if (match) {
                            const accomplishment = match[1];
                            const cost = parseInt(match[2]);
                            const allCosts = Object.values(accomplishmentCosts).map(roleCosts => roleCosts[accomplishment]);
                            const minCost = Math.min(...allCosts);
                            if (cost === minCost) {
                                optimalBuys.push({ button, cost });
                            }
                        }
                    });

                    if (optimalBuys.length > 0) {
                        optimalBuys.sort((a, b) => a.cost - b.cost);
                        optimalBuys[0].button.click();
                    } else {
                        skipButton.click();
                    }
                } else if (player.strategy === 'greedy') {
                    buyButtons[0]?.click() || skipButton.click();
                } else if (player.strategy === 'random') {
                    (Math.random() < 0.5 ? buyButtons[0] : skipButton)?.click();
                } else {
                    skipButton.click();
                }
            }

            const tradeButtons = Array.from(boardCenter.querySelectorAll('.btn-primary[onclick*="executeTrade"]'));
            const skipTradeButton = boardCenter.querySelector('.btn[onclick="skipTrade()"]');
            if (tradeButtons.length > 0 || skipTradeButton) {
                modalHandled = true;
                if (player.strategy === 'optimal') {
                    const bestTradeIdx = findOptimalTrade(player, tradeButtons);
                    if (bestTradeIdx !== -1) {
                        tradeButtons[bestTradeIdx].click();
                    } else {
                        skipTradeButton.click();
                    }
                } else if (player.strategy === 'greedy') {
                    tradeButtons[0]?.click() || skipTradeButton.click();
                } else if (player.strategy === 'random') {
                    (Math.random() < 0.5 ? tradeButtons[0] : skipTradeButton)?.click();
                } else {
                    skipTradeButton.click();
                }
            }
        }

        if (!modalHandled) {
            rollDice();
        }
    }, 1000));
}