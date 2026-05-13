const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, 'biolink.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS calls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    category TEXT DEFAULT 'amostra',
    model_name TEXT DEFAULT '',
    model_photo TEXT DEFAULT '',
    video_url TEXT DEFAULT '',
    redirect_link TEXT DEFAULT '',
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS pages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    age TEXT DEFAULT '',
    bio TEXT DEFAULT '',
    photo_url TEXT DEFAULT '',
    background_url TEXT DEFAULT '',
    whatsapp_link TEXT DEFAULT '',
    plans TEXT DEFAULT '[]',
    exit_popup TEXT DEFAULT '{}',
    sample_content TEXT DEFAULT '[]',
    basic_content TEXT DEFAULT '[]',
    premium_content TEXT DEFAULT '[]',
    pixel_meta TEXT DEFAULT '',
    pixel_tiktok TEXT DEFAULT '',
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS analytics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    page_id INTEGER NOT NULL,
    event_type TEXT NOT NULL,
    event_data TEXT DEFAULT '{}',
    session_id TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (page_id) REFERENCES pages(id)
  );
`);

// Migrate existing databases — add new columns if they don't exist yet
const migrations = [
  "ALTER TABLE pages ADD COLUMN background_url TEXT DEFAULT ''",
  "ALTER TABLE pages ADD COLUMN sample_content TEXT DEFAULT '[]'",
  "ALTER TABLE pages ADD COLUMN basic_content TEXT DEFAULT '[]'",
  "ALTER TABLE pages ADD COLUMN premium_content TEXT DEFAULT '[]'",
  "ALTER TABLE pages ADD COLUMN pixel_meta TEXT DEFAULT ''",
  "ALTER TABLE pages ADD COLUMN pixel_tiktok TEXT DEFAULT ''"
];
migrations.forEach(sql => { try { db.exec(sql); } catch(e) {} });

module.exports = db;
