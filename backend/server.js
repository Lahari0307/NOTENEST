
const express = require("express");
const cors = require("cors");
const db = require("./database");

const app = express();
const PORT = 5001;

app.use(cors());
app.use(express.json({ limit: "5mb" }));

// ------------------------------------
// VALID OPTIONS
// ------------------------------------

const validPaperColors = [
    "cream",
    "pink",
    "green",
    "yellow",
    "blue",
    "lavender"
];

const validPaperStyles = [
    "plain",
    "coffee",
    "vintage",
    "parchment",
    "floral",
    "typewriter",
    "digital",
    "lined",
    "dotted",
    "grid",
    "pastel"
];

const validPenStyles = [
    "pen",
    "marker",
    "pencil",
    "eraser"
];

const validNoteTypes = [
    "note",
    "checklist",
    "journal"
];


// ------------------------------------
// VALIDATION
// ------------------------------------

function validateNote(data) {
    if (!data.title || !data.content) {
        return "Title and content are required.";
    }

    if (
        typeof data.title !== "string" ||
        typeof data.content !== "string"
    ) {
        return "Title and content must be text.";
    }

    if (data.title.length > 200) {
        return "Title is too long.";
    }

    if (data.content.length > 1000000) {
        return "Content is too large.";
    }

    if (
        data.color &&
        !validPaperColors.includes(data.color)
    ) {
        return "Invalid paper colour.";
    }

    if (
        data.paper_style &&
        !validPaperStyles.includes(data.paper_style)
    ) {
        return "Invalid paper style.";
    }

    // Accept valid hexadecimal colours from the colour picker.
    if (
        data.pen_color &&
        (
            typeof data.pen_color !== "string" ||
            !/^#[0-9a-fA-F]{6}$/.test(data.pen_color)
        )
    ) {
        return "Invalid ink colour.";
    }

    if (
        data.pen_style &&
        !validPenStyles.includes(data.pen_style)
    ) {
        return "Invalid writing tool.";
    }

    if (
        data.note_type &&
        !validNoteTypes.includes(data.note_type)
    ) {
        return "Invalid note type.";
    }

    return null;
}


// ------------------------------------
// PREPARE NOTE VALUES
// ------------------------------------

function getNoteValues(data) {
    return [
        data.title,
        data.content,
        data.color || "cream",
        data.paper_style || "plain",
        data.pen_color || "#393d35",
        data.pen_style || "pen",
        data.note_type || "note",
        data.font_family || "DM Sans",
        data.font_size || "16px"
    ];
}


// ------------------------------------
// HOME / API CHECK
// ------------------------------------

app.get("/", (req, res) => {
    res.send("NoteNest API is running!");
});


// ------------------------------------
// GET ALL NOTES
// ------------------------------------

app.get("/api/notes", (req, res) => {
    db.all(
        "SELECT * FROM notes ORDER BY created_at DESC, id DESC",
        [],
        (error, rows) => {
            if (error) {
                console.error("Get notes error:", error.message);

                return res.status(500).json({
                    error: "Unable to retrieve notes."
                });
            }

            res.json(rows);
        }
    );
});


// ------------------------------------
// CREATE A NOTE
// ------------------------------------

app.post("/api/notes", (req, res) => {
    const data = req.body;
    const validationError = validateNote(data);

    if (validationError) {
        return res.status(400).json({
            error: validationError
        });
    }

    const sql = `
        INSERT INTO notes (
            title,
            content,
            color,
            paper_style,
            pen_color,
            pen_style,
            note_type,
            font_family,
            font_size
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(sql, getNoteValues(data), function (error) {
        if (error) {
            console.error("Create note error:", error.message);

            return res.status(500).json({
                error: "Unable to save your note."
            });
        }

        res.status(201).json({
            message: "Note saved successfully!",
            id: this.lastID
        });
    });
});


// ------------------------------------
// UPDATE A NOTE
// ------------------------------------

app.put("/api/notes/:id", (req, res) => {
    const data = req.body;
    const validationError = validateNote(data);

    if (validationError) {
        return res.status(400).json({
            error: validationError
        });
    }

    const sql = `
        UPDATE notes
        SET
            title = ?,
            content = ?,
            color = ?,
            paper_style = ?,
            pen_color = ?,
            pen_style = ?,
            note_type = ?,
            font_family = ?,
            font_size = ?
        WHERE id = ?
    `;

    db.run(
        sql,
        [...getNoteValues(data), req.params.id],
        function (error) {
            if (error) {
                console.error("Update note error:", error.message);

                return res.status(500).json({
                    error: "Unable to update your note."
                });
            }

            if (this.changes === 0) {
                return res.status(404).json({
                    error: "Note not found."
                });
            }

            res.json({
                message: "Note updated successfully!"
            });
        }
    );
});


// ------------------------------------
// FAVORITE A NOTE
// ------------------------------------

app.patch("/api/notes/:id/favorite", (req, res) => {
    db.run(
        `UPDATE notes
         SET is_favorite = CASE
             WHEN is_favorite = 1 THEN 0
             ELSE 1
         END
         WHERE id = ?`,
        [req.params.id],
        function (error) {
            if (error) {
                return res.status(500).json({
                    error: "Unable to update favourite."
                });
            }

            if (this.changes === 0) {
                return res.status(404).json({
                    error: "Note not found."
                });
            }

            res.json({
                message: "Favourite updated!"
            });
        }
    );
});


// ------------------------------------
// PIN A NOTE
// ------------------------------------

app.patch("/api/notes/:id/pin", (req, res) => {
    db.run(
        `UPDATE notes
         SET is_pinned = CASE
             WHEN is_pinned = 1 THEN 0
             ELSE 1
         END
         WHERE id = ?`,
        [req.params.id],
        function (error) {
            if (error) {
                return res.status(500).json({
                    error: "Unable to update pin."
                });
            }

            if (this.changes === 0) {
                return res.status(404).json({
                    error: "Note not found."
                });
            }

            res.json({
                message: "Pin updated!"
            });
        }
    );
});


// ------------------------------------
// DELETE A NOTE
// ------------------------------------

app.delete("/api/notes/:id", (req, res) => {
    db.run(
        "DELETE FROM notes WHERE id = ?",
        [req.params.id],
        function (error) {
            if (error) {
                return res.status(500).json({
                    error: "Unable to delete note."
                });
            }

            if (this.changes === 0) {
                return res.status(404).json({
                    error: "Note not found."
                });
            }

            res.json({
                message: "Note deleted successfully!"
            });
        }
    );
});


// ------------------------------------
// START SERVER
// ------------------------------------

app.listen(PORT, () => {
    console.log(
        `NoteNest server running at http://localhost:${PORT}`
    );
});
