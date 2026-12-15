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

    return history.sort(
        (a, b) => b.date.localeCompare(a.date)
    );
}

function getStreak(history) {
    const dates = new Set(history.map(item => item.date));
    const day = new Date(getDateKey() + "T00:00:00Z");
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

    const today = history.find(
        game => game.date === getDateKey()
    );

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

    const todayScore = today?.totalScore || 0;
    const todayResults = today?.results || [];

    const correct = todayResults.filter(
        result => result.points > 0
    ).length;

    const percentage = Math.round(
        todayScore / 500 * 100
    );

    const tiers = [
        { points: 10, name: "Plankton", color: "#9ca3af" },
        { points: 30, name: "Felfedező", color: "#56805d" },
        { points: 60, name: "Tudós", color: "#4775a6" },
        { points: 85, name: "Mester", color: "#8056a3" },
        { points: 100, name: "Legendás", color: "#b49a65" }
    ];

    const rarityRows = tiers.map(tier => {
        const count = todayResults.filter(
            result => result.points === tier.points
        ).length;

        return `
            <div class="rarity-stat">
                <span class="rarity-dot"
                    style="background:${tier.color}">
                </span>
                <span>${tier.name}</span>
                <strong>${count} db</strong>
            </div>
        `;
    }).join("");

    statsDialog.innerHTML = `
        <h2>Napi statisztikáim</h2>

        <p>${getDateKey()}</p>

        <div class="daily-stat-score">
            ${todayScore} / 500
        </div>

        <p>
            ${today
                ? "A mai kihívást teljesítetted!"
                : "A mai kihívás még nincs teljesítve."}
        </p>

        <div class="stats-grid">
            <div>
                <strong>${correct}/5</strong>
                <small>Elfogadott válasz</small>
            </div>

            <div>
                <strong>${percentage}%</strong>
                <small>Pontteljesítmény</small>
            </div>

            <div>
                <strong>${todayScore}</strong>
                <small>Mai pontszám</small>
            </div>

            <div>
                <strong>${getStreak(history)}</strong>
                <small>Streak</small>
            </div>
        </div>

        <h3>Mai ritkasági eredmények</h3>

        ${rarityRows}

        <h3>Összesített statisztikák</h3>

        <div class="stats-grid">
            <div>
                <strong>${history.length}</strong>
                <small>Játéknap</small>
            </div>

            <div>
                <strong>${total}</strong>
                <small>Összpontszám</small>
            </div>

            <div>
                <strong>${average}</strong>
                <small>Átlagpont</small>
            </div>

            <div>
                <strong>${best}</strong>
                <small>Legjobb napi eredmény</small>
            </div>
        </div>

        <h3>Korábbi eredményeim</h3>

        <div class="history-list" id="history-list"></div>

        <button id="close-stats" class="primary">
            Bezárás
        </button>
    `;

    const historyList = document.getElementById("history-list");

    if (!history.length) {
        historyList.textContent = "Még nincs mentett eredmény.";
    }

    history.forEach(game => {
        const row = document.createElement("div");
        row.className = "history-row";

        const date = document.createElement("span");
        date.textContent = game.date;

        const score = document.createElement("strong");
        score.textContent = game.totalScore + " / 500";

        row.append(date, score);
        historyList.append(row);
    });

    document.getElementById("close-stats").onclick = () => {
        statsDialog.close();
    };

    statsDialog.showModal();
}

const oldStatsButton = document.getElementById("statistics");
const newStatsButton = oldStatsButton.cloneNode(true);

oldStatsButton.replaceWith(newStatsButton);

newStatsButton.addEventListener("click", showStatistics);

