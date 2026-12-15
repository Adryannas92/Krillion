"use strict";

function getGameHistory() {

    const history = [];

    for (let i = 0; i < localStorage.length; i++) {

        const key = localStorage.key(i);

        if (!/^krillion-\d{4}-\d{2}-\d{2}$/.test(key)) {
            continue;
        }

        try {

            const result = JSON.parse(localStorage.getItem(key));

            if (Number.isFinite(result.totalScore)) {
                history.push({
                    ...result,
                    date: key.substring(9)
                });
            }

        } catch (error) {
            console.warn("Invalid saved result", key);
        }
    }

    return history.sort((a, b) => b.date.localeCompare(a.date));
}

function getStreak(history) {

    const dates = new Set(history.map(item => item.date));

    let day = new Date(getDateKey() + "T00:00:00Z");
    let streak = 0;

    if (!dates.has(day.toISOString().slice(0, 10))) {
        day.setUTCDate(day.getUTCDate() - 1);
    }

    while (dates.has(day.toISOString().slice(0, 10))) {

        streak++;
        day.setUTCDate(day.getUTCDate() - 1);
    }

    return streak;
}

const statsDialog = document.createElement("dialog");

statsDialog.id = "stats-dialog";

document.body.append(statsDialog);

function showStatistics() {

    const history = getGameHistory();

    const total = history.reduce(
        (sum, game) => sum + game.totalScore, 0
    );

    const average = history.length
        ? Math.round(total / history.length)
        : 0;

    const best = Math.max(
        0,
        ...history.map(game => game.totalScore)
    );

    statsDialog.innerHTML = `
        <h2>Statisztikáim</h2>

        <div class="stats-grid">

            <div><strong>${history.length}</strong><small>Játéknap</small></div>
            <div><strong>${total}</strong><small>Összpontszám</small></div>
            <div><strong>${average}</strong><small>Átlagpont</small></div>
            <div><strong>${best}</strong><small>Rekord</small></div>
            <div><strong>${getStreak(history)}</strong><small>Streak</small></div>

        </div>

        <button id="close-stats">Bezárás</button>
    `;

    document.getElementById("close-stats").onclick = () => {
        statsDialog.close();
    };

    statsDialog.showModal();
}

const oldStatsButton = document.getElementById("statistics");
const newStatsButton = oldStatsButton.cloneNode(true);

oldStatsButton.replaceWith(newStatsButton);

newStatsButton.addEventListener("click", showStatistics);

