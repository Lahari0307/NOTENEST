
const API_URL = "https://notenest-backend-h2bd.onrender.com/api/notes";

let allNotes = [];
let editingId = null;
let editingType = "note";

// Keeps text selections while the user changes a dropdown or clicks a tool.
const savedSelections = new WeakMap();

const pageIds = [
    "home-page",
    "note-page",
    "checklist-page",
    "journal-page",
    "saved-page"
];

const pageLabels = {
    note: "note-page",
    checklist: "checklist-page",
    journal: "journal-page"
};


// ------------------------------------
// PAGE NAVIGATION
// ------------------------------------

function showPage(pageId) {
    pageIds.forEach(id => {
        const page = document.getElementById(id);
        if (page) {
            page.classList.toggle("active-page", id === pageId);
        }
    });

    window.scrollTo({ top: 0, behavior: "smooth" });

    if (pageId === "saved-page") {
        loadNotes();
    }
}

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);

        if (button.dataset.page === "checklist-page") {
            resetForm("checklist");
        }

        if (button.dataset.page === "note-page") {
            resetForm("note");
        }

        if (button.dataset.page === "journal-page") {
            resetForm("journal");
        }
    });
});

document.querySelectorAll("[data-back]").forEach(button => {
    button.addEventListener("click", () => {
        resetAllForms();
        showPage("home-page");
    });
});

const homeBrand = document.getElementById("home-brand");

if (homeBrand) {
    homeBrand.addEventListener("click", event => {
        event.preventDefault();
        resetAllForms();
        showPage("home-page");
    });
}


// ------------------------------------
// FORM HELPERS
// ------------------------------------

function getForm(type) {
    return document.querySelector(
        `.note-form[data-note-type="${type}"]`
    );
}

function updatePaperPreview(form) {
    const paper = form.querySelector(".paper-style");
    const color = form.querySelector(".paper-color");
    const paperContainer = form.closest(".editor-paper");

    if (!paperContainer) return;

    paperContainer.dataset.paper = paper?.value || "plain";
    paperContainer.dataset.color = color?.value || "cream";
}

function updateWritingToolButtons(form, selectedTool = "pen") {
    form.querySelectorAll("[data-writing-tool]").forEach(button => {
        const isActive = button.dataset.writingTool === selectedTool;

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });

    const toolSelect = form.querySelector(".pen-style");

    if (toolSelect) {
        toolSelect.value = selectedTool;
    }
}

function resetForm(type) {
    const form = getForm(type);
    if (!form) return;

    form.reset();

    const title = form.querySelector(".note-title-input");
    const area = form.querySelector(".writing-area");
    const checklist = form.querySelector(".checklist-area");

    if (title) title.value = "";
    if (area) area.innerHTML = "";
    if (checklist) checklist.innerHTML = "";

    const fontFamily = form.querySelector(".font-family");
    const fontSize = form.querySelector(".font-size");
    const pen = form.querySelector(".pen-color");
    const penStyle = form.querySelector(".pen-style");
    const paper = form.querySelector(".paper-style");
    const color = form.querySelector(".paper-color");

    if (fontFamily) {
        fontFamily.value = type === "journal" ? "Georgia" : "DM Sans";
    }

    if (fontSize) fontSize.value = "16px";
    if (pen) pen.value = "#393d35";
    if (penStyle) penStyle.value = "pen";

    if (paper) {
        paper.value = type === "journal" ? "vintage" : "plain";
    }

    if (color) color.value = "cream";

    if (area) {
        area.style.fontSize = "16px";
        area.style.fontFamily = fontFamily?.value || "DM Sans";
        area.style.color = pen?.value || "#393d35";
    }

    updateWritingToolButtons(form, "pen");
    updatePaperPreview(form);

    if (type === "checklist") {
        addChecklistTask(form);
    }

    const date = form.querySelector(".journal-date");

    if (date) {
        date.textContent = new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    editingId = null;
}

function resetAllForms() {
    ["note", "checklist", "journal"].forEach(resetForm);

    editingId = null;
    editingType = "note";
}


// ------------------------------------
// FONT CUSTOMISATION
// ------------------------------------

document.querySelectorAll(".note-form").forEach(form => {
    const area = form.querySelector(".writing-area");
    const fontFamily = form.querySelector(".font-family");
    const fontSize = form.querySelector(".font-size");
    const pen = form.querySelector(".pen-color");

    if (fontFamily && area) {
        fontFamily.addEventListener("change", () => {
            area.style.fontFamily = fontFamily.value;
        });
    }

    if (fontSize && area) {
        fontSize.addEventListener("change", () => {
            area.style.fontSize = fontSize.value;
        });
    }

    if (pen && area) {
        pen.addEventListener("input", () => {
            area.style.color = pen.value;
        });
    }
});


// ------------------------------------
// PAPER DESIGN AND COLOUR
// ------------------------------------

document.querySelectorAll(".note-form").forEach(form => {
    const paper = form.querySelector(".paper-style");
    const color = form.querySelector(".paper-color");

    paper?.addEventListener("change", () => {
        updatePaperPreview(form);
    });

    color?.addEventListener("change", () => {
        updatePaperPreview(form);
    });

    updatePaperPreview(form);
});


// ------------------------------------
// TEXT SELECTION HELPERS
// ------------------------------------

document.querySelectorAll(".writing-area").forEach(area => {
    function rememberSelection() {
        const selection = window.getSelection();

        if (
            selection &&
            selection.rangeCount > 0 &&
            !selection.isCollapsed &&
            area.contains(selection.anchorNode) &&
            area.contains(selection.focusNode)
        ) {
            savedSelections.set(area, selection.getRangeAt(0).cloneRange());
        }
    }

    area.addEventListener("mouseup", rememberSelection);
    area.addEventListener("keyup", rememberSelection);
    area.addEventListener("input", rememberSelection);
    area.addEventListener("focus", rememberSelection);
});

function restoreSelection(area) {
    const range = savedSelections.get(area);

    if (!range || !area.contains(range.commonAncestorContainer)) {
        return false;
    }

    const selection = window.getSelection();

    area.focus();
    selection.removeAllRanges();
    selection.addRange(range);

    return true;
}

function rememberCurrentSelection(area) {
    const selection = window.getSelection();

    if (
        selection &&
        selection.rangeCount > 0 &&
        !selection.isCollapsed &&
        area.contains(selection.anchorNode) &&
        area.contains(selection.focusNode)
    ) {
        savedSelections.set(area, selection.getRangeAt(0).cloneRange());
    }
}


// ------------------------------------
// WRITING TOOL HELPERS
// ------------------------------------

function lightenColor(hex, amount = 0.72) {
    const cleanHex = hex.replace("#", "");

    if (!/^[0-9a-fA-F]{6}$/.test(cleanHex)) {
        return "#fff2a8";
    }

    const number = parseInt(cleanHex, 16);

    const red = (number >> 16) & 255;
    const green = (number >> 8) & 255;
    const blue = number & 255;

    const lighten = value =>
        Math.round(value + (255 - value) * amount);

    return "#" + [red, green, blue]
        .map(value => lighten(value).toString(16).padStart(2, "0"))
        .join("");
}

/*
 * Removes only writing-tool effects from the selected text.
 * It keeps the actual text and preserves bold, italic, underline,
 * lists and other semantic formatting.
 */

function eraseWritingEffects(area) {
    const selection = window.getSelection();

    if (!selection || selection.rangeCount === 0) {
        return false;
    }

    const range = selection.getRangeAt(0);

    if (
        range.collapsed ||
        !area.contains(range.startContainer) ||
        !area.contains(range.endContainer)
    ) {
        return false;
    }

    // Remove the selected text completely.
    range.deleteContents();

    // Clear the selection and return focus to the writing area.
    selection.removeAllRanges();
    area.focus();

    return true;
}


// ------------------------------------
// APPLY WRITING TOOLS
// ------------------------------------

function applyWritingTool(form, requestedTool = null) {
    const area = form.querySelector(".writing-area");
    const toolSelect = form.querySelector(".pen-style");
    const tool = requestedTool || toolSelect?.value || "pen";
    const inkColor = form.querySelector(".pen-color")?.value || "#393d35";

    if (!area) return;

    if (!restoreSelection(area)) {
        alert("First select the text you want to style, then choose a writing tool.");
        return;
    }

    if (tool === "eraser") {
        const erased = eraseWritingEffects(area);

        if (!erased) {
            alert("Please select the text you want to erase the writing effects from.");
        }
    } else {
        switch (tool) {
            case "pen":
                document.execCommand("foreColor", false, inkColor);
                break;

            case "marker":
                document.execCommand(
                    "hiliteColor",
                    false,
                    lightenColor(inkColor)
                );
                break;

            case "pencil":
                // A softer grey ink gives the selected text a pencil-like look.
                document.execCommand("foreColor", false, "#777777");
                break;
        }

        rememberCurrentSelection(area);
    }

    updateWritingToolButtons(form, tool);
    area.focus();
}

document.querySelectorAll(".note-form").forEach(form => {
    const toolSelect = form.querySelector(".pen-style");
    const toolButtons = form.querySelectorAll("[data-writing-tool]");

    // Support the hidden select as a fallback, too.
    if (toolSelect) {
        toolSelect.addEventListener("change", () => {
            applyWritingTool(form, toolSelect.value);
        });
    }

    toolButtons.forEach(button => {
        // Keep the selected text selected when the button is clicked.
        button.addEventListener("mousedown", event => {
            event.preventDefault();
        });

        button.addEventListener("click", () => {
            const tool = button.dataset.writingTool;
            applyWritingTool(form, tool);
        });
    });

    updateWritingToolButtons(form, toolSelect?.value || "pen");
});


// ------------------------------------
// RICH TEXT FORMATTING
// ------------------------------------

document.querySelectorAll(".note-form").forEach(form => {
    form.querySelectorAll("[data-command]").forEach(button => {
        button.addEventListener("mousedown", event => {
            event.preventDefault();
        });

        button.addEventListener("click", () => {
            const area = form.querySelector(".writing-area");
            if (!area) return;

            area.focus();

            document.execCommand(
                button.dataset.command,
                false,
                null
            );

            rememberCurrentSelection(area);
        });
    });
});


// ------------------------------------
// CHECKLIST TASKS
// ------------------------------------

function addChecklistTask(form, text = "", checked = false) {
    const container = form.querySelector(".checklist-area");

    const row = document.createElement("div");
    row.className = "task-row";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = checked;

    const taskInput = document.createElement("input");
    taskInput.type = "text";
    taskInput.placeholder = "Write a task...";
    taskInput.value = text;

    checkbox.addEventListener("change", () => {
        taskInput.dispatchEvent(new Event("change"));
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "×";
    removeButton.title = "Remove task";
    removeButton.className = "remove-task-button";

    removeButton.addEventListener("click", () => {
        row.remove();

        if (container.children.length === 0) {
            addChecklistTask(form);
        }
    });

    taskInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();

            addChecklistTask(form);

            container.lastElementChild
                .querySelector('input[type="text"]')
                .focus();
        }
    });

    row.append(checkbox, taskInput, removeButton);
    container.appendChild(row);

    return row;
}

document.querySelectorAll(
    ".note-form[data-note-type='checklist']"
).forEach(form => {
    const addButton = form.querySelector(".add-task-button");

    addButton?.addEventListener("click", () => {
        const row = addChecklistTask(form);
        row.querySelector('input[type="text"]').focus();
    });
});


// ------------------------------------
// CONTENT PREPARATION
// ------------------------------------

function getNoteContent(form, type) {
    if (type === "checklist") {
        const tasks = [...form.querySelectorAll(".task-row")]
            .map(row => ({
                text: row.querySelector('input[type="text"]').value.trim(),
                checked: row.querySelector('input[type="checkbox"]').checked
            }))
            .filter(task => task.text);

        return JSON.stringify(tasks);
    }

    return form.querySelector(".writing-area").innerHTML.trim();
}

function hasContent(form, type) {
    if (type === "checklist") {
        return [...form.querySelectorAll(".task-row")]
            .some(row =>
                row.querySelector('input[type="text"]').value.trim()
            );
    }

    return form.querySelector(".writing-area")
        .innerText.trim().length > 0;
}


// ------------------------------------
// SAVE AND UPDATE
// ------------------------------------

document.querySelectorAll(".note-form").forEach(form => {
    form.addEventListener("submit", async event => {
        event.preventDefault();

        const type = form.dataset.noteType;
        const title = form.querySelector(".note-title-input").value.trim();

        if (!title || !hasContent(form, type)) {
            alert("Please enter a title and some content.");
            return;
        }

        const noteData = {
            title,
            content: getNoteContent(form, type),
            note_type: type,
            color: form.querySelector(".paper-color").value,
            paper_style: form.querySelector(".paper-style").value,
            pen_color: form.querySelector(".pen-color")?.value || "#393d35",
            pen_style: form.querySelector(".pen-style")?.value || "pen",
            font_family: form.querySelector(".font-family")?.value ||
                (type === "checklist" ? "DM Sans" : "Georgia"),
            font_size: form.querySelector(".font-size")?.value || "16px"
        };

        const saveButton = form.querySelector('button[type="submit"]');

        if (saveButton) {
            saveButton.disabled = true;
            saveButton.textContent = "Saving...";
        }

        try {
            const url = editingId
                ? `${API_URL}/${editingId}`
                : API_URL;

            const response = await fetch(url, {
                method: editingId ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(noteData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Unable to save.");
            }

            editingId = null;
            editingType = "note";

            resetAllForms();
            await loadNotes();
            showPage("home-page");

        } catch (error) {
            alert(error.message);
        } finally {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent =
                    type === "checklist" ? "Save Checklist ♡" :
                    type === "journal" ? "Save Journal ♡" :
                    "Save Note ♡";
            }
        }
    });
});


// ------------------------------------
// LOAD SAVED NOTES
// ------------------------------------

async function loadNotes() {
    const container = document.getElementById("saved-notes-container");
    if (!container) return;

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to load saved notes.");
        }

        allNotes = await response.json();
        displaySavedNotes();

    } catch (error) {
        container.innerHTML = "";

        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent =
            "Unable to load your saved pages. Please check that the backend server is running.";

        container.appendChild(message);
    }
}


// ------------------------------------
// SAVED NOTES DISPLAY
// ------------------------------------

function displaySavedNotes() {
    const container = document.getElementById("saved-notes-container");
    const searchInput = document.getElementById("saved-search");
    const filterInput = document.getElementById("saved-filter");

    if (!container || !searchInput || !filterInput) return;

    const search = searchInput.value.toLowerCase().trim();
    const filter = filterInput.value;

    container.innerHTML = "";

    const filtered = allNotes.filter(note => {
        const matchesType = filter === "all" ||
            (note.note_type || "note") === filter;

        const searchableContent = String(note.content || "").toLowerCase();
        const matchesSearch =
            String(note.title || "").toLowerCase().includes(search) ||
            searchableContent.includes(search);

        return matchesType && matchesSearch;
    });

    if (filtered.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = allNotes.length
            ? "No matching pages found."
            : "Your collection is waiting for its first little page. ♡";

        container.appendChild(empty);
        return;
    }

    filtered.forEach(note => {
        const card = document.createElement("article");
        card.className = "saved-note-card";

        const type = note.note_type || "note";

        const typeLabels = {
            note: "Little Note",
            checklist: "Checklist",
            journal: "Journal Entry"
        };

        const badge = document.createElement("span");
        badge.className = "saved-note-type";
        badge.textContent = typeLabels[type] || "Little Note";

        const title = document.createElement("h3");
        title.textContent = note.title;

        const preview = document.createElement("p");

        if (type === "checklist") {
            try {
                const tasks = JSON.parse(note.content);
                preview.textContent =
                    `${tasks.length} task${tasks.length === 1 ? "" : "s"}`;
            } catch {
                preview.textContent = "Your checklist";
            }
        } else {
            const temp = document.createElement("div");
            temp.innerHTML = note.content || "";
            preview.textContent =
                temp.innerText.slice(0, 130) || "Your saved writing";
        }

        const actions = document.createElement("div");
        actions.className = "saved-note-actions";

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editSavedNote(note));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteSavedNote(note.id));

        actions.append(editButton, deleteButton);
        card.append(badge, title, preview, actions);
        container.appendChild(card);
    });
}

document.getElementById("saved-search")?.addEventListener(
    "input",
    displaySavedNotes
);

document.getElementById("saved-filter")?.addEventListener(
    "change",
    displaySavedNotes
);


// ------------------------------------
// EDIT SAVED NOTES
// ------------------------------------

function editSavedNote(note) {
    const type = note.note_type || "note";

    if (!pageLabels[type]) return;

    resetAllForms();

    const form = getForm(type);
    if (!form) return;

    editingId = note.id;
    editingType = type;

    form.querySelector(".note-title-input").value = note.title;

    const paper = form.querySelector(".paper-style");
    const color = form.querySelector(".paper-color");
    const pen = form.querySelector(".pen-color");
    const penStyle = form.querySelector(".pen-style");

    if (paper) paper.value = note.paper_style || "plain";
    if (color) color.value = note.color || "cream";
    if (pen) pen.value = note.pen_color || "#393d35";
    if (penStyle) penStyle.value = note.pen_style || "pen";

    updateWritingToolButtons(form, note.pen_style || "pen");
    updatePaperPreview(form);

    if (type === "checklist") {
        const container = form.querySelector(".checklist-area");
        container.innerHTML = "";

        try {
            const tasks = JSON.parse(note.content);

            tasks.forEach(task => {
                addChecklistTask(form, task.text, task.checked);
            });
        } catch {
            addChecklistTask(form);
        }

        if (!container.children.length) {
            addChecklistTask(form);
        }

    } else {
        const area = form.querySelector(".writing-area");
        area.innerHTML = note.content || "";

        if (form.querySelector(".font-family")) {
            form.querySelector(".font-family").value =
                note.font_family || "DM Sans";

            area.style.fontFamily =
                form.querySelector(".font-family").value;
        }

        if (form.querySelector(".font-size")) {
            form.querySelector(".font-size").value =
                note.font_size || "16px";

            area.style.fontSize =
                form.querySelector(".font-size").value;
        }

        area.style.color = note.pen_color || "#393d35";
    }

    showPage(pageLabels[type]);
}


// ------------------------------------
// DELETE SAVED NOTE
// ------------------------------------

async function deleteSavedNote(id) {
    if (!confirm("Would you like to delete this saved page?")) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete this page.");
        }

        await loadNotes();

    } catch (error) {
        alert(error.message);
    }
}


// ------------------------------------
// START APPLICATION
// ------------------------------------

resetAllForms();
showPage("home-page");
loadNotes();
