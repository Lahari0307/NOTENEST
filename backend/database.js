
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = path.join(__dirname, "notes.db");
const db = new sqlite3.Database(dbPath, (error) => {
    if (error) {
        console.error("Database connection failed:", error.message);
    } else {
        console.log("Connected to SQLite database!");
    }
});

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            color TEXT DEFAULT 'cream',
            is_favorite INTEGER DEFAULT 0,
            is_pinned INTEGER DEFAULT 0,
            paper_style TEXT DEFAULT 'plain',
            pen_color TEXT DEFAULT '#393d35',
            pen_style TEXT DEFAULT 'regular',
            note_type TEXT DEFAULT 'note',
            font_family TEXT DEFAULT 'DM Sans',
            font_size TEXT DEFAULT '16px'
        )
    `);

    const migrations = [
        ["color", "TEXT DEFAULT 'cream'"],
        ["is_favorite", "INTEGER DEFAULT 0"],
        ["is_pinned", "INTEGER DEFAULT 0"],
        ["paper_style", "TEXT DEFAULT 'plain'"],
        ["pen_color", "TEXT DEFAULT '#393d35'"],
        ["pen_style", "TEXT DEFAULT 'regular'"],
        ["note_type", "TEXT DEFAULT 'note'"],
        ["font_family", "TEXT DEFAULT 'DM Sans'"],
        ["font_size", "TEXT DEFAULT '16px'"]
    ];

    db.all("PRAGMA table_info(notes)", (error, columns) => {
        if (error) {
            console.error("Unable to check database columns:", error.message);
            return;
        }

        const existingColumns = columns.map(column => column.name);

        db.serialize(() => {
            migrations.forEach(([column, definition]) => {
                if (!existingColumns.includes(column)) {
                    db.run(
                        `ALTER TABLE notes ADD COLUMN ${column} ${definition}`,
                        (migrationError) => {
                            if (migrationError) {
                                console.error(
                                    `Migration error for ${column}:`,
                                    migrationError.message
                                );
                            } else {
                                console.log(`Added database column: ${column}`);
                            }
                        }
                    );
                }
            });
        });
    });
});

module.exports = db;
