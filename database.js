const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT, email TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS checks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT, content TEXT, created_at TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS check_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    check_id INTEGER, email TEXT, link TEXT, clicked INTEGER DEFAULT 0
  )`);
  db.run(`ALTER TABLE check_stats ADD COLUMN redirect_url TEXT`, err => {
    if (err && !err.message.includes("duplicate column")) {
      console.error("Ошибка добавления redirect_url:", err.message);
    }
  });
  db.run(`CREATE TABLE IF NOT EXISTS phish_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    check_id INTEGER,
    email TEXT,
    page_url TEXT,
    input_data TEXT,
    timestamp TEXT
  )`);
  db.all("SELECT COUNT(*) as c FROM users", (err, rows) => {
    if (rows[0].c === 0) {
      const stmt = db.prepare("INSERT INTO users (name, email) VALUES (?, ?)");
      for (let i = 1; i <= 5; i++) {
        stmt.run(`User ${i}`, `user${i}@mail.com`);
      }
      stmt.finalize();
    }
  });
});

module.exports = db;
