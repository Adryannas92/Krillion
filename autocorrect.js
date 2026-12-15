"use strict";

function spellingDistance(a, b) {
    const matrix = Array.from(
        { length: a.length + 1 },
        () => Array(b.length + 1).fill(0)
    );

    for (let i = 0; i <= a.length; i++) {
        matrix[i][0] = i;
    }

    for (let j = 0; j <= b.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {

            const cost = a[i - 1] === b[j - 1] ? 0 : 1;

            matrix[i][j] = Math.min(
                matrix[i - 1][j] + 1,
                matrix[i][j - 1] + 1,
                matrix[i - 1][j - 1] + cost
            );

            if (
                i > 1 &&
                j > 1 &&
                a[i - 1] === b[j - 2] &&
                a[i - 2] === b[j - 1]
            ) {
                matrix[i][j] = Math.min(
                    matrix[i][j],
                    matrix[i - 2][j - 2] + 1
                );
            }
        }
    }

    return matrix[a.length][b.length];
}

function findCorrection(question, input) {

    const normalized = normalizeAnswer(input);

    if (normalized.length < 5) return null;

    if (checkAnswer(question, input).correct) {
        return null;
    }

    const candidates = new Map();

    for (const entries of Object.values(question.answers)) {

        for (const entry of entries) {

            const aliases = entry.split("|");

            for (const alias of aliases) {

                const target = normalizeAnswer(alias);

                const distance = spellingDistance(
                    normalized,
                    target
                );

                const similarity =
                    1 - distance /
                    Math.max(normalized.length, target.length);

                const allowedErrors =
                    normalized.length >= 8 ? 2 : 1;

                if (
                    distance <= allowedErrors &&
                    similarity >= 0.75
                ) {

                    const previous = candidates.get(aliases[0]);

                    if (!previous || similarity > previous.similarity) {
                        candidates.set(aliases[0], {
                            answer: alias,
                            similarity
                        });
                    }
                }
            }
        }
    }

    const matches = [...candidates.values()]
        .sort((a, b) => b.similarity - a.similarity);

    if (!matches.length) return null;

    if (
        matches.length > 1 &&
        matches[0].similarity - matches[1].similarity < 0.08
    ) {
        return null;
    }

    return matches[0].answer;
}

const correctionBox = document.createElement("div");

correctionBox.id = "correction-box";
correctionBox.hidden = true;

const correctionLabel = document.createElement("small");

correctionLabel.textContent = "Erre gondoltal?";

const correctionButton = document.createElement("button");

correctionButton.type = "button";
correctionButton.id = "correction-button";

correctionBox.append(
    correctionLabel,
    correctionButton
);

$("answer-input").after(correctionBox);

$("answer-input").addEventListener("input", () => {

    correctionBox.hidden = true;

    if (answered || !dailyQuestions[currentQuestion]) {
        return;
    }

    const suggestion = findCorrection(
        dailyQuestions[currentQuestion],
        $("answer-input").value
    );

    if (suggestion) {

        correctionButton.textContent = suggestion;
        correctionBox.hidden = false;
    }
});

correctionButton.addEventListener("click", () => {

    if (answered || Date.now() >= deadline) return;

    $("answer-input").value =
        correctionButton.textContent;

    correctionBox.hidden = true;

    $("answer-input").focus();
});

const correctionObserver = new MutationObserver(() => {
    correctionBox.hidden = true;
});

correctionObserver.observe(
    $("question-text"),
    {
        childList: true,
        characterData: true,
        subtree: true
    }
);
