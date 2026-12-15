"use strict";

const resetVersion = "krillion-reset-2026-12-15-v1";

if (!localStorage.getItem(resetVersion)) {
    localStorage.removeItem("krillion-2026-12-15");
    localStorage.setItem(resetVersion, "done");
}

