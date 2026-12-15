"use strict";

const shareButton = document.createElement("button");

shareButton.id = "share-result";
shareButton.textContent = "Eredmény megosztása";
shareButton.className = "primary";

document.getElementById("back-home").before(shareButton);

shareButton.addEventListener("click", async () => {

    const symbols = {
        0: "⬛",
        10: "⬜",
        30: "🟩",
        60: "🟦",
        85: "🟪",
        100: "🟨"
    };

    const pattern = results.map(
        result => symbols[result.points] || "⬛"
    ).join("");

    const player = getPlayerName() || "Játékos";

    const message = [
        "KRILLION HU",
        "Daily #" + (gameDay + 1),
        player,
        totalScore + " / 500 pont",
        pattern,
        location.origin + location.pathname
    ].join("\n");

    if (navigator.share) {

        try {
            await navigator.share({
                title: "Krillion",
                text: message
            });
            return;
        } catch (error) {
            if (error.name === "AbortError") return;
        }
    }

    try {

        await navigator.clipboard.writeText(message);

        shareButton.textContent = "Eredmény másolva!";

        setTimeout(() => {
            shareButton.textContent = "Eredmény megosztása";
        }, 2000);

    } catch (error) {

        window.prompt("Másold ki az eredményed:", message);
    }
});

