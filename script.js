"use strict";

const QUESTIONS_PER_DAY = 5;
const QUESTION_TIME = 30;
const TIME_ZONE = "Europe/Budapest";
const START_DATE = Date.UTC(2026, 11, 15);
const MS_PER_DAY = 86400000;

const RARITY = {
    0: "Helytelen",
    10: "Plankton",
    30: "Felfedező",
    60: "Tudós",
    85: "Mester",
    100: "Legendás"
};

let questionBank = [];
let dailyQuestions = [];
let currentQuestion = 0;
let totalScore = 0;
let timeLeft = QUESTION_TIME;
let timerInterval = null;
let deadline = 0;
let answered = false;
let results = [];
let gameDate = "";
let gameDay = 0;

const $ = id => document.getElementById(id);

function getDateKey() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}`;
}

function getDayNumber(dateKey = getDateKey()) {
    const [year, month, day] = dateKey.split("-").map(Number);

    const today = Date.UTC(year, month - 1, day);

    return Math.max(
        0,
        Math.floor((today - START_DATE) / MS_PER_DAY)
    );
}

function updateDailyDate() {
    $("daily-date").textContent =
        new Intl.DateTimeFormat("hu-HU", {
            timeZone: TIME_ZONE,
            year: "numeric",
            month: "long",
            day: "numeric",
            weekday: "long"
        }).format(new Date());

    document.querySelector(".daily-label").textContent =
        `DAILY #${getDayNumber() + 1}`;
}

function normalizeAnswer(value) {
    return String(value)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/g, "");
}

function checkAnswer(question, answer) {
    const normalized = normalizeAnswer(answer);

    if (!normalized) {
        return { points: 0, correct: false };
    }

    for (const [points, entries] of Object.entries(question.answers)) {
        for (const entry of entries) {
            const aliases = entry.split("|");

            const match = aliases.some(alias =>
                normalizeAnswer(alias) === normalized
            );

            if (match) {
                return {
                    points: Number(points),
                    correct: true,
                    canonical: aliases[0]
                };
            }
        }
    }

    return { points: 0, correct: false };
}

async function loadQuestions() {
    const response = await fetch("./questions.json", {
        cache: "no-cache"
    });

    if (!response.ok) {
        throw new Error("A kérdésbank nem tölthető be.");
    }

    const raw = await response.text();

    questionBank = JSON.parse(
        raw.replace(/^\uFEFF/, "")
    );

    if (!Array.isArray(questionBank) ||
        questionBank.length < QUESTIONS_PER_DAY) {
        throw new Error("Nincs elegendő kérdés.");
    }

    questionBank.sort((a, b) => a.id - b.id);
}

function selectDailyQuestions(dayNumber) {
    const availableDays = Math.floor(
        questionBank.length / QUESTIONS_PER_DAY
    );

    if (dayNumber >= availableDays) {
        return [];
    }

    const start = dayNumber * QUESTIONS_PER_DAY;

    return questionBank.slice(
        start,
        start + QUESTIONS_PER_DAY
    );
}

function getSavedResult() {
    try {
        return JSON.parse(
            localStorage.getItem(`krillion-${gameDate}`)
        );
    } catch {
        return null;
    }
}

function saveResult() {
    try {
        localStorage.setItem(
            `krillion-${gameDate}`,
            JSON.stringify({
                date: gameDate,
                day: gameDay,
                totalScore,
                results
            })
        );
    } catch {
        $("status").textContent =
            "Az eredmény helyi mentése nem sikerült.";
    }
}

function showHome(visible) {
    document.querySelector(".daily-card").hidden = !visible;
    document.querySelector(".menu").hidden = !visible;
    $("solo-mode").hidden = !visible;
}

async function startDailyGame() {
    $("solo-mode").disabled = true;
    $("status").textContent = "";

    try {
        if (!questionBank.length) {
            await loadQuestions();
        }

        gameDate = getDateKey();
        gameDay = getDayNumber(gameDate);

        dailyQuestions = selectDailyQuestions(gameDay);

        if (!dailyQuestions.length) {
            $("status").textContent =
                "A következő napi kérdések még feltöltésre várnak.";
            return;
        }

        showHome(false);

        const saved = getSavedResult();

        if (saved && Array.isArray(saved.results)) {
            totalScore = saved.totalScore;
            results = saved.results;
            showResults();
            return;
        }

        currentQuestion = 0;
        totalScore = 0;
        results = [];

        $("result-screen").hidden = true;
        $("game-screen").hidden = false;

        renderQuestion();

    } catch (error) {
        showHome(true);
        $("status").textContent = error.message;
    } finally {
        $("solo-mode").disabled = false;
    }
}

function renderProgress() {
    $("progress-bar").replaceChildren();

    for (let i = 0; i < QUESTIONS_PER_DAY; i++) {
        const step = document.createElement("div");

        step.className = "progress-step";

        if (i < currentQuestion) {
            step.classList.add("completed");
        }

        if (i === currentQuestion) {
            step.classList.add("current");
        }

        $("progress-bar").appendChild(step);
    }
}

function renderQuestion() {
    clearInterval(timerInterval);

    const question = dailyQuestions[currentQuestion];

    answered = false;
    timeLeft = QUESTION_TIME;

    $("question-counter").textContent =
        `${currentQuestion + 1} / ${QUESTIONS_PER_DAY}. kérdés`;

    $("total-score").textContent = `${totalScore} pont`;

    $("question-category").textContent = question.category;
    $("question-text").textContent = question.question;

    $("answer-input").value = "";
    $("answer-input").disabled = false;
    $("submit-answer").disabled = false;

    $("answer-form").hidden = false;
    $("answer-feedback").hidden = true;

    $("next-question").textContent =
        currentQuestion === QUESTIONS_PER_DAY - 1
            ? "Eredmény megtekintése"
            : "Következő kérdés";

    renderProgress();
    startTimer();
}

function updateTimer() {
    $("timer").textContent = timeLeft;

    document.querySelector(".timer-circle")
        .classList.toggle("warning", timeLeft <= 5);
}

function startTimer() {
    deadline = Date.now() + QUESTION_TIME * 1000;

    updateTimer();

    timerInterval = setInterval(() => {
        timeLeft = Math.max(
            0,
            Math.ceil((deadline - Date.now()) / 1000)
        );

        updateTimer();

        if (timeLeft <= 0) {
            submitAnswer(true);
        }
    }, 100);
}

function submitAnswer(timeout = false) {
    if (answered) return;

    timeout = timeout || Date.now() >= deadline;

    const answer = timeout
        ? ""
        : $("answer-input").value.trim();

    if (!timeout && !answer) {
        $("answer-input").focus();
        return;
    }

    let retryMessage = document.getElementById("retry-message");

    if (!retryMessage) {
        retryMessage = document.createElement("p");
        retryMessage.id = "retry-message";
        retryMessage.setAttribute("role", "status");
        $("answer-form").after(retryMessage);
    }

    if (!timeout) {
        const attempt = checkAnswer(
            dailyQuestions[currentQuestion],
            answer
        );

        if (!attempt.correct) {
            retryMessage.textContent =
                "Nincs az adatbázisban. Próbálkozz újra, még van időd!";

            retryMessage.hidden = false;

            $("answer-input").focus();
            $("answer-input").select();

            return;
        }
    }

    retryMessage.hidden = true;

    answered = true;

    clearInterval(timerInterval);

    const question = dailyQuestions[currentQuestion];

    const evaluation = timeout
        ? { points: 0, correct: false }
        : checkAnswer(question, answer);

    totalScore += evaluation.points;

    results.push({
        questionId: question.id,
        question: question.question,
        answer,
        canonical: evaluation.canonical || "",
        points: evaluation.points,
        rarity: RARITY[evaluation.points],
        timeout
    });

    $("total-score").textContent = `${totalScore} pont`;

    $("answer-input").disabled = true;
    $("submit-answer").disabled = true;
    $("answer-form").hidden = true;
    $("answer-feedback").hidden = false;

    $("rarity-name").textContent =
        timeout ? "Lejárt az idő!" : RARITY[evaluation.points];

    $("rarity-name").className =
        `rarity-${evaluation.points}`;

    $("earned-points").textContent =
        `+${evaluation.points} pont`;

    $("earned-points").className =
        `rarity-${evaluation.points}`;

    if (timeout) {
        $("answer-message").textContent =
            "Erre a kérdésre nem érkezett válasz időben.";
    } else if (evaluation.correct) {
        $("answer-message").textContent =
            `Elfogadott válasz: ${evaluation.canonical}`;
    } else {
        $("answer-message").textContent =
            `A kérdésbankban nem szerepel: ${answer}`;
    }
}

function nextQuestion() {
    if (!answered) return;

    currentQuestion++;

    if (currentQuestion >= QUESTIONS_PER_DAY) {
        saveResult();
        showResults();
        return;
    }

    renderQuestion();
}

function showResults() {
    clearInterval(timerInterval);

    $("game-screen").hidden = true;
    $("result-screen").hidden = false;

    $("final-score").textContent = `${totalScore} / 500`;

    let message;

    if (totalScore === 500) {
        message = "Legendás teljesítmény!";
    } else if (totalScore >= 425) {
        message = "Mesteri műveltség!";
    } else if (totalScore >= 300) {
        message = "Kiemelkedő tudás!";
    } else if (totalScore >= 150) {
        message = "Remek felfedező vagy!";
    } else {
        message = "Holnap új kihívás vár!";
    }

    $("result-message").textContent = message;

    $("result-details").replaceChildren();

    results.forEach((result, index) => {
        const row = document.createElement("div");
        row.className = "result-row";

        const description = document.createElement("div");
        description.textContent =
            `${index + 1}. ${result.question}`;

        const answer = document.createElement("small");
        answer.textContent =
            `${result.answer || "Nincs válasz"} - ${result.rarity}`;

        description.appendChild(answer);

        const score = document.createElement("strong");
        score.className = `rarity-${result.points}`;
        score.textContent = `${result.points} pont`;

        row.append(description, score);

        $("result-details").appendChild(row);
    });

    $("all-answers").hidden = true;
    $("show-answers").textContent = "Lehetséges válaszok";

    renderAllAnswers();
}

function renderAllAnswers() {
    $("all-answers").replaceChildren();

    dailyQuestions.forEach(question => {
        const details = document.createElement("details");

        const summary = document.createElement("summary");
        summary.textContent = question.question;

        details.appendChild(summary);

        [10, 30, 60, 85, 100].forEach(points => {
            const group = document.createElement("div");
            group.className = "answer-group";

            const heading = document.createElement("strong");
            heading.className = `rarity-${points}`;
            heading.textContent =
                `${RARITY[points]} - ${points} pont`;

            const list = document.createElement("p");

            list.textContent = (question.answers[points] || [])
                .map(entry => entry.split("|")[0])
                .join(", ");

            group.append(heading, list);
            details.appendChild(group);
        });

        $("all-answers").appendChild(details);
    });
}

$("solo-mode").addEventListener("click", startDailyGame);

$("answer-form").addEventListener("submit", event => {
    event.preventDefault();
    submitAnswer();
});

$("next-question").addEventListener("click", nextQuestion);

$("show-answers").addEventListener("click", () => {
    $("all-answers").hidden = !$("all-answers").hidden;

    $("show-answers").textContent =
        $("all-answers").hidden
            ? "Lehetséges válaszok"
            : "Válaszok elrejtése";
});

$("back-home").addEventListener("click", () => {
    clearInterval(timerInterval);

    $("game-screen").hidden = true;
    $("result-screen").hidden = true;
    $("status").textContent = "";

    showHome(true);
});

$("create-room").addEventListener("click", () => {
    $("status").textContent =
        "A multiplayer szobák fejlesztés alatt állnak.";
});

$("join-room").addEventListener("click", () => {
    $("status").textContent =
        "A multiplayer csatlakozás hamarosan elérhető.";
});

$("leaderboard").addEventListener("click", () => {
    $("status").textContent =
        "A közös ranglista fejlesztés alatt áll.";
});

$("statistics").addEventListener("click", () => {
    $("status").textContent =
        "A statisztikák fejlesztés alatt állnak.";
});

updateDailyDate();

setInterval(updateDailyDate, 60000);

