
require("dotenv").config();

const { createClient } = require("@libsql/client");

if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) {
    throw new Error(
        "Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in your .env file."
    );
}

const db = createClient({
    url: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN
});

async function initDatabase() {
    await db.execute(`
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

    const result = await db.execute("PRAGMA table_info(notes)");
    const existingColumns = result.rows.map(column => column.name);

    for (const [column, definition] of migrations) {
        if (!existingColumns.includes(column)) {
            await db.execute(
                `ALTER TABLE notes ADD COLUMN ${column} ${definition}`
            );
            console.log(`Added database column: ${column}`);
        }
    }

    console.log("Connected to Turso database successfully!");
}

module.exports = { db, initDatabase };
