// db.js — SQLite database (Node.js built-in node:sqlite, no extra package needed)
// Table "records" stores every saved weather record (one row per location + date range).
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'weather-app.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    location_name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    country TEXT,
    date_from TEXT NOT NULL,
    date_to TEXT NOT NULL,
    avg_temp REAL,
    min_temp REAL,
    max_temp REAL,
    condition TEXT,
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

module.exports = db;
