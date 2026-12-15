"use strict";

const PROFILE_KEY = "krillion-player";

function getPlayerName() {
    return localStorage.getItem(PROFILE_KEY) || "";
}

function savePlayerName(name) {
    localStorage.setItem(PROFILE_KEY, name.trim());
}

const profileBox = document.createElement("section");

profileBox.id = "player-profile";

document.querySelector("header").after(profileBox);

function renderProfile() {

    const name = getPlayerName();

    profileBox.replaceChildren();

    if (name) {

        const greeting = document.createElement("h3");
        greeting.textContent = "Üdv, " + name + "!";

        const changeButton = document.createElement("button");
        changeButton.textContent = "Név módosítása";
        changeButton.className = "profile-link";

        changeButton.onclick = () => renderNameForm();

        profileBox.append(greeting, changeButton);

    } else {

        renderNameForm();
    }
}

function renderNameForm() {

    profileBox.replaceChildren();

    const title = document.createElement("h3");
    title.textContent = "Üdvözlünk a Krillionban!";

    const form = document.createElement("form");

    const input = document.createElement("input");

    input.placeholder = "Játékosneved";
    input.maxLength = 24;
    input.required = true;
    input.value = getPlayerName();

    const button = document.createElement("button");

    button.textContent = "Mentés";
    button.className = "primary";
    button.type = "submit";

    form.append(input, button);

    form.onsubmit = (event) => {

        event.preventDefault();

        if (input.value.trim().length < 2) {
            input.setCustomValidity("Legalább két karakter szükséges.");
            input.reportValidity();
            return;
        }

        savePlayerName(input.value);
        renderProfile();
    };

    input.oninput = () => input.setCustomValidity("");

    profileBox.append(title, form);
}

renderProfile();

