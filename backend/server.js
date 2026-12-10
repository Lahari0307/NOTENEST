
const express = require("express");
const cors = require("cors");
const { db, initDatabase } = require("./database");

const app = express();
const PORT = 5001;

app.use(cors());
app.use(express.json({ limit: "5mb" }));

const validPaperColors = [
    "cream", "pink", "green", "yellow", "blue", "lavender"
];

const validPaperStyles = [
    "plain", "coffee", "vintage", "parchment", "floral",
    "typewriter", "digital", "lined", "dotted", "grid", "pastel"
];

const validPenStyles = ["pen", "marker", "pencil", "eraser"];
const validNoteTypes = ["note", "checklist", "journal"];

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

    if (data.title.length > 200) return "Title is too long.";
    if (data.content.length > 1000000) return "Content is too large.";

    if (data.color && !validPaperColors.includes(data.color)) {
        return "Invalid paper colour.";
    }

    if (data.paper_style && !validPaperStyles.includes(data.paper_style)) {
        return "Invalid paper style.";
    }

    if (
        data.pen_color &&
        (
            typeof data.pen_color !== "string" ||
            !/^#[0-9a-fA-F]{6}$/.test(data.pen_color)
        )
    ) {
        return "Invalid ink colour.";
    }

    if (data.pen_style && !validPenStyles.includes(data.pen_style)) {
        return "Invalid writing tool.";
    }

    if (data.note_type && !validNoteTypes.includes(data.note_type)) {
        return "Invalid note type.";
    }

    return null;
}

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

// Test route
app.get("/", (req, res) => {
    res.send("NoteNest API is running!");
});

// Get all notes
app.get("/api/notes", async (req, res) => {
    try {
        const result = await db.execute(
            "SELECT * FROM notes ORDER BY created_at DESC, id DESC"
        );

        res.json(result.rows);
    } catch (error) {
        console.error("Get notes error:", error);
        res.status(500).json({
            error: "Unable to retrieve notes."
        });
    }
});

// Create a note
app.post("/api/notes", async (req, res) => {
    try {
        const data = req.body || {};
        const validationError = validateNote(data);

        if (validationError) {
            return res.status(400).json({ error: validationError });
        }

        const sql = `
            INSERT INTO notes (
                title, content, color, paper_style, pen_color,
                pen_style, note_type, font_family, font_size
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const result = await db.execute({
            sql,
            args: getNoteValues(data)
        });

        res.status(201).json({
            message: "Note saved successfully!",
            id: Number(result.lastInsertRowid)
        });
    } catch (error) {
        console.error("Create note error:", error);
        res.status(500).json({
            error: "Unable to save your note."
        });
    }
});

// Update a note
app.put("/api/notes/:id", async (req, res) => {
    try {
        const data = req.body || {};
        const validationError = validateNote(data);

        if (validationError) {
            return res.status(400).json({ error: validationError });
        }

        const sql = `
            UPDATE notes
            SET
                title = ?, content = ?, color = ?, paper_style = ?,
                pen_color = ?, pen_style = ?, note_type = ?,
                font_family = ?, font_size = ?
            WHERE id = ?
        `;

        const result = await db.execute({
            sql,
            args: [...getNoteValues(data), Number(req.params.id)]
        });

        if (Number(result.rowsAffected) === 0) {
            return res.status(404).json({ error: "Note not found." });
        }

        res.json({ message: "Note updated successfully!" });
    } catch (error) {
        console.error("Update note error:", error);
        res.status(500).json({
            error: "Unable to update your note."
        });
    }
});

// Toggle favourite
app.patch("/api/notes/:id/favorite", async (req, res) => {
    try {
        const result = await db.execute({
            sql: `UPDATE notes
                  SET is_favorite = CASE
                      WHEN is_favorite = 1 THEN 0
                      ELSE 1
                  END
                  WHERE id = ?`,
            args: [Number(req.params.id)]
        });

        if (Number(result.rowsAffected) === 0) {
            return res.status(404).json({ error: "Note not found." });
        }

        res.json({ message: "Favourite updated!" });
    } catch (error) {
        console.error("Favourite error:", error);
        res.status(500).json({
            error: "Unable to update favourite."
        });
    }
});

// Toggle pin
app.patch("/api/notes/:id/pin", async (req, res) => {
    try {
        const result = await db.execute({
            sql: `UPDATE notes
                  SET is_pinned = CASE
                      WHEN is_pinned = 1 THEN 0
                      ELSE 1
                  END
                  WHERE id = ?`,
            args: [Number(req.params.id)]
        });

        if (Number(result.rowsAffected) === 0) {
            return res.status(404).json({ error: "Note not found." });
        }

        res.json({ message: "Pin updated!" });
    } catch (error) {
        console.error("Pin error:", error);
        res.status(500).json({
            error: "Unable to update pin."
        });
    }
});

// Delete a note
app.delete("/api/notes/:id", async (req, res) => {
    try {
        const result = await db.execute({
            sql: "DELETE FROM notes WHERE id = ?",
            args: [Number(req.params.id)]
        });

        if (Number(result.rowsAffected) === 0) {
            return res.status(404).json({ error: "Note not found." });
        }

        res.json({ message: "Note deleted successfully!" });
    } catch (error) {
        console.error("Delete note error:", error);
        res.status(500).json({
            error: "Unable to delete note."
        });
    }
});

// Connect to Turso, create the table, then start the server
initDatabase()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`NoteNest server running at http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.error("Unable to connect to Turso:", error);
        process.exit(1);
    });
